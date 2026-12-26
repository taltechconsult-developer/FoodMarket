export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
}

const MAX_DATA_URL_LENGTH = 360_000;
const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image file.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function compressReceiptImage(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP receipt screenshot.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Receipt image is too large. Please upload an image under 12 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const scales = [
    { maxDim: 1100, quality: 0.72 },
    { maxDim: 900, quality: 0.62 },
    { maxDim: 720, quality: 0.5 },
  ];

  let finalDataUrl = '';

  for (const step of scales) {
    const ratio = Math.min(1, step.maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || 1) * ratio));
    const height = Math.max(1, Math.round((img.height || 1) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image compression is not supported in this browser.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const candidate = canvas.toDataURL('image/jpeg', step.quality);
    finalDataUrl = candidate;
    if (candidate.length <= MAX_DATA_URL_LENGTH) {
      break;
    }
  }

  if (!finalDataUrl.startsWith('data:image/jpeg;base64,') || finalDataUrl.length > 395_000) {
    throw new Error('Could not compress this receipt image small enough. Please crop or screenshot it and try again.');
  }

  const approxBytes = Math.round((finalDataUrl.length * 3) / 4);
  const safeName = file.name.replace(/[^\w.\-() ]+/g, '').slice(0, 120) || 'receipt.jpg';

  return {
    dataUrl: finalDataUrl,
    fileName: safeName,
    sizeBytes: approxBytes,
  };
}
