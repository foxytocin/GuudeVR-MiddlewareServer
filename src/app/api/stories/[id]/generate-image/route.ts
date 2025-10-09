'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { generateOpenAIImageBase64 } from '@/actions/openai-images';
import { compressBase64 } from '@/utils/image-compress';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    try {
        // Optional Performance-Parameter aus Query oder ENV
        const url = new URL(request.url);
        const qp = url.searchParams;
        const allowedSizes = new Set(['256x256', '512x512', '1024x1024']);
        const allowedQuality = new Set(['standard', 'hd']);
        const allowedStyle = new Set(['vivid', 'natural']);
        const sizeParam = qp.get('size') || process.env.OPENAI_IMAGES_SIZE || '1024x1024';
        const qualityParam = qp.get('quality') || process.env.OPENAI_IMAGES_QUALITY || 'standard';
        const styleParam = qp.get('style') || process.env.OPENAI_IMAGES_STYLE || 'vivid';
        const modelParam = qp.get('model') || process.env.OPENAI_IMAGES_MODEL || undefined;
        const size = allowedSizes.has(sizeParam!) ? (sizeParam as '256x256' | '512x512' | '1024x1024') : '1024x1024';
        const quality = allowedQuality.has(qualityParam!) ? (qualityParam as 'standard' | 'hd') : 'standard';
        const style = allowedStyle.has(styleParam!) ? (styleParam as 'vivid' | 'natural') : 'vivid';

        const story = await MyPrismaClient().story.findUnique({
            where: { id: idNum },
            include: { storyItems: true },
        });
        if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });

        const description = (story as any).description?.toString().trim() || '';
        if (!description) return NextResponse.json({ error: 'Beschreibung erforderlich' }, { status: 400 });

        const itemsBrief = (story.storyItems || [])
            .sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0))
            .map((it) => {
                const parts = [it.instructionText, it.talkToAssistantExpectedResult].filter(Boolean).map((s) => String(s).trim());
                return `- Schritt ${it.orderNumber}: ${parts.join(' → ')}`;
            })
            .join('\n');

        const system = 'Du bist Prompt-Engineer für Bildgenerierung. Erzeuge eine kurze, konkrete deutschsprachige Szenenbeschreibung (max. 180 Zeichen) als Eingabetext für einen Bildgenerator. Nutze Stimmung, Ort, Zeit, Stil. Keine Anführungszeichen.';
        const userPrompt = `Story-Titel: ${story.title}\nUntertitel: ${story.subtitle}\nBeschreibung: ${description}\nSchritte:\n${itemsBrief}`;

        const gpt = await getAnswerFromChatGPT({ content: system, prompt: userPrompt });
        const textAnswer: string = (gpt?.choices?.[0]?.message?.content || (gpt as any)?.data?.choices?.[0]?.message?.content || description || '').toString().trim().slice(0, 1200);

        // Bild mit OpenAI Images API generieren (konfigurierbare Größe/Qualität/Stil/Modell)
        const base64 = await generateOpenAIImageBase64(textAnswer, { size, quality, style, model: modelParam });
        if (!base64) return NextResponse.json({ error: 'Bildgenerierung fehlgeschlagen' }, { status: 500 });

        // Output format/quality can be configured via query or env
        const fmtParam = (qp.get('fmt') || process.env.STORY_IMAGE_FMT || 'webp').toLowerCase();
        const outQuality = Number(qp.get('q') || process.env.STORY_IMAGE_QUALITY || '70');
        const maxEdge = Number(qp.get('max') || process.env.STORY_IMAGE_MAX || '1024');
        const target = fmtParam === 'jpeg' || fmtParam === 'jpg' ? 'jpeg' : fmtParam === 'png' ? 'png' : 'webp';
        const { bytes, mime } = await compressBase64(base64, {
            target,
            quality: Number.isFinite(outQuality) ? outQuality : 70,
            maxWidth: Number.isFinite(maxEdge) ? maxEdge : 1024,
            maxHeight: Number.isFinite(maxEdge) ? maxEdge : 1024,
        });

        const updated = await MyPrismaClient().story.update({
            where: { id: idNum },
            data: {
                imageBase64Bytes: bytes,
                imageMimeType: mime,
            },
        });

        return NextResponse.json({ success: true, id: updated.id });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
