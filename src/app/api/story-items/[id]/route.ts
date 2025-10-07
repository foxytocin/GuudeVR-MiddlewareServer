'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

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
  if (typeof body.instructionText === 'string') data.instructionText = body.instructionText;
  if (typeof body.talkToAssistantExpectedResult === 'string') data.talkToAssistantExpectedResult = body.talkToAssistantExpectedResult;
  if (typeof body.successText === 'string') data.successText = body.successText;
  if (typeof body.helpText === 'string') data.helpText = body.helpText;
  if (typeof body.errorText === 'string') data.errorText = body.errorText;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Keine gültigen Felder zum Aktualisieren' }, { status: 400 });
  }

  try {
    const updated = await MyPrismaClient().storyItem.update({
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
    await MyPrismaClient().storyItem.delete({ where: { id: idNum } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Löschen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

