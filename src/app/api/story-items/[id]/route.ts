'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { StoryBranchPath } from '@prisma/client';
import { ensureStoryEditorByItemId } from '@/utils/permissions';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  const guard = await ensureStoryEditorByItemId(idNum);
  if ('response' in guard) return guard.response;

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
  if (typeof body.allowSmalltalk === 'boolean') data.allowSmalltalk = body.allowSmalltalk;
  if (typeof body.isBranchingPoint === 'boolean') data.isBranchingPoint = body.isBranchingPoint;
  if (typeof body.decisionExpectedResultA === 'string') data.decisionExpectedResultA = body.decisionExpectedResultA;
  if (typeof body.decisionExpectedResultB === 'string') data.decisionExpectedResultB = body.decisionExpectedResultB;

  if (body.branchParentId !== undefined) {
    const branchParentId = body.branchParentId === null ? null : Number(body.branchParentId);
    if (branchParentId !== null && !Number.isFinite(branchParentId)) {
      return NextResponse.json({ error: 'branchParentId ist ungültig' }, { status: 400 });
    }
    data.branchParentId = branchParentId;
  }

  if (body.branchPath !== undefined) {
    if (body.branchPath === 'A') data.branchPath = StoryBranchPath.A;
    else if (body.branchPath === 'B') data.branchPath = StoryBranchPath.B;
    else if (body.branchPath === 'MAIN') data.branchPath = StoryBranchPath.MAIN;
    else return NextResponse.json({ error: 'branchPath muss MAIN, A oder B sein' }, { status: 400 });
  }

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

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  const guard = await ensureStoryEditorByItemId(idNum);
  if ('response' in guard) return guard.response;

  try {
    const prisma = MyPrismaClient();
    const queue: number[] = [idNum];
    const allIds = new Set<number>();

    while (queue.length > 0) {
      const current = queue.pop();
      if (current === undefined || allIds.has(current)) continue;
      allIds.add(current);
      const children = await prisma.storyItem.findMany({ where: { branchParentId: current }, select: { id: true } });
      children.forEach((c) => queue.push(c.id));
    }

    await prisma.storyItem.deleteMany({ where: { id: { in: Array.from(allIds) } } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Löschen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
