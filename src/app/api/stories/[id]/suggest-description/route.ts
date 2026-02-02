'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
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
        const story = await MyPrismaClient().story.findUnique({
            where: { id: idNum },
            include: { storyItems: true },
        });
        if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });

        const hasDescription = !!(story as any).description && String((story as any).description).trim().length > 0;
        if (hasDescription) {
            return NextResponse.json({ error: 'Beschreibung bereits vorhanden' }, { status: 400 });
        }

        const itemsBrief = (story.storyItems || [])
            .sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0))
            .map((it) => {
                const parts = [it.instructionText, it.talkToAssistantExpectedResult].filter(Boolean).map((s) => String(s).trim());
                return parts.length ? `- Schritt ${it.orderNumber}: ${parts.join(' → ')}` : `- Schritt ${it.orderNumber}`;
            })
            .join('\n');

        const system = 'Du bist Redakteur:in. Formuliere eine kurze, gut lesbare, deutschsprachige Storybeschreibung (2–4 Sätze). Sie erklärt inhaltlich, worum es geht und was Lernende erwartet. Keine Anführungszeichen, keine Aufzählungen.';
        const steps = itemsBrief ? `\nSchritte:\n${itemsBrief}` : '';
        const userPrompt = `Story-Titel: ${story.title}\nUntertitel: ${story.subtitle}${steps}`;

        const gpt = await getAnswerFromChatGPT({ content: system, prompt: userPrompt });
        const suggestion: string = (gpt?.choices?.[0]?.message?.content || gpt?.data?.choices?.[0]?.message?.content || '').toString().trim();
        if (!suggestion) return NextResponse.json({ error: 'Keine Beschreibung generiert' }, { status: 500 });

        return NextResponse.json({ suggestion });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
