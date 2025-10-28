export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
    noStore();
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return new NextResponse('Bad Request', { status: 400 });
    }

    // Prefer the first non-environment image (by creation time)
    let image = await MyPrismaClient().image.findFirst({ where: { storyId: idNum, isEnvironment: false }, orderBy: { createdAt: 'asc' } });
    if (!image) {
        // Fallback: any image
        image = await MyPrismaClient().image.findFirst({ where: { storyId: idNum }, orderBy: { createdAt: 'asc' } });
    }
    if (!image || !image.imageBase64Bytes) {
        return new NextResponse('Not Found', { status: 404 });
    }

    const mime = image.imageMimeType || 'image/png';
    // Convert to a standards-compliant BodyInit (ArrayBuffer/Blob), not Node Buffer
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
    // Ensure the data is backed by a plain ArrayBuffer (not a SharedArrayBuffer) by copying into a new Uint8Array,
    // then pass the ArrayBuffer to Blob to avoid type incompatibility with SharedArrayBuffer.
    const copy = new Uint8Array(u8.byteLength);
    copy.set(u8, 0);
    const blob = new Blob([copy.buffer], { type: mime });
    return new Response(blob, {
        status: 200,
        headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' },
    });
}
