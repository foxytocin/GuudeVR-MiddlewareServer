'use server';

import { NextRequest, NextResponse } from 'next/server';
import { generateEnvironmentPanoramaForStory } from '@/actions/story-environment';
import { ensureStoryEditorByStoryId } from '@/utils/permissions';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) {
    return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
  }

  const guard = await ensureStoryEditorByStoryId(idNum);
  if ('response' in guard) return guard.response;

  try {
    const url = new URL(request.url);
    const qp = url.searchParams;
    const width = qp.get('w');
    const height = qp.get('h');
    const steps = qp.get('steps');
    const fmt = qp.get('fmt');
    const q = qp.get('q');

    const result = await generateEnvironmentPanoramaForStory(idNum, {
      width,
      height,
      steps,
      targetFormat: fmt,
      quality: q,
    });
    return NextResponse.json({ success: true, id: result.id, width: result.width, height: result.height });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
