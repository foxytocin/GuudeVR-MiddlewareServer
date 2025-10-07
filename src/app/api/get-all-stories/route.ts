'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getAllStories } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest) {
  try {
    const stories = await getAllStories();
    return NextResponse.json(stories ?? []);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

