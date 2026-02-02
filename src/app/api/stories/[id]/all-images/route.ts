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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    noStore();
    const { id } = await params;
    const idNum = Number(id);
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
        const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { logoImageId: true, environmentImageId: true } } as any);
        if (!story) return NextResponse.json([]);

        const logoId = (story as any)?.logoImageId as number | null | undefined;
        const envId = (story as any)?.environmentImageId as number | null | undefined;
        const logo = logoId ? await MyPrismaClient().image.findUnique({ where: { id: logoId } }) : null;
        const env = envId ? await MyPrismaClient().image.findUnique({ where: { id: envId } }) : null;

        const imgs = [
            logo ? { kind: 'logo' as const, img: logo } : null,
            env ? { kind: 'environment' as const, img: env } : null,
        ].filter(Boolean) as Array<{ kind: 'logo' | 'environment'; img: any }>;

        const result = await Promise.all(
            imgs.map(async ({ kind, img }) => {
                const u8 = toUint8Array(img.imageBase64Bytes as unknown);
                let bytes: Buffer = Buffer.from(u8);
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
                    isEnvironment: kind === 'environment',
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
