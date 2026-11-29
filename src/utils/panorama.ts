import sharp from 'sharp';

// Generated environments rarely match at their left and right edge. Cross-fading the right
// edge onto the left one (and cutting it off) makes the panorama repeat without a visible seam.
export async function makeSeamlessPanorama(input: Buffer, overlapShare = 0.12): Promise<Buffer> {
    const { width, height } = await sharp(input).metadata();
    if (!width || !height) return input;
    const overlap = Math.round(width * overlapShare);

    const fade = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${overlap}" height="${height}"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
    );
    const rightEdge = await sharp(input)
        .extract({ left: width - overlap, top: 0, width: overlap, height })
        .ensureAlpha()
        .composite([{ input: fade, blend: 'dest-in' }])
        .png()
        .toBuffer();

    return sharp(input)
        .extract({ left: 0, top: 0, width: width - overlap, height })
        .composite([{ input: rightEdge, left: 0, top: 0 }])
        .png()
        .toBuffer();
}
