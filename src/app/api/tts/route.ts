import { NextRequest, NextResponse } from 'next/server';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { resolveRuntimeServiceConfig } from '@/utils/runtime-ai';

export async function POST(request: NextRequest) {
    const runtimeConfig = await getRuntimeAiConfig();
    const { endpoint, apiKey, credentialProvider } = resolveRuntimeServiceConfig(runtimeConfig, 'tts');
    if (!apiKey) {
        return NextResponse.json({ error: `${credentialProvider.toUpperCase()} API key fehlt` }, { status: 500 });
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
    const responseFormat = typeof body?.response_format === 'string' && body.response_format.trim() ? body.response_format.trim() : 'mp3';
    const speed = typeof body?.speed === 'number' && Number.isFinite(body.speed) ? body.speed : 1;

    try {
        const response = await fetch(
            endpoint,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model,
                    voice,
                    input: text,
                    response_format: responseFormat,
                    speed,
                }),
            }
        );

        if (!response.ok || !response.body) {
            const errorText = await response.text().catch(() => '');
            let errorMessage = 'TTS fehlgeschlagen';

            if (errorText) {
                try {
                    const parsed = JSON.parse(errorText);
                    errorMessage = parsed?.error?.message || parsed?.error || parsed?.message || errorMessage;
                } catch {
                    errorMessage = errorText;
                }
            }

            return NextResponse.json({ error: errorMessage }, { status: response.status || 500 });
        }

        const headers = new Headers();
        headers.set('Content-Type', response.headers.get('content-type') || 'audio/mpeg');
        headers.set('Cache-Control', 'no-store');

        return new NextResponse(response.body, {
            status: response.status,
            headers,
        });
    } catch (e: any) {
        console.error('TTS fehlgeschlagen', e?.response?.data || e?.message || e);
        return NextResponse.json({ error: `TTS fehlgeschlagen (${credentialProvider})` }, { status: 500 });
    }
}
