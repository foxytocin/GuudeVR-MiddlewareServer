'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { ensureStoryCreator } from '@/utils/permissions';

type ItemInput = {
    orderNumber?: number;
    instructionText?: string;
    talkToAssistantExpectedResult?: string;
};

function formatItemsBrief(items: ItemInput[]): string {
    if (!items.length) return '';
    return items
        .map((it, idx) => {
            const order = Number.isFinite(it.orderNumber) ? Number(it.orderNumber) : idx + 1;
            const parts = [it.instructionText, it.talkToAssistantExpectedResult]
                .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
                .map((value) => value.trim());
            if (!parts.length) return `- Schritt ${order}`;
            return `- Schritt ${order}: ${parts.join(' → ')}`;
        })
        .join('\n');
}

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
    const itemsRaw = Array.isArray(body?.items) ? (body.items as ItemInput[]) : [];

    if (!title || !subtitle) {
        return NextResponse.json({ error: 'Titel und Untertitel erforderlich' }, { status: 400 });
    }

    const itemsBrief = formatItemsBrief(itemsRaw);
    const system =
        'Du bist Redakteur:in. Formuliere eine kurze, gut lesbare, deutschsprachige Storybeschreibung (2–4 Sätze). Sie erklärt inhaltlich, worum es geht und was Lernende erwartet. Keine Anführungszeichen, keine Aufzählungen.';
    const steps = itemsBrief ? `\nSchritte:\n${itemsBrief}` : '';
    const userPrompt = `Story-Titel: ${title}\nUntertitel: ${subtitle}${steps}`;

    try {
        const gpt = await getAnswerFromChatGPT({ content: system, prompt: userPrompt });
        const suggestion: string = (
            gpt?.choices?.[0]?.message?.content ||
            (gpt as any)?.data?.choices?.[0]?.message?.content ||
            ''
        )
            .toString()
            .trim();
        if (!suggestion) {
            return NextResponse.json({ error: 'Keine Beschreibung generiert' }, { status: 500 });
        }
        return NextResponse.json({ suggestion });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
