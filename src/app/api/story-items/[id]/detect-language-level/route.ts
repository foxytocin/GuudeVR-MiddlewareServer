'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';

/**
 * POST /api/story-items/[id]/detect-language-level
 * Detects the CEFR language level (A1, A2, B1, B2, C1, C2) of a story item's instruction text.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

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
            'Du bist ein Experte für Sprachniveaus im Bereich Deutsch als Fremdsprache (DaF).',
            'Analysiere den folgenden deutschen Text und bestimme sein CEFR-Niveau (Gemeinsamer Europäischer Referenzrahmen).',
            '',
            'Berücksichtige dabei:',
            '- Wortschatz-Komplexität',
            '- Grammatische Strukturen',
            '- Satzkomplexität',
            '- Idiomatische Ausdrücke',
            '',
            'Antworte im JSON-Format:',
            '{',
            '  "level": "A1" | "A2" | "B1" | "B2" | "C1" | "C2",',
            '  "reason": "Kurze Begründung (max. 2 Sätze) warum dieses Niveau gewählt wurde (auf Deutsch)."',
            '}',
        ].join('\n');

        const userPrompt = `Analysiere diesen Text:\n\n${instructionText}`;

        const aiResponse = await getAnswerFromChatGPT({
            content: systemPrompt,
            prompt: userPrompt,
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
