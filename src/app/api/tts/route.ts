import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { buildOpenAIUrl } from '@/utils/runtime-ai';

export async function POST(request: NextRequest) {
    const { openAIApiKey, openAIEndpoint } = await getRuntimeAiConfig();
    const apiKey = openAIApiKey;
    if (!apiKey) {
        return NextResponse.json({ error: 'OPENAI_API_KEY fehlt' }, { status: 500 });
    }

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) return NextResponse.json({ error: 'text fehlt' }, { status: 400 });

    const voice = typeof body?.voice === 'string' && body.voice.trim() ? body.voice.trim() : 'alloy';
    const model = typeof body?.model === 'string' && body.model.trim() ? body.model.trim() : 'gpt-4o-mini-tts';
    const format = 'mp3';

    try {
        const response = await axios.post(
            buildOpenAIUrl(openAIEndpoint, '/audio/speech'),
            { model, voice, input: text, format },
            {
                responseType: 'arraybuffer',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        const audioBase64 = Buffer.from(response.data, 'binary').toString('base64');
        return NextResponse.json({ audioBase64, mime: 'audio/mpeg' });
    } catch (e: any) {
        console.error('TTS fehlgeschlagen', e?.response?.data || e?.message || e);
        return NextResponse.json({ error: 'TTS fehlgeschlagen' }, { status: 500 });
    }
}
