'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';

type IncomingStoryItem = {
    orderNumber?: number;
    instructionText: string;
    successText?: string;
    errorText?: string;
    helpText?: string;
    talkToAssistantExpectedResult: string;
};

type IncomingStory = {
    title: string;
    subtitle?: string;
    onboardingRequired?: boolean;
    items: IncomingStoryItem[];
};

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const story: IncomingStory | undefined = body?.story;
        if (!story || !Array.isArray(story.items)) {
            return NextResponse.json({ error: 'Invalid payload: story with items required' }, { status: 400 });
        }

        // Build a compact context of the existing story to guide the model
        const itemsSummary = story.items
            .sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0))
            .map((it, idx) => {
                const num = it.orderNumber ?? idx + 1;
                const instr = (it.instructionText || '').replace(/\s+/g, ' ').trim();
                const expect = (it.talkToAssistantExpectedResult || '').replace(/\s+/g, ' ').trim();
                return `${num}. Instruction: ${instr}\n   Expected: ${expect}`;
            })
            .join('\n');

        const systemContent = [
            'Du bist ein Assistent, der für eine Lernstory passende Folge-Items vorschlägt.',
            'Gib ausschließlich ein valides JSON-Objekt zurück (ohne erklärenden Text, ohne Codeblock-Markdown).',
            'Sprache: Deutsch. Formuliere knapp, klar und handlungsorientiert.',
            'Schema des Objekts:',
            '{',
            '  "instructionText": string,',
            '  "successText": string,',
            '  "errorText": string,',
            '  "helpText": string,',
            '  "talkToAssistantExpectedResult": string',
            '}',
            'Beziehe dich stilistisch und inhaltlich auf die vorhandenen Items. Vermeide Wiederholungen.',
        ].join('\n');

        const userPrompt = [
            `Story: ${story.title}`,
            story.subtitle ? `Untertitel: ${story.subtitle}` : undefined,
            story.onboardingRequired ? 'Onboarding: erforderlich' : 'Onboarding: nicht erforderlich',
            '',
            'Bisherige Items (kompakt):',
            itemsSummary || '(keine)',
            '',
            'Erzeuge ein weiteres sinnvolles Story-Item, das logisch auf die bisherigen Schritte folgt.',
            'Nutze das oben angegebene JSON-Schema. Keine zusätzlichen Felder, keine Kommentare.',
        ]
            .filter(Boolean)
            .join('\n');

        const aiRes = await getAnswerFromChatGPT({
            content: systemContent,
            prompt: userPrompt,
        });

        const raw = aiRes?.choices?.[0]?.message?.content ?? '';

        // Extract JSON robustly (strip code fences, select the first {...} block)
        const cleansed = String(raw)
            .replace(/^```(json)?/gi, '')
            .replace(/```$/g, '')
            .trim();
        const match = cleansed.match(/\{[\s\S]*\}/);
        const jsonText = match ? match[0] : cleansed;

        let parsed: any;
        try {
            parsed = JSON.parse(jsonText);
        } catch (err) {
            return NextResponse.json({ error: 'KI-Antwort konnte nicht geparst werden', raw }, { status: 502 });
        }

        // Validate and normalize fields
        const suggestion = {
            instructionText: String(parsed?.instructionText ?? '').trim(),
            successText: String(parsed?.successText ?? '').trim(),
            errorText: String(parsed?.errorText ?? '').trim(),
            helpText: String(parsed?.helpText ?? '').trim(),
            talkToAssistantExpectedResult: String(parsed?.talkToAssistantExpectedResult ?? '').trim(),
        };

        // Require at least instruction and expected result to be non-empty
        if (!suggestion.instructionText || !suggestion.talkToAssistantExpectedResult) {
            return NextResponse.json({ error: 'Unvollständige Felder von der KI', raw, suggestion }, { status: 502 });
        }

        return NextResponse.json({ suggestion });
    } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'Unexpected error' }, { status: 500 });
    }
}

