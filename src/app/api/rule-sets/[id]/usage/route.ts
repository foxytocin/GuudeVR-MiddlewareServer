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
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }
  try {
    const stories = await MyPrismaClient().story.findMany({
      where: { ruleSetId: idNum },
      select: { id: true, title: true, token: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ count: stories.length, stories });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
