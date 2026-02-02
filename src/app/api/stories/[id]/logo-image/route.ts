export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { compressBuffer, type CompressTarget } from '@/utils/image-compress';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    noStore();
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return new NextResponse('Bad Request', { status: 400 });
    }

    const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { logoImageId: true } } as any);
    const imageId = (story as any)?.logoImageId as number | null | undefined;
    const image = imageId ? await MyPrismaClient().image.findUnique({ where: { id: imageId } }) : null;
    if (!image || !image.imageBase64Bytes) {
        return new NextResponse('Not Found', { status: 404 });
    }

    const url = new URL(request.url);
    const fmtParam = (url.searchParams.get('fmt') || url.searchParams.get('format') || '').toLowerCase();
    const qualityParam = url.searchParams.get('q');
    const maxParam = url.searchParams.get('max');
    const wantTarget: CompressTarget | null = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam === 'png' ? 'png' : fmtParam === 'webp' ? 'webp' : null;
    const outQ = Number(qualityParam);
    const maxEdge = Number(maxParam);

    let mime = image.imageMimeType || 'image/png';
    const raw: unknown = image.imageBase64Bytes as unknown;
    let u8: Uint8Array;
    if (raw instanceof Uint8Array) {
        u8 = raw;
    } else if (raw && typeof (raw as any).buffer === 'object' && typeof (raw as any).byteLength === 'number') {
        const view = raw as ArrayBufferView;
        u8 = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    } else if (raw instanceof ArrayBuffer) {
        u8 = new Uint8Array(raw);
    } else {
        const buf = Buffer.from(raw as any);
        u8 = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    let bytes: Buffer = Buffer.from(u8);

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

    const blob = new Blob([new Uint8Array(bytes)], { type: mime });
    return new Response(blob, {
        status: 200,
        headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' },
    });
}

export async function HEAD(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    noStore();
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) return new NextResponse(undefined, { status: 400 });
    const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { logoImageId: true } as any });
    if (!story?.logoImageId) return new NextResponse(undefined, { status: 404 });
    return new NextResponse(undefined, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
