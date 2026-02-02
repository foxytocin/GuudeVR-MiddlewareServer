export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  noStore();
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) return new NextResponse('Bad Request', { status: 400 });

  const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { environmentImageId: true } } as any);
  const imageId = (story as any)?.environmentImageId as number | null | undefined;
  const image = imageId ? await MyPrismaClient().image.findUnique({ where: { id: imageId } }) : null;
  if (!image || !image.imageBase64Bytes) return new NextResponse('Not Found', { status: 404 });

  // Normalize Prisma Bytes -> Uint8Array -> standalone Buffer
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
    const b = Buffer.from(raw as any);
    u8 = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  }
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8, 0);
  const mime = image.imageMimeType || 'image/jpeg';
  const blob = new Blob([copy.buffer], { type: mime });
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
  const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, select: { environmentImageId: true } as any });
  if (!story?.environmentImageId) return new NextResponse(undefined, { status: 404 });
  return new NextResponse(undefined, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
