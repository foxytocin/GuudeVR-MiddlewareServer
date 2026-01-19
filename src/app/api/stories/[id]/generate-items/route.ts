'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';

const MIN_ITEMS = 5;
const MAX_ITEMS = 20;

type GeneratedItem = {
    instructionText: string;
    talkToAssistantExpectedResult: string;
    successText: string;
    helpText: string;
    errorText: string;
};

type GeneratedBranchingItem = GeneratedItem & {
    branchA: GeneratedItem[];
    branchB: GeneratedItem[];
    decisionExpectedResultA: string;
    decisionExpectedResultB: string;
};

type GeneratedStructure = {
    main: Array<GeneratedItem | GeneratedBranchingItem>;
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

function parseGeneratedStructure(raw: string): GeneratedStructure {
    if (!raw) throw new Error('Leere KI-Antwort');
    const cleansed = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = cleansed.match(/\{[\s\S]*\}/);
    const jsonText = match ? match[0] : cleansed;
    // Normalize typographic quotes to standard double quotes to avoid JSON parse errors from „…“
    const normalized = jsonText.replace(/[„“”]/g, '"');
    let parsed: any;
    try {
        parsed = JSON.parse(normalized);
    } catch (err) {
        // Fallback: try original text to surface a clearer error
        parsed = JSON.parse(jsonText);
    }
    if (!parsed || !Array.isArray(parsed.main)) {
        throw new Error('Erwarte Objekt mit Feld "main" (Array)');
    }
    const main = parsed.main.map((entry: any, idx: number) => {
        const base = {
            instructionText: enforceDirectSpeechQuestion(sanitizeString(entry?.instructionText)),
            talkToAssistantExpectedResult: sanitizeString(entry?.talkToAssistantExpectedResult),
            successText: sanitizeString(entry?.successText),
            helpText: sanitizeString(entry?.helpText),
            errorText: sanitizeString(entry?.errorText),
        };
        if (!base.instructionText) throw new Error(`Main-Item ${idx + 1} ohne instructionText`);
        if (!base.talkToAssistantExpectedResult) throw new Error(`Main-Item ${idx + 1} ohne talkToAssistantExpectedResult`);

        const hasBranch = Array.isArray(entry?.branchA) || Array.isArray(entry?.branchB);
        if (!hasBranch) return base as GeneratedItem;

        const branchA = Array.isArray(entry?.branchA) ? entry.branchA : [];
        const branchB = Array.isArray(entry?.branchB) ? entry.branchB : [];
        if (branchA.length < 2 || branchA.length > 3 || branchB.length < 2 || branchB.length > 3) {
            throw new Error('Branch-Pfade müssen 2-3 Items enthalten');
        }
        const parsedBranch = (items: any[], label: string) =>
            items.map((it, bIdx) => {
                const instr = enforceDirectSpeechQuestion(sanitizeString(it?.instructionText));
                const expect = sanitizeString(it?.talkToAssistantExpectedResult);
                if (!instr) throw new Error(`Branch ${label} Item ${bIdx + 1} ohne instructionText`);
                if (!expect) throw new Error(`Branch ${label} Item ${bIdx + 1} ohne talkToAssistantExpectedResult`);
                return {
                    instructionText: instr,
                    talkToAssistantExpectedResult: expect,
                    successText: sanitizeString(it?.successText),
                    helpText: sanitizeString(it?.helpText),
                    errorText: sanitizeString(it?.errorText),
                };
            });

        const decisionExpectedResultA = sanitizeString(entry?.decisionExpectedResultA);
        const decisionExpectedResultB = sanitizeString(entry?.decisionExpectedResultB);
        if (!decisionExpectedResultA || !decisionExpectedResultB) {
            throw new Error('Branching-Item benötigt decisionExpectedResultA/B');
        }

        return {
            ...base,
            branchA: parsedBranch(branchA, 'A'),
            branchB: parsedBranch(branchB, 'B'),
            decisionExpectedResultA,
            decisionExpectedResultB,
        } as GeneratedBranchingItem;
    });

    return { main };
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
            'Erzeuge eine Story mit genau EINER Verzweigung (Pfad A/B) und einem klaren Abschluss.',
            'JSON-Format (ohne Markdown, ohne Kommentare):',
            '{',
            '  "main": [',
            '    { "instructionText": "...", "talkToAssistantExpectedResult": "...", "successText": "...", "helpText": "...", "errorText": "..." },',
            '    {',
            '      "instructionText": "...",',
            '      "talkToAssistantExpectedResult": "...",',
            '      "successText": "...", "helpText": "...", "errorText": "...",',
            '      "decisionExpectedResultA": "...",',
            '      "decisionExpectedResultB": "...",',
            '      "branchA": [ { ...Item... }, { ...Item... }, { ...Item... optional } ],',
            '      "branchB": [ { ...Item... }, { ...Item... }, { ...Item... optional } ]',
            '    },',
            '    { "...": "weitere Haupt-Items, kein branch" },',
            '    { "...": "letztes Haupt-Item, klarer Abschluss, KEIN branch" }',
            '  ]',
            '}',
            'Regeln:',
            '- main enthält mindestens 3 Items insgesamt.',
            '- Exakt EIN Main-Item enthält branchA und branchB (je 2-3 Items). Keine Verschachtelung in den Branches.',
            '- Das letzte Main-Item darf KEIN Branch haben und schließt die Story ab (Verabschiedung/Ergebnis).',
            '- instructionText immer in wörtlicher Rede mit Anführungszeichen („…?“), immer eine Frage/Aufforderung zum Antworten.',
            '- Das Branching-Instruction-Item muss eine klare A-oder-B-Wahl abfragen (z. B. „Möchten Sie lieber X oder Y?“), so dass die Antwort sprachlich eindeutig Pfad A oder Pfad B zuordnet.',
            '- decisionExpectedResultA/decisionExpectedResultB sind KEINE exakten Zitate, sondern Beschreibungen/Regelsätze, welche Art von Antwort als Pfad A bzw. Pfad B gilt (Synonyme, typische Formulierungen, Absichten). Formuliere so, dass eine KI per semantischem Abgleich erkennt, ob die Nutzerantwort zu A oder B passt.',
            '- Jeder Schritt greift Inhalte der vorherigen Schritte auf und führt logisch weiter.',
            '- talkToAssistantExpectedResult (auch bei normalen Items) beschreibt die inhaltlichen Kriterien für eine passende Antwort (nicht wortwörtlich), inkl. Varianten/Synonyme.',
            '- successText/helpText/errorText kurz halten.',
            '- Sprache: Deutsch.',
        ].join('\n');

        const userPrompt = [
            `Story-Titel: ${title}`,
            `Untertitel: ${subtitle}`,
            `Beschreibung: ${description}`,
            '',
            `Erzeuge eine Story mit EXAKT ${count} Story-Items insgesamt (Hauptlinie + Pfade zusammengezählt).`,
            '- Baue den Branch nach dem ersten oder zweiten Haupt-Item ein.',
            '- Jeder Pfad (A/B) soll 2-3 Items haben.',
            '- Nach den Pfaden soll noch mindestens 1 Abschluss-Item auf der Hauptlinie kommen (ohne Branch).',
            '- Stelle sicher, dass die Summe aller Items (Main + Branch A + Branch B) genau die angegebene Anzahl erreicht.',
            'Gib nur das JSON-Objekt laut Schema zurück.',
        ].join('\n');

        const aiResponse = await getAnswerFromChatGPT({
            content: systemPrompt,
            prompt: userPrompt,
        });

        const raw = aiResponse?.choices?.[0]?.message?.content ?? '';
        let generated: GeneratedStructure;
        try {
            generated = parseGeneratedStructure(raw);
        } catch (err: any) {
            return NextResponse.json({ error: err?.message || 'KI-Antwort konnte nicht verarbeitet werden', raw }, { status: 502 });
        }

        const mainItems = generated.main;
        if (!mainItems || mainItems.length < 3) {
            return NextResponse.json({ error: 'Zu wenige Main-Items (mindestens 3 erwartet)', raw }, { status: 502 });
        }
        const branchingItems = mainItems.filter((m: any) => 'branchA' in m || 'branchB' in m);
        if (branchingItems.length !== 1) {
            return NextResponse.json({ error: 'Es muss genau ein Branching-Item geben' }, { status: 502 });
        }
        if ('branchA' in mainItems[mainItems.length - 1] || 'branchB' in mainItems[mainItems.length - 1]) {
            return NextResponse.json({ error: 'Letztes Main-Item darf kein Branch sein' }, { status: 502 });
        }

        const totalItems =
            mainItems.length +
            branchingItems.reduce((sum, bi: any) => {
                const aCount = Array.isArray(bi.branchA) ? bi.branchA.length : 0;
                const bCount = Array.isArray(bi.branchB) ? bi.branchB.length : 0;
                return sum + aCount + bCount;
            }, 0);
        if (totalItems !== count) {
            return NextResponse.json({ error: `KI lieferte ${totalItems} Items (erwartet ${count})`, raw }, { status: 502 });
        }

        const prisma = MyPrismaClient();
        const createdMain: any[] = [];
        await prisma.$transaction(async (tx) => {
            for (let i = 0; i < mainItems.length; i++) {
                const entry: any = mainItems[i];
                const isBranching = 'branchA' in entry || 'branchB' in entry;
                const parent = await tx.storyItem.create({
                    data: {
                        storyId: story.id,
                        orderNumber: i + 1,
                        instructionText: entry.instructionText,
                        talkToAssistantExpectedResult: entry.talkToAssistantExpectedResult,
                        successText: entry.successText,
                        helpText: entry.helpText,
                        errorText: entry.errorText,
                        isBranchingPoint: isBranching,
                        decisionExpectedResultA: isBranching ? entry.decisionExpectedResultA : null,
                        decisionExpectedResultB: isBranching ? entry.decisionExpectedResultB : null,
                    },
                });
                createdMain.push(parent);

                if (isBranching) {
                    const branches: Array<{ list: GeneratedItem[]; path: 'A' | 'B' }> = [
                        { list: (entry as GeneratedBranchingItem).branchA, path: 'A' },
                        { list: (entry as GeneratedBranchingItem).branchB, path: 'B' },
                    ];
                    for (const branch of branches) {
                        for (let bIdx = 0; bIdx < branch.list.length; bIdx++) {
                            const bEntry = branch.list[bIdx];
                            await tx.storyItem.create({
                                data: {
                                    storyId: story.id,
                                    orderNumber: bIdx + 1,
                                    instructionText: bEntry.instructionText,
                                    talkToAssistantExpectedResult: bEntry.talkToAssistantExpectedResult,
                                    successText: bEntry.successText,
                                    helpText: bEntry.helpText,
                                    errorText: bEntry.errorText,
                                    branchParentId: parent.id,
                                    branchPath: branch.path,
                                },
                            });
                        }
                    }
                }
            }
        });

        return NextResponse.json({ items: createdMain });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Generierung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
