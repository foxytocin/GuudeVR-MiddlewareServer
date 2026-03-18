'use server';

import { NextRequest, NextResponse } from 'next/server';
import { generateImageForStory } from '@/actions/story-image';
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
        // Legacy-OpenAI-Parameter bleiben als Kompatibilitaetsschicht erhalten und werden intern auf SD-Settings gemappt.
        const url = new URL(request.url);
        const qp = url.searchParams;
        const sizeParam = qp.get('size') || process.env.OPENAI_IMAGES_SIZE || '1024x1024';
        const qualityParam = qp.get('quality') || process.env.OPENAI_IMAGES_QUALITY || 'standard';
        const styleParam = qp.get('style') || process.env.OPENAI_IMAGES_STYLE || 'vivid';
        const widthParam = qp.get('w') || qp.get('width') || undefined;
        const heightParam = qp.get('h') || qp.get('height') || undefined;
        const stepsParam = qp.get('steps') || undefined;
        const fmtParam = (qp.get('fmt') || process.env.STORY_IMAGE_FMT || 'webp').toLowerCase();
        const outQuality = Number(qp.get('q') || process.env.STORY_IMAGE_QUALITY || '70');
        const maxEdge = Number(qp.get('max') || process.env.STORY_IMAGE_MAX || '1024');
        const fmtOverride = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam;
        const result = await generateImageForStory(idNum, {
            size: sizeParam,
            quality: qualityParam,
            style: styleParam,
            targetFormat: fmtOverride,
            qualityValue: outQuality,
            maxEdge,
            width: widthParam,
            height: heightParam,
            steps: stepsParam,
        });

        return NextResponse.json({ success: true, id: result.id });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
