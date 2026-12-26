export interface ProcessedPhotoResult {
  fullDataUrl: string;
  thumbDataUrl: string;
  originalBytes: number;
  fullBytes: number;
  thumbBytes: number;
  width: number;
  height: number;
}

function approxDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

function drawResized(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxSide: number,
  quality: number,
): { dataUrl: string; width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(source, 0, 0, width, height);
  // Re-encoding through <canvas> drops all EXIF / GPS headers cleanly.
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

/**
 * Resizes user photo in-browser to <=1280px + <=320px thumbnail and strips EXIF GPS data.
 */
export async function processMomentImage(
  file: File,
): Promise<ProcessedPhotoResult> {
  let source: CanvasImageSource;
  let srcWidth: number;
  let srcHeight: number;
  let cleanup: (() => void) | null = null;

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    source = bitmap;
    srcWidth = bitmap.width;
    srcHeight = bitmap.height;
    cleanup = () => bitmap.close();
  } else {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file'));
      el.src = objectUrl;
    });
    source = img;
    srcWidth = img.naturalWidth;
    srcHeight = img.naturalHeight;
    cleanup = () => URL.revokeObjectURL(objectUrl);
  }

  try {
    const full = drawResized(source, srcWidth, srcHeight, 1280, 0.8);
    const thumb = drawResized(source, srcWidth, srcHeight, 320, 0.72);
    return {
      fullDataUrl: full.dataUrl,
      thumbDataUrl: thumb.dataUrl,
      originalBytes: file.size,
      fullBytes: approxDataUrlBytes(full.dataUrl),
      thumbBytes: approxDataUrlBytes(thumb.dataUrl),
      width: full.width,
      height: full.height,
    };
  } finally {
    cleanup?.();
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/**
 * Generates an offline-safe stylized moment illustration SVG data URL
 * so demo moments never break on campus Wi-Fi.
 */
export function buildMomentBackdropSvg(
  headline: string,
  placeTag: string,
  primaryColor: string,
  secondaryColor: string,
  emoji: string,
): string {
  const esc = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="460" viewBox="0 0 800 460">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryColor}" />
      <stop offset="100%" stop-color="${secondaryColor}" />
    </linearGradient>
  </defs>
  <rect width="800" height="460" fill="url(#g)" rx="24"/>
  <circle cx="670" cy="95" r="145" fill="#ffffff" fill-opacity="0.1"/>
  <circle cx="110" cy="390" r="115" fill="#ffffff" fill-opacity="0.08"/>
  <text x="52" y="150" font-size="72">${emoji}</text>
  <text x="52" y="255" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="40" font-weight="800">${esc(headline)}</text>
  <text x="52" y="308" fill="#ffffff" fill-opacity="0.9" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600">${esc(placeTag)}</text>
</svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
