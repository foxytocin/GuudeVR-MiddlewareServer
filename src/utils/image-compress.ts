import sharp from 'sharp';

export type CompressTarget = 'webp' | 'jpeg' | 'png';

type CommonOptions = {
  maxWidth?: number;
  maxHeight?: number;
};

export type CompressOptions = CommonOptions & {
  target?: CompressTarget;
  quality?: number; // 1-100
};

export async function compressBase64(
  base64: string,
  opts: CompressOptions = {}
): Promise<{ bytes: Buffer; mime: string }> {
  const input = Buffer.from(base64, 'base64');
  return compressBuffer(input, opts);
}

export async function compressBuffer(
  input: Buffer,
  opts: CompressOptions = {}
): Promise<{ bytes: Buffer; mime: string }> {
  const {
    target = 'webp',
    quality = 70,
    maxWidth = 1024,
    maxHeight = 1024,
  } = opts;

  let img = sharp(input, { failOnError: false });
  img = img.resize({ width: maxWidth, height: maxHeight, fit: 'inside', withoutEnlargement: true });

  if (target === 'webp') {
    const bytes = await img.webp({ quality, effort: 6 }).toBuffer();
    return { bytes, mime: 'image/webp' };
  }
  if (target === 'jpeg') {
    const bytes = await img.jpeg({ quality, mozjpeg: true }).toBuffer();
    return { bytes, mime: 'image/jpeg' };
  }
  // png (lossy-ish via palette) to keep compatibility where MIME is fixed to png
  const bytes = await img.png({ quality, compressionLevel: 9, palette: true, effort: 10 }).toBuffer();
  return { bytes, mime: 'image/png' };
}

// Specialized helper for legacy Image model which assumes PNG in UI
export async function compressForLegacyPng(
  base64: string,
  opts: CommonOptions & { quality?: number } = {}
): Promise<Buffer> {
  const { quality = 60, maxWidth = 1024, maxHeight = 1024 } = opts;
  const input = Buffer.from(base64, 'base64');
  const out = await sharp(input, { failOnError: false })
    .resize({ width: maxWidth, height: maxHeight, fit: 'inside', withoutEnlargement: true })
    .png({ quality, compressionLevel: 9, palette: true, effort: 10 })
    .toBuffer();
  return out;
}
