export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { compressBuffer } from '@/utils/image-compress';

// Small version of the environment image for the web interface.
// The VR headset keeps using /environment-image, which delivers the original.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const idNum = Number((await params).id);
    if (!Number.isInteger(idNum)) return new NextResponse('Bad Request', { status: 400 });

    const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { environmentImage: { select: { imageBase64Bytes: true } } } });
    const original = story?.environmentImage?.imageBase64Bytes;
    if (!original) return new NextResponse('Not Found', { status: 404 });

    const requested = Number(new URL(request.url).searchParams.get('width'));
    const width = Number.isFinite(requested) && requested > 0 ? Math.min(Math.max(Math.round(requested), 64), 1280) : 640;
    const { bytes, mime } = await compressBuffer(Buffer.from(original), { target: 'webp', quality: 75, maxWidth: width, maxHeight: width });

    return new Response(new Uint8Array(bytes), { status: 200, headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' } });
}
