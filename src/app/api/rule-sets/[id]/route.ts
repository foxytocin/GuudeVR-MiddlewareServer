export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { ensureRuleSetEditor } from '@/utils/permissions';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  noStore();
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }
  try {
    const ruleSet = await MyPrismaClient().ruleSet.findUnique({ where: { id: idNum } });
    if (!ruleSet) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
    return NextResponse.json(ruleSet);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  const guard = await ensureRuleSetEditor(idNum);
  if ('response' in guard) return guard.response;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
  }
  const data: any = {};
  if (typeof body.name === 'string') data.name = body.name;
  if (typeof body.description === 'string') {
    const trimmed = body.description.trim();
    data.description = trimmed.length > 0 ? body.description : null;
  } else if (body.description === null) {
    data.description = null;
  }
  if (typeof body.generalRules === 'string') data.generalRules = body.generalRules;
  if (typeof body.successRules === 'string') data.successRules = body.successRules;
  if (typeof body.helpRules === 'string') data.helpRules = body.helpRules;
  if (typeof body.errorRules === 'string') data.errorRules = body.errorRules;
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Keine gültigen Felder zum Aktualisieren' }, { status: 400 });
  }
  try {
    const updated = await MyPrismaClient().ruleSet.update({ where: { id: idNum }, data });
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

  const guard = await ensureRuleSetEditor(idNum);
  if ('response' in guard) return guard.response;
  try {
    const ruleSet = await MyPrismaClient().ruleSet.findUnique({ where: { id: idNum } });
    if (!ruleSet) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
    if (ruleSet.name === DEFAULT_RULESET_NAME) {
      return NextResponse.json({ error: 'Das Default RuleSet kann nicht gelöscht werden.' }, { status: 403 });
    }
    // Ensure no stories still reference this RuleSet
    const count = await MyPrismaClient().story.count({ where: { ruleSetId: idNum } });
    if (count > 0) {
      return NextResponse.json({ error: 'RuleSet ist noch Stories zugeordnet und kann nicht gelöscht werden.' }, { status: 409 });
    }
    await MyPrismaClient().ruleSet.delete({ where: { id: idNum } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Löschen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
