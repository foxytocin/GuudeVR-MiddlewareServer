export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { compressBuffer, type CompressTarget } from '@/utils/image-compress';

function toUint8Array(raw: unknown): Uint8Array {
    if (raw instanceof Uint8Array) return raw;
    if (raw && typeof (raw as any).buffer === 'object' && typeof (raw as any).byteLength === 'number') {
        const view = raw as ArrayBufferView;
        return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    }
    if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
    const buf = Buffer.from(raw as any);
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
    noStore();
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
    }

    try {
        const url = new URL(request.url);
        const fmtParam = (url.searchParams.get('fmt') || url.searchParams.get('format') || '').toLowerCase();
        const qualityParam = url.searchParams.get('q');
        const maxParam = url.searchParams.get('max');
        const wantTarget: CompressTarget | null = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam === 'png' ? 'png' : fmtParam === 'webp' ? 'webp' : null;
        const outQ = Number(qualityParam);
        const maxEdge = Number(maxParam);
        const images = await MyPrismaClient().image.findMany({
            where: { storyId: idNum },
            orderBy: { createdAt: 'asc' },
            select: { id: true, imageBase64Bytes: true, imageMimeType: true, createdAt: true, updatedAt: true, isEnvironment: true },
        });

        const result = await Promise.all(
            images.map(async (img) => {
                const u8 = toUint8Array(img.imageBase64Bytes as unknown);
                let bytes = Buffer.from(u8);
                let mime = img.imageMimeType || 'image/png';

                if (wantTarget) {
                    const { bytes: out, mime: outMime } = await compressBuffer(bytes, {
                        target: wantTarget,
                        quality: Number.isFinite(outQ) ? Math.max(1, Math.min(100, outQ)) : 80,
                        maxWidth: Number.isFinite(maxEdge) ? Math.max(32, Math.min(4096, maxEdge)) : 1024,
                        maxHeight: Number.isFinite(maxEdge) ? Math.max(32, Math.min(4096, maxEdge)) : 1024,
                    });
                    bytes = out;
                    mime = outMime;
                }

                const base64 = bytes.toString('base64');
                return {
                    id: img.id,
                    createdAt: img.createdAt,
                    updatedAt: img.updatedAt,
                    isEnvironment: (img as any).isEnvironment === true,
                    imageMimeType: mime,
                    imageBase64: base64,
                };
            })
        );

        return NextResponse.json(result);
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
