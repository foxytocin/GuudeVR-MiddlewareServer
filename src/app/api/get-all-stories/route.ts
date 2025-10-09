export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import { getAllStories } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest) {
  noStore();
  try {
    const stories = await getAllStories();
    return NextResponse.json(stories ?? []);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

