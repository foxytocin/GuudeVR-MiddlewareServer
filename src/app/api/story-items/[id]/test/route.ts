import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import MyPrismaClient from '@/utils/prisma-client';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { resolveRuntimeServiceConfig } from '@/utils/runtime-ai';

type HistoryTurn = { role: 'user' | 'assistant'; content: string };

function extractJson(text: string): any | null {
    if (!text) return null;
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
        return JSON.parse(match[0]);
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const runtimeConfig = await getRuntimeAiConfig();
    const { endpoint, apiKey, credentialProvider } = resolveRuntimeServiceConfig(runtimeConfig, 'chat');
    if (!apiKey) return NextResponse.json({ error: `${credentialProvider.toUpperCase()} API key fehlt` }, { status: 500 });

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const transcript = typeof body?.transcript === 'string' ? body.transcript.trim() : '';
    if (!transcript) return NextResponse.json({ error: 'Keine Nutzerantwort übermittelt.' }, { status: 400 });

    const rawHistory = Array.isArray(body?.history) ? body.history : [];

    const history: HistoryTurn[] = rawHistory
        .map((h: Partial<HistoryTurn> | null | undefined) => ({
            role: h?.role === 'assistant' ? 'assistant' : 'user',
            content: typeof h?.content === 'string' ? h.content : '',
        }))
        .filter((h: HistoryTurn) => h.content.trim() !== '');

    const item = await MyPrismaClient().storyItem.findUnique({
        where: { id: idNum },
        include: { story: { include: { ruleSet: true } } },
    });
    if (!item) return NextResponse.json({ error: 'Story-Item nicht gefunden' }, { status: 404 });

    const ruleSet = item.story.ruleSet;
    const expected =
        item.talkToAssistantExpectedResult ||
        item.decisionExpectedResultA ||
        item.decisionExpectedResultB ||
        'Erfülle die Instruction bestmöglich.';

    const successHint = item.successText ? `\nBeispiel für Erfolg: ${item.successText}` : '';
    const helpHint = item.helpText ? `\nBeispiel für Hilfe: ${item.helpText}` : '';
    const errorHint = item.errorText ? `\nBeispiel für Fehler: ${item.errorText}` : '';

    const ruleSetText = ruleSet
        ? `Allgemeine Regeln:\n${ruleSet.generalRules}\n\nSuccess Rules:\n${ruleSet.successRules}\n\nHelp Rules:\n${ruleSet.helpRules}\n\nError Rules:\n${ruleSet.errorRules}`
        : 'Nutze gesunden Menschenverstand, bewerte streng nach dem Expected Result und liefere bei Bedarf hilfreiches Feedback.';

    const systemPrompt = `Du agierst als Dialog-Prüfer für Sprachübungen. Beziehe dich ausschließlich auf die Vorgaben.

Story: ${item.story.title} – ${item.story.subtitle}
Instruction: ${item.instructionText}
Expected Result: ${expected}
${successHint}${helpHint}${errorHint}

Regel-Set:
${ruleSetText}

Branching (falls vorhanden):
- Wenn das Item eine Entscheidung besitzt, wähle den besten Pfad ("A" oder "B") basierend auf der Nutzerantwort.
- Vergleiche danach ausschließlich mit dem Expected Result des gewählten Pfads.

Antworte ausschließlich als JSON im Format:
{"status":"success|help|error","reply":"knappe, freundliche Antwort an den Nutzer","path":"A|B|null"}
- status "success": Expected Result des gewählten Pfads ist erfüllt. Lobe kurz und beende.
- status "help": Antwort ist teilweise ok oder unklar. Gib einen Hinweis und bitte um erneute Antwort.
- status "error": Antwort verfehlt das Ziel. Erkläre kurz und bitte um erneute Antwort.
- path: "A" oder "B" wenn eine Entscheidung getroffen wurde, sonst null.
Verwende Deutsch, bleib maximal 2 Sätze lang.`;

    const messages = [
        { role: 'system', content: systemPrompt },
        ...history.map((h) => ({ role: h.role, content: h.content })),
        {
            role: 'user',
            content: `Nutzerantwort: ${transcript}`,
        },
    ];

    try {
        const response = await axios.post(
            endpoint,
            {
                model: typeof body?.model === 'string' ? body.model : runtimeConfig.openWebUIModel,
                temperature: 0.2,
                messages,
            },
            {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        const raw = response.data?.choices?.[0]?.message?.content || '';
        const parsed = extractJson(raw);
        const status = parsed?.status === 'success' || parsed?.status === 'error' ? parsed.status : 'help';
        const reply = typeof parsed?.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : raw || 'Bitte versuche es erneut.';
        const path = parsed?.path === 'A' || parsed?.path === 'B' ? parsed.path : null;

        return NextResponse.json({ status, reply, path });
    } catch (e: any) {
        console.error('OpenAI Test-Request fehlgeschlagen', e?.response?.data || e?.message || e);
        return NextResponse.json({ error: `Bewertung fehlgeschlagen (${credentialProvider})` }, { status: 500 });
    }
}
