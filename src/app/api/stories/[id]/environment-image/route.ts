export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { compressBuffer, type CompressTarget } from '@/utils/image-compress';
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  noStore();
  const idNum = Number(params.id);
  if (!Number.isFinite(idNum)) return new NextResponse('Bad Request', { status: 400 });

  // Latest explicit environment image
  const image = await MyPrismaClient().image.findFirst({ where: { storyId: idNum, isEnvironment: true }, orderBy: { createdAt: 'desc' } });
  if (!image || !image.imageBase64Bytes) return new NextResponse('Not Found', { status: 404 });

  const url = new URL(request.url);
  const fmtParam = (url.searchParams.get('fmt') || '').toLowerCase();
  const maxParam = Number(url.searchParams.get('max'));
  const qParam = Number(url.searchParams.get('q'));
  const wantTarget: CompressTarget | null = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam === 'png' ? 'png' : fmtParam === 'webp' ? 'webp' : null;

  let buf = Buffer.from(image.imageBase64Bytes as any);
  let mime = image.imageMimeType || 'image/jpeg';

  if (wantTarget || Number.isFinite(maxParam) || Number.isFinite(qParam)) {
    const { bytes, mime: outMime } = await compressBuffer(buf, {
      target: wantTarget ?? (mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpeg'),
      quality: Number.isFinite(qParam) ? Math.max(1, Math.min(100, qParam)) : 85,
      maxWidth: Number.isFinite(maxParam) ? Math.max(64, Math.min(8192, maxParam)) : undefined,
      maxHeight: Number.isFinite(maxParam) ? Math.max(64, Math.min(8192, maxParam)) : undefined,
    });
    buf = bytes;
    mime = outMime;
  }

  const blob = new Blob([buf], { type: mime });
  return new Response(blob, { status: 200, headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' } });
}

export async function HEAD(request: NextRequest, { params }: { params: { id: string } }) {
  noStore();
  const idNum = Number(params.id);
  if (!Number.isFinite(idNum)) return new NextResponse(undefined, { status: 400 });
  const image = await MyPrismaClient().image.findFirst({ where: { storyId: idNum, isEnvironment: true }, orderBy: { createdAt: 'desc' } });
  if (!image) return new NextResponse(undefined, { status: 404 });
  return new NextResponse(undefined, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
