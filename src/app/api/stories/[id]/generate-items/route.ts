'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';

const MIN_ITEMS = 3;
const MAX_ITEMS = 10;

type GeneratedItem = {
    instructionText: string;
    talkToAssistantExpectedResult: string;
    successText: string;
    helpText: string;
    errorText: string;
};

function sanitizeString(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function enforceDirectSpeechQuestion(value: string): string {
    const trimmed = sanitizeString(value);
    if (!trimmed) return trimmed;
    const withoutQuotes = trimmed.replace(/^[„“"']+/, '').replace(/[„“"']+$/, '').trim();
    let core = withoutQuotes.replace(/\s+/g, ' ');
    if (!core.endsWith('?')) {
        core = core.replace(/[\s.!\u2026]+$/u, '').trim();
        if (!core.endsWith('?')) {
            core = `${core}?`;
        }
    }
    return `„${core}“`;
}

function parseGeneratedItems(raw: string): GeneratedItem[] {
    if (!raw) return [];
    const cleansed = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = cleansed.match(/\[[\s\S]*\]/);
    const jsonText = match ? match[0] : cleansed;
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) {
        throw new Error('KI-Antwort ist kein Array');
    }
    return parsed.map((entry: any, idx: number) => {
        const instructionText = sanitizeString(entry?.instructionText);
        const expected = sanitizeString(entry?.talkToAssistantExpectedResult);
        if (!instructionText) {
            throw new Error(`KI-Item ${idx + 1} ohne instructionText`);
        }
        if (!expected) {
            throw new Error(`KI-Item ${idx + 1} ohne talkToAssistantExpectedResult`);
        }
        return {
            instructionText: enforceDirectSpeechQuestion(instructionText),
            talkToAssistantExpectedResult: expected,
            successText: sanitizeString(entry?.successText),
            helpText: sanitizeString(entry?.helpText),
            errorText: sanitizeString(entry?.errorText),
        };
    });
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const requestedCount = Number(body?.count);
    const count = Number.isFinite(requestedCount) ? Math.max(MIN_ITEMS, Math.min(MAX_ITEMS, requestedCount)) : 5;

    try {
        const story = await MyPrismaClient().story.findUnique({
            where: { id: idNum },
            include: { storyItems: true },
        });
        if (!story) {
            return NextResponse.json({ error: 'Story nicht gefunden' }, { status: 404 });
        }
        if ((story.storyItems?.length ?? 0) > 0) {
            return NextResponse.json({ error: 'Story besitzt bereits Items' }, { status: 400 });
        }

        const title = sanitizeString(story.title);
        const subtitle = sanitizeString(story.subtitle);
        const description = sanitizeString((story as any).description);
        if (!title || !subtitle || !description) {
            return NextResponse.json({ error: 'Titel, Untertitel und Beschreibung werden benötigt' }, { status: 400 });
        }

        const systemPrompt = [
            'Du bist Drehbuchautor:in für dialogbasierte Lernstories in Deutsch als Fremdsprache.',
            'Erstelle exakt die angeforderte Anzahl an Story-Items als JSON-Array (ohne zusätzliche Kommentare, ohne Markdown).',
            'Ziel: Übung von alltagsnahen Gesprächssituationen; die Lernenden sollen aktiv auf Deutsch antworten.',
            'Anforderungen an jedes Item:',
            '- instructionText: gesprochener Satz des KI-Avatars, höflich, motivierend, direkte Ansprache („Erzähl mir…“, „Wie würdest du…?“ etc.). Fordere immer zu einer Antwort/Reaktion auf.',
            '- instructionText muss wörtliche Rede sein: Setze Anführungszeichen („…?“) und formuliere eine Frage oder Gesprächseinladung, die zur aktiven Antwort auffordert.',
            '- Halte konsequent die Rolle und Perspektive des KI-Avatars gemäß Szenario ein (z. B. Barista, Arzt, Verkäuferin).',
            '- Sorge für einen echten Dialogfluss: Jedes Item greift Informationen aus den vorherigen Items auf (z. B. bereits gewählte Sorte, Größe, besondere Wünsche) oder führt logisch den nächsten Schritt der Situation ein.',
            '- Vermeide isolierte, thematisch unzusammenhängende Fragen; führe das Gespräch Schritt für Schritt durch die reale Situation (z. B. Begrüßung → Bedarf ermitteln → Optionen anbieten → Zusatzangebote → Abschluss).',
            '- talkToAssistantExpectedResult: konkrete Erwartung an die Antwort der lernenden Person (Inhalt, Umfang, evtl. sprachliche Hinweise).',
            '- Formuliere talkToAssistantExpectedResult so, dass es den erwarteten Beitrag innerhalb der fortlaufenden Szene beschreibt (z. B. welche Bestellung genannt werden soll, wie auf Zusatzangebote reagiert wird).',
            '- successText: kurze positive Reaktion des Avatars, falls die erwartete Antwort kommt.',
            '- helpText: kurzer Tipp/Beispiel, wie geantwortet werden kann.',
            '- errorText: Hinweis auf typische Fehler oder Missverständnisse und wie man sie vermeidet.',
            'Gesamtstruktur der Story:',
            '- Das erste Item ist ein warmer Einstieg mit Begrüßung, schafft Kontext und motiviert zum Mitmachen.',
            '- Die mittleren Items steigern die Herausforderung schrittweise (z. B. längere Antworten, Begründungen, Rollenspiele).',
            '- Das letzte Item führt zu einem klaren Abschluss (z. B. Zusammenfassung, Abschiedsformel, Ausblick) und bezieht sich auf das gemeinsame Ergebnis.',
            'Alle Texte in deutscher Sprache.',
            'Gib ausschließlich das JSON-Array zurück.',
        ].join('\n');

        const userPrompt = [
            `Story-Titel: ${title}`,
            `Untertitel: ${subtitle}`,
            `Beschreibung: ${description}`,
            '',
            `Anzahl der gewünschten Items: ${count}`,
            'Erzeuge ein Array mit genau so vielen Objekten in der Reihenfolge des Gesprächsverlaufs.',
        ].join('\n');

        const aiResponse = await getAnswerFromChatGPT({
            content: systemPrompt,
            prompt: userPrompt,
        });

        const raw = aiResponse?.choices?.[0]?.message?.content ?? '';
        let generated: GeneratedItem[];
        try {
            generated = parseGeneratedItems(raw);
        } catch (err: any) {
            return NextResponse.json({ error: err?.message || 'KI-Antwort konnte nicht verarbeitet werden', raw }, { status: 502 });
        }

        if (generated.length !== count) {
            return NextResponse.json(
                { error: `KI lieferte ${generated.length} Items, erwartet wurden ${count}`, raw },
                { status: 502 }
            );
        }

        const createdItems = await MyPrismaClient().$transaction(
            generated.map((entry, idx) =>
                MyPrismaClient().storyItem.create({
                    data: {
                        storyId: story.id,
                        orderNumber: idx + 1,
                        instructionText: entry.instructionText,
                        talkToAssistantExpectedResult: entry.talkToAssistantExpectedResult,
                        successText: entry.successText,
                        helpText: entry.helpText,
                        errorText: entry.errorText,
                    },
                })
            )
        );

        return NextResponse.json({ items: createdItems });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
