'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { ensureStoryEditorByItemId } from '@/utils/permissions';

/**
 * POST /api/story-items/[id]/detect-language-level
 * Detects the CEFR language level (A1, A2, B1, B2, C1, C2) of a story item's instruction text.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    const guard = await ensureStoryEditorByItemId(idNum);
    if ('response' in guard) return guard.response;

    try {
        const storyItem = await MyPrismaClient().storyItem.findUnique({
            where: { id: idNum },
        });

        if (!storyItem) {
            return NextResponse.json({ error: 'Story-Item nicht gefunden' }, { status: 404 });
        }

        const instructionText = String(storyItem.instructionText || '').trim();
        if (!instructionText) {
            return NextResponse.json({ error: 'Keine Instruction vorhanden' }, { status: 400 });
        }

        const systemPrompt = [
            'Du bist ein strenger Linguist und Experte für Deutsch als Fremdsprache (DaF). Deine Aufgabe ist es, das CEFR-Sprachniveau (GER) von kurzen Instruktions-Texten zu bestimmen.',
            '',
            'ANALYSE-SCHRITTE (führe diese intern durch):',
            '1. Grammatik: Welche Zeitformen, Modi, Satzstrukturen werden genutzt? (z.B. Konjunktiv II -> oft B1/B2; Passiv -> B1+; Komplexe Nebensätze -> B2)',
            '2. Wortschatz: Sind die Wörter alltäglich (A1/A2) oder abstrakt/fachsprachlich (B2/C1)?',
            '3. Länge & Kontext: Ist der Text nur kurz, aber grammatisch komplex? Bewerte die Struktur, nicht nur die Länge.',
            '',
            'REFERENZ-SKALA:',
            '- A1: Einfache Hauptsätze, konkrete Bedürfnisse, Imperativ, Präsens.',
            '- A2: Einfache Beschreibungen, frequentierte Konnektoren (weil, wenn), Perfekt-Formen.',
            '- B1: Zusammenhängende Sprache, Haupt- und Nebensätze, Konjunktiv II (Höflichkeit), Präteritum, Passiv.',
            '- B2: Komplexe Argumentation, erweiterter Satzbau, abstraktere Themen, feststehende Redewendungen.',
            '- C1/C2: Gehobenes Vokabular, implizite Bedeutungen, hohe Komplexität, akademischer Stil.',
            '',
            'Ausgabeformat (NUR JSON):',
            '{',
            '  "level": "A1" | "A2" | "B1" | "B2" | "C1" | "C2",',
            '  "reason": "Präzise linguistische Begründung (max. 3 Sätze). Nenne explizit gefundene Merkmale (z.B. \'Nutzung von Konjunktiv II\')."',
            '}',
        ].join('\n');

        const userPrompt = `Analysiere diesen Text:\n\n${instructionText}`;

        const aiResponse = await getAnswerFromChatGPT({
            content: systemPrompt,
            prompt: userPrompt,
            temperature: 0.1,
        });

        const content = aiResponse?.choices?.[0]?.message?.content ?? '';
        const validLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        
        let detectedLevel = 'B1';
        let reason = '';

        try {
            const cleansed = content.replace(/```json/gi, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(cleansed);
            
            if (parsed.level && validLevels.includes(parsed.level.toUpperCase())) {
                detectedLevel = parsed.level.toUpperCase();
            }
            if (parsed.reason) {
                reason = parsed.reason;
            }
        } catch (e) {
            // Fallback for non-JSON response or parsing error
            const rawLevel = content.trim().toUpperCase();
            if (validLevels.includes(rawLevel)) {
                detectedLevel = rawLevel;
            }
        }



        // Persist to database
        await MyPrismaClient().storyItem.update({
            where: { id: idNum },
            data: {
                languageLevel: detectedLevel,
                languageLevelReason: reason,
            },
        });

        return NextResponse.json({
            level: detectedLevel,
            reason: reason,
            instructionText: instructionText,
        });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler bei der Sprachniveau-Erkennung';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
