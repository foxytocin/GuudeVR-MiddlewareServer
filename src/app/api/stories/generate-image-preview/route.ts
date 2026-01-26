'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { generateOpenAIImageBase64 } from '@/actions/openai-images';
import { compressBase64 } from '@/utils/image-compress';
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

    const allowedSizes = new Set(['256x256', '512x512', '1024x1024']);
    const allowedQuality = new Set(['standard', 'hd']);
    const allowedStyle = new Set(['vivid', 'natural']);
    const sizeInput = typeof body?.size === 'string' ? body.size : process.env.OPENAI_IMAGES_SIZE || '1024x1024';
    const qualityInput = typeof body?.quality === 'string' ? body.quality : process.env.OPENAI_IMAGES_QUALITY || 'standard';
    const styleInput = typeof body?.style === 'string' ? body.style : process.env.OPENAI_IMAGES_STYLE || 'vivid';
    const size = allowedSizes.has(sizeInput!) ? (sizeInput as '256x256' | '512x512' | '1024x1024') : '1024x1024';
    const quality = allowedQuality.has(qualityInput!) ? (qualityInput as 'standard' | 'hd') : 'standard';
    const style = allowedStyle.has(styleInput!) ? (styleInput as 'vivid' | 'natural') : 'vivid';
    const model = typeof body?.model === 'string' ? body.model : process.env.OPENAI_IMAGES_MODEL || undefined;

    try {
        const system = [
            'Du bist erfahrener Logo-/Brand-Designer und Prompt-Engineer.',
            'Formuliere eine sehr kurze, präzise deutschsprachige Bildbeschreibung (max. 160 Zeichen)',
            'für ein professionelles Logo/Schriftzug als Schild für einen Tresen.',
            'Stil: minimalistisches, vektorartiges Logo, klare Silhouette, hoher Kontrast, zentriert.',
            'Farbigkeit ausdrücklich erlaubt und erwünscht: 1–3 Hauptfarben, passend zu Thema/Branche.',
            'Logo groß und präsent, darf den Bildbereich dominieren/ausfüllen.',
            'Wenn passend, ein einfaches Piktogramm/Icon passend zur Branche.',
            'Nutze ggf. einen kurzen fiktiven Markennamen aus Titel/Untertitel (max. 2 Wörter).',
            'Hintergrund neutral/ruhig ohne Details. Keine Anführungszeichen, kein Fließtext, kein Wasserzeichen.'
        ].join(' ');
        const userRows = [
            `Titel: ${title}`,
            `Untertitel: ${subtitle}`,
            `Beschreibung: ${description}`,
            'Leite Branche/Thema ab (z. B. Apotheke, Hotel, Café, Werkstatt) und formuliere eine passende Logo-Bildbeschreibung.',
            'Hintergrund neutral/transparent, Fokus auf Emblem/Schriftzug.'
        ];
        const userPrompt = userRows.join('\n');

        const gpt = await getAnswerFromChatGPT({ content: system, prompt: userPrompt });
        const textAnswer: string = (gpt?.choices?.[0]?.message?.content || (gpt as any)?.data?.choices?.[0]?.message?.content || description || '').toString().trim().slice(0, 1200);

        const base64 = await generateOpenAIImageBase64(textAnswer, { size, quality, style, model });
        if (!base64) {
            throw new Error('Bildgenerierung fehlgeschlagen');
        }

        const targetFmt = (typeof body?.target === 'string' ? body.target : process.env.STORY_IMAGE_FMT || 'webp').toLowerCase();
        const outQuality = Number(body?.qualitySetting ?? process.env.STORY_IMAGE_QUALITY ?? '70');
        const maxEdge = Number(body?.maxEdge ?? process.env.STORY_IMAGE_MAX ?? '1024');
        const target = targetFmt === 'jpeg' || targetFmt === 'jpg' ? 'jpeg' : targetFmt === 'png' ? 'png' : 'webp';

        const { bytes, mime } = await compressBase64(base64, {
            target,
            quality: Number.isFinite(outQuality) ? outQuality : 70,
            maxWidth: Number.isFinite(maxEdge) ? maxEdge : 1024,
            maxHeight: Number.isFinite(maxEdge) ? maxEdge : 1024,
        });

        const resultBase64 = bytes.toString('base64');
        return NextResponse.json({ imageBase64: resultBase64, imageMimeType: mime, prompt: textAnswer });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
