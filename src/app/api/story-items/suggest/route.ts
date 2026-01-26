'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { canCreateOrEditStories, getSessionUser } from '@/utils/permissions';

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
    description?: string;
    onboardingRequired?: boolean;
    items: IncomingStoryItem[];
};

function enforceDirectSpeechQuestion(value: string): string {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed) return trimmed;
    const withoutQuotes = trimmed
        .replace(/^[„“"']+/, '')
        .replace(/[„“"']+$/, '')
        .trim();
    let core = withoutQuotes.replace(/\s+/g, ' ');
    if (!core.endsWith('?')) {
        core = core.replace(/[\s.!\u2026]+$/u, '').trim();
        if (!core.endsWith('?')) {
            core = `${core}?`;
        }
    }
    return `„${core}“`;
}

export async function POST(request: NextRequest) {
    try {
        const sessionUser = await getSessionUser();
        if (!sessionUser) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 });
        if (!canCreateOrEditStories(sessionUser)) return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 });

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

        // Simple heuristic: did the last item contain a farewell/closing?
        const last = story.items[story.items.length - 1];
        const lastCombined = `${last?.instructionText || ''} ${last?.talkToAssistantExpectedResult || ''}`.toLowerCase();
        const ended = /auf wiedersehen|tsch[üu]ss|tschus|tsch\u00fcss|verabschied|sch\u00F6nen tag|bis bald|bis dann|danke.*(wiedersehen|tsch|tschau)/i.test(lastCombined);

        // Improved prompt including description and conversational guidance
        const systemPrompt = [
            'Du bist ein Assistent, der für eine Lernstory ein passendes NÄCHSTES Story-Item vorschlägt.',
            'Gib ausschließlich ein valides JSON-Objekt zurück (ohne erklärenden Text, ohne Codeblock-Markdown).',
            'Sprache: Deutsch.',
            'Vorgaben zum Stil und Inhalt:',
            '- instructionText: Formuliere als gesprochene Äußerung einer Person an eine andere (z. B. „Erzähle mir …“, „Beschreibe …“, „Wie würdest du …?“).',
            '- instructionText muss in wörtlicher Rede mit Anführungszeichen („…?“) stehen und als offene Frage oder Gesprächsimpuls formuliert sein.',
            '- Bleibe in der Rolle der bisherigen Sprecherin/des bisherigen Sprechers und führe das Gespräch organisch weiter.',
            '- Knüpfe an vorherige Antworten oder besprochene Details an (z. B. erwähne bereits genannte Wünsche, führe logische nächste Schritte oder Zusatzangebote ein).',
            '- Fördere ein natürliches Gespräch: offene Fragen, persönliche Meinung möglich, direkte Ansprache.',
            '- Nur verbale Aufgaben (Fragen, Rechnen, Aufzählen, Beschreiben, Sich-Vorstellen etc.). Keine physischen/technischen Handlungen.',
            '- talkToAssistantExpectedResult: präzise Beschreibung der erwarteten verbalen Antwort (Inhalt/Struktur/Kriterien).',
            '- talkToAssistantExpectedResult beschreibt den passenden Beitrag an genau dieser Stelle des Dialogs (inkl. Bezug auf bereits bekannte Informationen).',
            '- successText: WÖRTLICHE Kurz-Reaktion des Avatars auf eine korrekte Antwort, z. B. „Genau, das passt – dann nehmen wir …“; muss direkt sprechen, nicht beschreiben.',
            '- errorText: typische Fehler/Missverständnisse.',
            '- helpText: kurzer Hinweis/Beispiel zur Hilfestellung.',
            '- Rollenspiel-Charakter: Erzeuge einen natürlich wirkenden Dialog zwischen zwei Personen (z. B. Hotelrezeption – Bewerber, Arzt – Patient, Restaurant – Gast, Kino – Freund:innen etc.).',
            '- Wenn noch keine bisherigen Items vorhanden sind, beginne mit einer höflichen Begrüßung und einer sinnvollen Eröffnungsfrage/Angebot.',
            '- Wenn die bisherigen Items bereits eine Verabschiedung/Schluss nahelegen, begründe plausibel die Gesprächsaufnahme (z. B. „Mir ist noch etwas eingefallen …“, „Ich hätte noch eine kurze Frage …“).',
            '- Smalltalk ist erlaubt, solange er zum Thema passt und das Gespräch natürlich macht.',
            '- Beachte: Du erzeugst nur das NÄCHSTE Item – die gesamte Story soll einen Anfang und ein Ende haben, aber du fokussierst auf den nächsten sinnvollen Schritt.',
            'Schema des JSON-Objekts:',
            '{',
            '  "instructionText": string,',
            '  "successText": string,',
            '  "errorText": string,',
            '  "helpText": string,',
            '  "talkToAssistantExpectedResult": string',
            '}',
            'Beziehe dich auf Titel, Untertitel, Beschreibung (falls vorhanden) und die bisherigen Items. Vermeide Wiederholungen.',
        ].join('\n');

        const userPrompt2 = [
            `Story: ${story.title}`,
            story.subtitle ? `Untertitel: ${story.subtitle}` : undefined,
            (story as any).description ? `Beschreibung: ${(story as any).description}` : undefined,
            story.onboardingRequired ? 'Onboarding: erforderlich' : 'Onboarding: nicht erforderlich',
            '',
            'Bisherige Items (kompakt):',
            itemsSummary || '(keine)',
            '',
            `Hinweis: Vorherige Verabschiedung erkannt: ${ended ? 'ja' : 'nein'}`,
            '',
            'Erzeuge genau EIN weiteres sinnvolles Story-Item, das logisch zum Kontext passt.',
            'Nutze das oben angegebene JSON-Schema. Keine zusätzlichen Felder, keine Kommentare.',
        ]
            .filter(Boolean)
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
            content: systemPrompt,
            prompt: userPrompt2,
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

        suggestion.instructionText = enforceDirectSpeechQuestion(suggestion.instructionText);

        // Require at least instruction and expected result to be non-empty
        if (!suggestion.instructionText || !suggestion.talkToAssistantExpectedResult) {
            return NextResponse.json({ error: 'Unvollständige Felder von der KI', raw, suggestion }, { status: 502 });
        }

        return NextResponse.json({ suggestion });
    } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'Unexpected error' }, { status: 500 });
    }
}
