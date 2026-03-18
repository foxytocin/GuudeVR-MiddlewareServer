import { NextRequest, NextResponse } from 'next/server';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { resolveRuntimeServiceConfig } from '@/utils/runtime-ai';

export async function POST(request: NextRequest) {
    const runtimeConfig = await getRuntimeAiConfig();
    const { endpoint, apiKey, credentialProvider } = resolveRuntimeServiceConfig(runtimeConfig, 'transcription');

    if (!apiKey) {
        return NextResponse.json({ error: `${credentialProvider.toUpperCase()} API key fehlt` }, { status: 500 });
    }

    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        return NextResponse.json({ error: 'Ungültiger Multipart-Body' }, { status: 400 });
    }

    const inputFile = formData.get('file');
    if (!(inputFile instanceof File)) {
        return NextResponse.json({ error: 'Audio-Datei fehlt' }, { status: 400 });
    }

    const model = typeof formData.get('model') === 'string' ? String(formData.get('model')).trim() : 'gpt-4o-transcribe';
    const language = typeof formData.get('language') === 'string' ? String(formData.get('language')).trim() : 'de';

    const upstreamFormData = new FormData();
    upstreamFormData.append('file', inputFile, inputFile.name || 'recording.webm');
    upstreamFormData.append('model', model || 'gpt-4o-transcribe');
    if (language) upstreamFormData.append('language', language);

    try {
        const upstreamResponse = await fetch(endpoint, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
            },
            body: upstreamFormData,
        });

        const rawText = await upstreamResponse.text();
        let payload: any = null;
        try {
            payload = rawText ? JSON.parse(rawText) : null;
        } catch {
            payload = null;
        }

        if (!upstreamResponse.ok) {
            const errorMessage = payload?.error?.message || payload?.error || rawText || 'Transkription fehlgeschlagen';
            return NextResponse.json({ error: errorMessage }, { status: upstreamResponse.status || 500 });
        }

        const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
        if (!text) {
            return NextResponse.json({ error: 'Keine Transkription im Antwortformat gefunden' }, { status: 502 });
        }

        return NextResponse.json({ text });
    } catch (e: any) {
        console.error('Transkription fehlgeschlagen', e?.message || e);
        return NextResponse.json({ error: `Transkription fehlgeschlagen (${credentialProvider})` }, { status: 500 });
    }
}
