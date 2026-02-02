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
        // Optional Performance-Parameter aus Query oder ENV
        const url = new URL(request.url);
        const qp = url.searchParams;
        const sizeParam = qp.get('size') || process.env.OPENAI_IMAGES_SIZE || '1024x1024';
        const qualityParam = qp.get('quality') || process.env.OPENAI_IMAGES_QUALITY || 'standard';
        const styleParam = qp.get('style') || process.env.OPENAI_IMAGES_STYLE || 'vivid';
        const modelParam = qp.get('model') || process.env.OPENAI_IMAGES_MODEL || undefined;
        const fmtParam = (qp.get('fmt') || process.env.STORY_IMAGE_FMT || 'webp').toLowerCase();
        const outQuality = Number(qp.get('q') || process.env.STORY_IMAGE_QUALITY || '70');
        const maxEdge = Number(qp.get('max') || process.env.STORY_IMAGE_MAX || '1024');
        const fmtOverride = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam;
        const result = await generateImageForStory(idNum, {
            size: sizeParam,
            quality: qualityParam,
            style: styleParam,
            model: modelParam,
            targetFormat: fmtOverride,
            qualityValue: outQuality,
            maxEdge,
        });

        return NextResponse.json({ success: true, id: result.id });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
