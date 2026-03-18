'use client';

import { useEffect, useRef, useState } from 'react';

const DEFAULT_TTS_TEXT = 'Hallo, dies ist ein Test des TTS Endpoints.';

export default function AdminSpeechTestPanel() {
    const [ttsText, setTtsText] = useState(DEFAULT_TTS_TEXT);
    const [ttsLoading, setTtsLoading] = useState(false);
    const [ttsError, setTtsError] = useState('');
    const [ttsSuccess, setTtsSuccess] = useState('');
    const [ttsAudioUrl, setTtsAudioUrl] = useState('');

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const mediaChunksRef = useRef<Blob[]>([]);

    const [sttRecording, setSttRecording] = useState(false);
    const [sttLoading, setSttLoading] = useState(false);
    const [sttError, setSttError] = useState('');
    const [sttResult, setSttResult] = useState('');
    const [sttStatus, setSttStatus] = useState('');

    useEffect(() => {
        return () => {
            if (ttsAudioUrl) {
                URL.revokeObjectURL(ttsAudioUrl);
            }
        };
    }, [ttsAudioUrl]);

    useEffect(() => {
        return () => {
            stopRecordingStream();
        };
    }, []);

    const clearTtsAudioUrl = () => {
        if (ttsAudioUrl) {
            URL.revokeObjectURL(ttsAudioUrl);
            setTtsAudioUrl('');
        }
    };

    const stopRecordingStream = () => {
        mediaRecorderRef.current = null;
        mediaChunksRef.current = [];

        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }
    };

    const getPreferredAudioMimeType = () => {
        if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';

        const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
        return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || '';
    };

    const transcribeAudioBlob = async (audioBlob: Blob) => {
        const extension = audioBlob.type.includes('ogg') ? 'ogg' : audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
        const formData = new FormData();
        formData.append('file', new File([audioBlob], `admin-stt-test.${extension}`, { type: audioBlob.type || 'audio/webm' }));
        formData.append('model', 'gpt-4o-transcribe');
        formData.append('language', 'de');

        const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
        });

        const payload = await response.json().catch((): null => null);
        if (!response.ok) {
            throw new Error(payload?.error || 'STT-Test fehlgeschlagen.');
        }

        const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
        if (!text) {
            throw new Error('Keine Transkription in der Antwort gefunden.');
        }

        return text;
    };

    const handleTtsTest = async () => {
        const trimmedText = ttsText.trim();
        if (!trimmedText) {
            setTtsError('Bitte zuerst einen Text fuer den TTS-Test eingeben.');
            setTtsSuccess('');
            clearTtsAudioUrl();
            return;
        }

        setTtsLoading(true);
        setTtsError('');
        setTtsSuccess('');
        clearTtsAudioUrl();

        try {
            const response = await fetch('/api/tts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: trimmedText,
                }),
            });

            if (!response.ok) {
                const payload = await response.json().catch((): null => null);
                throw new Error(payload?.error || 'TTS-Test fehlgeschlagen.');
            }

            const audioBlob = await response.blob();
            const audioUrl = URL.createObjectURL(audioBlob);
            setTtsAudioUrl(audioUrl);
            setTtsSuccess('TTS-Test erfolgreich. Die Audioausgabe kann direkt abgespielt werden.');
        } catch (error: any) {
            setTtsError(error?.message || 'TTS-Test fehlgeschlagen.');
        } finally {
            setTtsLoading(false);
        }
    };

    const startSttRecording = async () => {
        if (sttRecording || sttLoading) return;
        if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
            setSttError('Browser unterstuetzt keine Audioaufnahme.');
            return;
        }

        setSttError('');
        setSttResult('');
        setSttStatus('');

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mimeType = getPreferredAudioMimeType();
            const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

            mediaStreamRef.current = stream;
            mediaRecorderRef.current = recorder;
            mediaChunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    mediaChunksRef.current.push(event.data);
                }
            };

            recorder.onerror = () => {
                stopRecordingStream();
                setSttRecording(false);
                setSttError('Audioaufnahme fehlgeschlagen.');
                setSttStatus('');
            };

            recorder.onstop = async () => {
                const audioBlob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || mimeType || 'audio/webm' });
                stopRecordingStream();
                setSttRecording(false);

                if (!audioBlob.size) {
                    setSttError('Keine Audioaufnahme erkannt.');
                    setSttStatus('');
                    return;
                }

                setSttLoading(true);
                setSttStatus('Transkribiere Aufnahme...');

                try {
                    const text = await transcribeAudioBlob(audioBlob);
                    setSttResult(text);
                    setSttStatus('STT-Test erfolgreich.');
                } catch (error: any) {
                    setSttError(error?.message || 'STT-Test fehlgeschlagen.');
                    setSttStatus('');
                } finally {
                    setSttLoading(false);
                }
            };

            recorder.start();
            setSttRecording(true);
            setSttStatus('Aufnahme laeuft...');
        } catch (error: any) {
            stopRecordingStream();
            setSttRecording(false);
            setSttError(error?.message || 'Mikrofonzugriff fehlgeschlagen.');
            setSttStatus('');
        }
    };

    const stopSttRecording = () => {
        const recorder = mediaRecorderRef.current;
        if (!recorder || recorder.state === 'inactive') {
            stopRecordingStream();
            setSttRecording(false);
            return;
        }

        setSttStatus('Beende Aufnahme...');
        recorder.stop();
    };

    return (
        <div className="mt-6 grid gap-6 rounded border border-gray-200 bg-gray-50 p-4 lg:grid-cols-2">
            <section className="rounded bg-white p-4 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">TTS-Test</h2>
                <p className="mt-1 text-sm text-gray-600">Sendet den eingegebenen Text an `/api/tts` und gibt die Antwort als Audio aus.</p>
                <label className="mt-4 block text-sm font-medium text-gray-700" htmlFor="admin-tts-text">
                    Text
                </label>
                <textarea
                    id="admin-tts-text"
                    value={ttsText}
                    onChange={(event) => setTtsText(event.target.value)}
                    rows={4}
                    className="mt-1 w-full rounded border border-gray-300 p-2"
                />
                <div className="mt-4 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleTtsTest}
                        disabled={ttsLoading}
                        className="cursor-pointer rounded bg-gray-700 px-4 py-2 text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {ttsLoading ? 'Teste TTS...' : 'TTS Endpoint testen'}
                    </button>
                </div>
                {ttsError && <p className="mt-3 text-sm text-red-700">{ttsError}</p>}
                {ttsSuccess && <p className="mt-3 text-sm text-green-700">{ttsSuccess}</p>}
                {ttsAudioUrl && <audio className="mt-4 w-full" controls src={ttsAudioUrl} />}
            </section>

            <section className="rounded bg-white p-4 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">STT-Test</h2>
                <p className="mt-1 text-sm text-gray-600">Nimmt Audio direkt im Browser auf, sendet es an `/api/transcribe` und zeigt die erkannte Transkription an.</p>
                <div className="mt-4 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={startSttRecording}
                        disabled={sttRecording || sttLoading}
                        className="cursor-pointer rounded bg-gray-700 px-4 py-2 text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {sttRecording ? 'Aufnahme laeuft...' : sttLoading ? 'Transkribiere...' : 'STT Aufnahme starten'}
                    </button>
                    <button
                        type="button"
                        onClick={stopSttRecording}
                        disabled={!sttRecording}
                        className="cursor-pointer rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Aufnahme stoppen
                    </button>
                </div>
                {sttStatus && <p className="mt-3 text-sm text-gray-700">{sttStatus}</p>}
                {sttError && <p className="mt-3 text-sm text-red-700">{sttError}</p>}
                {sttResult && (
                    <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-3">
                        <p className="text-sm font-medium text-gray-700">Transkription</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-900">{sttResult}</p>
                    </div>
                )}
            </section>
        </div>
    );
}
