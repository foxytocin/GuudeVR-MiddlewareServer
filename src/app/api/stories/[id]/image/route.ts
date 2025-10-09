import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return new NextResponse('Bad Request', { status: 400 });
    }

    const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { imageBase64Bytes: true, imageMimeType: true } });
    if (!story || !story.imageBase64Bytes) {
        return new NextResponse('Not Found', { status: 404 });
    }

    const mime = story.imageMimeType || 'image/png';
    return new NextResponse(Buffer.from(story.imageBase64Bytes), {
        status: 200,
        headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
}
