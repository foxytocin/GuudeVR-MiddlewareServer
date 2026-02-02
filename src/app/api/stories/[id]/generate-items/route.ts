'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { ensureStoryEditorByStoryId } from '@/utils/permissions';

const MIN_ITEMS = 5;
const MAX_ITEMS = 20;

/**
 * Calculate the exact distribution of items to ensure we hit the target count.
 * Returns: { mainCount, branchACount, branchBCount }
 * - mainCount: number of main-line items (including the branching point)
 * - branchACount: exact number of items in branch A (2-3)
 * - branchBCount: exact number of items in branch B (2-3)
 */
function calculateBranchDistribution(totalCount: number): { mainCount: number; branchACount: number; branchBCount: number } {
    const MIN_MAIN = 3; // minimum: intro, branching point, conclusion
    const MIN_BRANCH = 2;
    const MAX_BRANCH = 3;

    // Start with minimum main items
    let mainCount = MIN_MAIN;
    let branchTotal = totalCount - mainCount;

    // Ensure we can split branch total into valid ranges (2-3 each)
    // Valid branch totals: 4 (2+2), 5 (2+3 or 3+2), 6 (3+3)
    while (branchTotal < MIN_BRANCH * 2 || branchTotal > MAX_BRANCH * 2) {
        if (branchTotal < MIN_BRANCH * 2) {
            // Not enough items for branches, reduce main
            mainCount--;
            if (mainCount < MIN_MAIN) {
                throw new Error(`Kann ${totalCount} Items nicht sinnvoll verteilen (zu wenig für Branches)`);
            }
        } else {
            // Too many items for branches, increase main
            mainCount++;
        }
        branchTotal = totalCount - mainCount;
    }

    // Split branch items as evenly as possible, respecting 2-3 range
    const branchACount = Math.floor(branchTotal / 2);
    const branchBCount = branchTotal - branchACount;

    // Verify the distribution is valid
    if (branchACount < MIN_BRANCH || branchACount > MAX_BRANCH || branchBCount < MIN_BRANCH || branchBCount > MAX_BRANCH) {
        throw new Error(`Ungültige Branch-Verteilung: A=${branchACount}, B=${branchBCount}`);
    }

    return { mainCount, branchACount, branchBCount };
}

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

function parseGeneratedItems(raw: string): GeneratedItem[] {
    if (!raw) return [];
    const cleansed = raw
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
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

function parseGeneratedStructure(raw: string, expectedBranchACount: number, expectedBranchBCount: number): GeneratedStructure {
    if (!raw) throw new Error('Leere KI-Antwort');
    const cleansed = raw
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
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

        // Validate exact branch sizes
        if (branchA.length !== expectedBranchACount) {
            throw new Error(`Branch A hat ${branchA.length} Items, erwartet ${expectedBranchACount}`);
        }
        if (branchB.length !== expectedBranchBCount) {
            throw new Error(`Branch B hat ${branchB.length} Items, erwartet ${expectedBranchBCount}`);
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

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    const guard = await ensureStoryEditorByStoryId(idNum);
    if ('response' in guard) return guard.response;

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const requestedCount = Number(body?.count);
    const rawLevel = String(body?.level || 'A2').toUpperCase();
    const validLevels = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    // A0 catches very simple drills if ever used; default to A2 if unknown
    const targetLevel = validLevels.includes(rawLevel) ? rawLevel : 'A2';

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

        // Calculate exact distribution to ensure we hit the target count
        let distribution: { mainCount: number; branchACount: number; branchBCount: number };
        try {
            distribution = calculateBranchDistribution(count);
        } catch (err: any) {
            return NextResponse.json({ error: err?.message || 'Ungültige Item-Anzahl' }, { status: 400 });
        }

        const { mainCount, branchACount, branchBCount } = distribution;

        const systemPrompt = [
            'Du bist Drehbuchautor:in für dialogbasierte Lernstories in Deutsch als Fremdsprache (DaF).',
            `Dein Ziel-Niveau für diese Story ist: ${targetLevel}.`,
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
            '      "branchA": [ { ...Item... }, { ...Item... } ],',
            '      "branchB": [ { ...Item... }, { ...Item... } ]',
            '    },',
            '    { "...": "weitere Haupt-Items, kein branch" },',
            '    { "...": "letztes Haupt-Item, klarer Abschluss, KEIN branch" }',
            '  ]',
            '}',
            'Regeln:',
            `- instructionText: Erzeuge offene Fragen/Aufforderungen oder konkrete Entscheidungsfragen (keine Ja/Nein-Fragen) im Story-Kontext. Passe Wortwahl und Satzbau exakt an das Niveau ${targetLevel} an (A1 sehr einfach, A2/B1 einfach, B2 gehoben, C1/C2 komplex).`,
            `- talkToAssistantExpectedResult: KEIN exaktes Zitat, sondern ein Regel-/Kriterien-Set (2–4 Spiegelstriche) mit Synonymen/Varianten, Absichten und tolerierten Fehlern, damit eine KI prüfen kann, ob die Nutzerantwort die Frage aus instructionText angemessen beantwortet. Niveau berücksichtigen (${targetLevel}).`,
            '- decisionExpectedResultA/decisionExpectedResultB: ebenfalls keine Zitate, sondern Regel-/Kriterien-Sets, die definieren, welche Antworten semantisch Pfad A bzw. B entsprechen; Beispiele und Synonyme nennen.',
            '- main enthält die angegebene Anzahl von Items.',
            '- Exakt EIN Main-Item enthält branchA und branchB mit der jeweils angegebenen Anzahl von Items. Keine Verschachtelung in den Branches.',
            '- Das letzte Main-Item darf KEIN Branch haben und schließt die Story ab (Verabschiedung/Ergebnis).',
            '- instructionText immer in wörtlicher Rede mit Anführungszeichen („…?"), immer eine Frage/Aufforderung zum Antworten.',
            '- Das Branching-Instruction-Item muss eine klare A-oder-B-Wahl abfragen (z. B. „Möchten Sie lieber X oder Y?"), so dass die Antwort sprachlich eindeutig Pfad A oder Pfad B zuordnet.',
            '- decisionExpectedResultA/decisionExpectedResultB sind KEINE exakten Zitate, sondern Beschreibungen/Regelsätze, welche Art von Antwort als Pfad A bzw. Pfad B gilt (Synonyme, typische Formulierungen, Absichten). Formuliere so, dass eine KI per semantischem Abgleich erkennt, ob die Nutzerantwort zu A oder B passt.',
            '- Jeder Schritt greift Inhalte der vorherigen Schritte auf und führt logisch weiter.',
            '- successText/helpText/errorText kurz halten und dem Niveau anpassen.',
            '- Sprache: Deutsch.',
        ].join('\n');

        const userPrompt = [
            `Story-Titel: ${title}`,
            `Untertitel: ${subtitle}`,
            `Beschreibung: ${description}`,
            '',
            `Erzeuge eine Story mit folgender EXAKTER Struktur:`,
            `- Main-Linie: EXAKT ${mainCount} Items (davon 1 Item ist der Branching-Point)`,
            `- Branch A: EXAKT ${branchACount} Items`,
            `- Branch B: EXAKT ${branchBCount} Items`,
            `- Gesamt: ${count} Items (${mainCount} + ${branchACount} + ${branchBCount} = ${count})`,
            '',
            '- Baue den Branching-Point nach dem ersten oder zweiten Haupt-Item ein.',
            '- Nach den Pfaden soll noch mindestens 1 Abschluss-Item auf der Hauptlinie kommen (ohne Branch).',
            '- Stelle sicher, dass die Anzahl der Items in jedem Array (main, branchA, branchB) EXAKT der Vorgabe entspricht.',
            'Gib nur das JSON-Objekt laut Schema zurück.',
        ].join('\n');

        const aiResponse = await getAnswerFromChatGPT({
            content: systemPrompt,
            prompt: userPrompt,
        });

        const raw = aiResponse?.choices?.[0]?.message?.content ?? '';
        let generated: GeneratedStructure;
        try {
            generated = parseGeneratedStructure(raw, branchACount, branchBCount);
        } catch (err: any) {
            return NextResponse.json({ error: err?.message || 'KI-Antwort konnte nicht verarbeitet werden', raw }, { status: 502 });
        }

        const mainItems = generated.main;

        // Validate main item count
        if (mainItems.length !== mainCount) {
            return NextResponse.json({ error: `Main-Linie hat ${mainItems.length} Items, erwartet ${mainCount}`, raw }, { status: 502 });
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
