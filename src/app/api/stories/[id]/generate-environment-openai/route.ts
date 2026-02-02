'use server';

import { NextRequest, NextResponse } from 'next/server';
import { generateEnvironmentWithOpenAI } from '@/actions/openai-environment';
import { ensureStoryEditorByStoryId } from '@/utils/permissions';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });

  const guard = await ensureStoryEditorByStoryId(idNum);
  if ('response' in guard) return guard.response;

  try {
    const url = new URL(request.url);
    const qp = url.searchParams;
    const size = qp.get('size');
    const style = qp.get('style');
    const quality = qp.get('quality');
    const model = qp.get('model');
    const outFmt = qp.get('fmt');
    const outQ = qp.get('q');
    const maxW = qp.get('w');
    const maxH = qp.get('h');
    const result = await generateEnvironmentWithOpenAI(idNum, { size, style: style as any, quality: quality as any, model, outFmt: outFmt as any, outQ, maxW, maxH });
    return NextResponse.json({ success: true, id: result.id });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
