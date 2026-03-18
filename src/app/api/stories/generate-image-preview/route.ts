'use server';

import { NextRequest, NextResponse } from 'next/server';
import { generateImagePreviewForDraft } from '@/actions/story-image';
import { ensureStoryCreator } from '@/utils/permissions';

export async function POST(request: NextRequest) {
    const guard = await ensureStoryCreator();
    if ('response' in guard) return guard.response;

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body?.subtitle === 'string' ? body.subtitle.trim() : '';
    const description = typeof body?.description === 'string' ? body.description.trim() : '';

    if (!title || !subtitle) {
        return NextResponse.json({ error: 'Titel und Untertitel erforderlich' }, { status: 400 });
    }
    if (!description) {
        return NextResponse.json({ error: 'Beschreibung erforderlich' }, { status: 400 });
    }

    const sizeInput = typeof body?.size === 'string' ? body.size : process.env.OPENAI_IMAGES_SIZE || '1024x1024';
    const qualityInput = typeof body?.quality === 'string' ? body.quality : process.env.OPENAI_IMAGES_QUALITY || 'standard';
    const styleInput = typeof body?.style === 'string' ? body.style : process.env.OPENAI_IMAGES_STYLE || 'vivid';

    try {
        const targetFmt = (typeof body?.target === 'string' ? body.target : process.env.STORY_IMAGE_FMT || 'webp').toLowerCase();
        const outQuality = Number(body?.qualitySetting ?? process.env.STORY_IMAGE_QUALITY ?? '70');
        const maxEdge = Number(body?.maxEdge ?? process.env.STORY_IMAGE_MAX ?? '1024');
        const result = await generateImagePreviewForDraft(
            {
                title,
                subtitle,
                description,
            },
            {
                size: sizeInput,
                quality: qualityInput,
                style: styleInput,
                targetFormat: targetFmt === 'jpg' ? 'jpeg' : targetFmt,
                qualityValue: outQuality,
                maxEdge,
                width: body?.width,
                height: body?.height,
                steps: body?.steps,
            },
        );

        return NextResponse.json({
            imageBase64: result.imageBase64,
            imageMimeType: result.imageMimeType,
            prompt: result.prompt,
        });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
