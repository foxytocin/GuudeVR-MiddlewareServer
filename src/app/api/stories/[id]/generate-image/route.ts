import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { generateOpenAIImageBase64 } from '@/actions/openai-images';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    try {
        const story = await MyPrismaClient().story.findUnique({
            where: { id: idNum },
            include: { storyItems: true },
        });
        if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });

        const description = (story as any).description?.toString().trim() || '';
        if (!description) return NextResponse.json({ error: 'Beschreibung erforderlich' }, { status: 400 });

        const itemsBrief = (story.storyItems || [])
            .sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0))
            .map((it) => `- Schritt ${it.orderNumber}: ${[it.instructionText, it.talkToAssistantExpectedResult].filter(Boolean).join(' → ')}`)
            .join('\n');

        const system = 'Du bist Prompt-Engineer für Bildgenerierung. Erzeuge eine kurze, konkrete deutschsprachige Szenenbeschreibung (max. 180 Zeichen) als Eingabetext für einen Bildgenerator. Nutze Stimmung, Ort, Zeit, Stil. Keine Anführungszeichen.';
        const userPrompt = `Story-Titel: ${story.title}\nUntertitel: ${story.subtitle}\nBeschreibung: ${description}\nSchritte:\n${itemsBrief}`;

        const gpt = await getAnswerFromChatGPT({ content: system, prompt: userPrompt });
        const textAnswer: string = (gpt?.choices?.[0]?.message?.content || gpt?.data?.choices?.[0]?.message?.content || description || '').toString().trim().slice(0, 1200);

        // Generate image using OpenAI Images API
        const base64 = await generateOpenAIImageBase64(textAnswer, { size: '1024x1024', quality: 'standard', style: 'vivid' });
        if (!base64) return NextResponse.json({ error: 'Bildgenerierung fehlgeschlagen' }, { status: 500 });

        const mime = 'image/png';
        const bytes = Buffer.from(base64, 'base64');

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
