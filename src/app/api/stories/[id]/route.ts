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
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  try {
    const story = await MyPrismaClient().story.findUnique({
      where: { id: idNum },
      include: { storyItems: true },
    });
    if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
    return NextResponse.json(story);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const idNum = Number(params.id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
  }

  const data: any = {};
  if (typeof body.title === 'string') data.title = body.title;
  if (typeof body.subtitle === 'string') data.subtitle = body.subtitle;
  if (typeof body.onboardingRequired === 'boolean') data.onboardingRequired = body.onboardingRequired;
  if (typeof body.description === 'string') data.description = body.description;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Keine gültigen Felder zum Aktualisieren' }, { status: 400 });
  }

  try {
    const updated = await MyPrismaClient().story.update({
      where: { id: idNum },
      data,
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Aktualisieren';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const idNum = Number(params.id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  try {
    // Erst Child-Records löschen, dann Story (da Relation standardmäßig restriktiert sein kann)
    await MyPrismaClient().storyItem.deleteMany({ where: { storyId: idNum } });
    await MyPrismaClient().story.delete({ where: { id: idNum } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Löschen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
