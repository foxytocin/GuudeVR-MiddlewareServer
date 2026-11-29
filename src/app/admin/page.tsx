import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { getAllStoriesWithImageFlag } from '@/actions/prisma-lesson-handler';
import AdminStoryList from '@/components/admin-story-list';
import { getAllApiCredentials, createApiCredential, deleteApiCredential, getRuntimeAiConfig, updateAppConfig } from '@/actions/app-config';
import ConfigTestAction from '@/components/config-test-action';
import AdminSpeechTestPanel from '@/components/admin-speech-test-panel';
import requestOnlyImage from '@/actions/request-only-image';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { MiddlewareServerRequest } from '@/types';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { requireAdmin } from '@/utils/permissions';
import { redirect } from 'next/navigation';

type ConfigTestResult = {
    state: string;
    message: string;
};

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> => {
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
    });

    try {
        return await Promise.race([promise, timeoutPromise]);
    } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
    }
};

const maskSecret = (value?: string | null) => {
    if (!value) return '';
    if (value.length <= 6) return '*'.repeat(value.length);
    return `${value.slice(0, 3)}***${value.slice(-3)}`;
};

const getSettingsFeedback = (status?: string, target?: string) => {
    if (!status || !target) return null;

    if (status === 'saved') {
        const messages: Record<string, string> = {
            'stable-diffusion': 'Stable-Diffusion-Einstellungen wurden gespeichert.',
            'openai': 'Endpoint-Einstellungen wurden gespeichert.',
            'credential-created': 'Credential wurde erstellt.',
            'credential-deleted': 'Credential wurde gelöscht.',
        };
        return {
            target,
            className: 'mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800',
            message: messages[target] ?? 'Einstellungen wurden gespeichert.',
        };
    }

    if (status === 'error') {
        const messages: Record<string, string> = {
            'stable-diffusion': 'Stable-Diffusion-Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
            'openai': 'Endpoint-Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
            'credential-created': 'Credential konnte nicht erstellt werden. Details stehen im Server-Log.',
            'credential-deleted': 'Credential konnte nicht gelöscht werden. Details stehen im Server-Log.',
        };
        return {
            target,
            className: 'mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
            message: messages[target] ?? 'Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
        };
    }

    return null;
};

const UserPage = async ({ searchParams }: { searchParams: Promise<{ settingsStatus?: string; settingsTarget?: string; settingsMessage?: string }> }) => {
    const resolvedSearchParams = await searchParams;
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const stories = (await getAllStoriesWithImageFlag()) ?? [];
    const runtimeConfig = await getRuntimeAiConfig();
    const credentials = await getAllApiCredentials();

    const maskedStableDiffusionBasicAuth = maskSecret(runtimeConfig?.stableDiffusionBasicAuth);
    const settingsFeedback = getSettingsFeedback(resolvedSearchParams?.settingsStatus, resolvedSearchParams?.settingsTarget);
    const settingsMessage = resolvedSearchParams?.settingsMessage ? decodeURIComponent(resolvedSearchParams.settingsMessage) : undefined;

    const chatCredentialId = (credentials.find((c) => c.name === runtimeConfig?.openAIChatCredentialName)?.id ?? 0).toString();
    const ttsCredentialId = (credentials.find((c) => c.name === runtimeConfig?.openAITtsCredentialName)?.id ?? 0).toString();
    const transcriptionCredentialId = (credentials.find((c) => c.name === runtimeConfig?.openAITranscriptionCredentialName)?.id ?? 0).toString();

    const handleStableDiffusionSettingsSubmit = async (values: FormData) => {
        'use server';

        const stableDiffusionServer = values.get('stableDiffusionServer')?.toString() ?? '';
        const stableDiffusionBasicAuthInput = values.get('stableDiffusionBasicAuth')?.toString() ?? '';
        const stableDiffusionBasicAuth = stableDiffusionBasicAuthInput === maskedStableDiffusionBasicAuth ? undefined : stableDiffusionBasicAuthInput;

        const result = await updateAppConfig({
            stableDiffusionServer,
            stableDiffusionBasicAuth,
        });

        revalidatePath('/admin');
        redirect(`/admin?settingsTarget=stable-diffusion&settingsStatus=${result.ok ? 'saved' : 'error'}`);
    };

    const handleOpenAISettingsSubmit = async (values: FormData) => {
        'use server';

        const openAIChatEndpoint = values.get('openAIChatEndpoint')?.toString() ?? '';
        const openAIChatCredentialId = parseInt(values.get('openAIChatCredentialId')?.toString() ?? '0', 10);
        const openAITtsEndpoint = values.get('openAITtsEndpoint')?.toString() ?? '';
        const openAITtsCredentialId = parseInt(values.get('openAITtsCredentialId')?.toString() ?? '0', 10);
        const openAITranscriptionEndpoint = values.get('openAITranscriptionEndpoint')?.toString() ?? '';
        const openAITranscriptionCredentialId = parseInt(values.get('openAITranscriptionCredentialId')?.toString() ?? '0', 10);
        const openWebUIModel = values.get('openWebUIModel')?.toString() ?? '';

        const result = await updateAppConfig({
            openAIChatEndpoint,
            openAIChatCredentialId: openAIChatCredentialId > 0 ? openAIChatCredentialId : null,
            openAITtsEndpoint,
            openAITtsCredentialId: openAITtsCredentialId > 0 ? openAITtsCredentialId : null,
            openAITranscriptionEndpoint,
            openAITranscriptionCredentialId: openAITranscriptionCredentialId > 0 ? openAITranscriptionCredentialId : null,
            openWebUIModel,
        });

        revalidatePath('/admin');
        redirect(`/admin?settingsTarget=openai&settingsStatus=${result.ok ? 'saved' : 'error'}`);
    };

    const handleCreateCredential = async (values: FormData) => {
        'use server';

        const name = values.get('credentialName')?.toString() ?? '';
        const apiKey = values.get('credentialApiKey')?.toString() ?? '';
        const result = await createApiCredential(name, apiKey);

        revalidatePath('/admin');
        const message = result.error ? encodeURIComponent(result.error) : '';
        redirect(`/admin?settingsTarget=credential-created&settingsStatus=${result.ok ? 'saved' : 'error'}${message ? `&settingsMessage=${message}` : ''}#credentials`);
    };

    const handleDeleteCredential = async (values: FormData) => {
        'use server';

        const id = parseInt(values.get('credentialId')?.toString() ?? '0', 10);
        const result = await deleteApiCredential(id);

        revalidatePath('/admin');
        redirect(`/admin?settingsTarget=credential-deleted&settingsStatus=${result.ok ? 'saved' : 'error'}#credentials`);
    };

    const handleStableDiffusionTest = async (_previousState: ConfigTestResult): Promise<ConfigTestResult> => {
        'use server';
        await requireAdmin();

        const start = Date.now();
        let state = 'error';
        let message = 'Stable Diffusion Test fehlgeschlagen.';

        try {
            const data: MiddlewareServerRequest = {
                language: 'German',
                creator: 'Admin-Test',
                canvasId: 'admin-test',
                playerNetId: 'admin-test',
                spokenText: 'simple red circle on white background',
                prompt: 'simple red circle on white background',
                negativePrompt: '',
                stylePrompt: '{prompt}',
                negativeStylePrompt: '',
                finalPrompt: '',
                finalNegativePrompt: '',
                fuelsId: 'admin-test',
                steps: 5,
                batchSize: 1,
            };

            const imageResponse = await withTimeout(requestOnlyImage(data), 30000, 'Stable Diffusion Test Timeout nach 30 Sekunden.');

            if (!imageResponse?.imageBase64) {
                message = 'Stable Diffusion Test fehlgeschlagen: Keine Bilddaten erhalten.';
            } else {
                state = 'ok';
                message = `Stable Diffusion Test erfolgreich (${Date.now() - start} ms). Bild wurde erzeugt.`;
            }
        } catch (error: any) {
            message = `Stable Diffusion Test fehlgeschlagen: ${error?.message || 'Unbekannter Fehler'}`;
        }

        return { state, message };
    };

    const handleOpenAITest = async (_previousState: ConfigTestResult): Promise<ConfigTestResult> => {
        'use server';
        await requireAdmin();

        const start = Date.now();
        let state = 'error';
        let message = 'LLM Test fehlgeschlagen.';

        try {
            const response: any = await withTimeout(
                getAnswerFromChatGPT({
                    content: 'You are a concise assistant.',
                    prompt: 'Antworte bitte nur mit: OK',
                }),
                30000,
                'LLM Test Timeout nach 30 Sekunden.',
            );

            const answer = response?.choices?.[0]?.message?.content?.toString()?.trim() || '';
            if (!answer) {
                message = 'LLM Test fehlgeschlagen: Keine Antwort im Standard-Format erhalten.';
            } else {
                state = 'ok';
                message = `LLM Test erfolgreich (${Date.now() - start} ms). Antwort: ${answer.slice(0, 120)}`;
            }
        } catch (error: any) {
            message = `LLM Test fehlgeschlagen: ${error?.message || 'Unbekannter Fehler'}`;
        }

        return { state, message };
    };

    const isCredentialTarget = settingsFeedback?.target === 'credential-created' || settingsFeedback?.target === 'credential-deleted';

    return (
        <>
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Admin Page</h1>
                    <p>Welcome to Admin Page</p>
                    <div className="mt-6">
                        <Link href="/admin/user" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mr-1 hover:no-underline">
                            Manage Users
                        </Link>
                        <Link href="/admin/rule-sets" className="bg-purple-500 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded ml-1 hover:no-underline">
                            Manage Rule Sets
                        </Link>
                        <Link href="/admin/stories/manage" className="bg-emerald-500 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded ml-1 hover:no-underline">
                            Manage Stories
                        </Link>
                    </div>
                </div>
            </div>

            {/* API Credentials */}
            <div className="w-full flex justify-center" id="credentials">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">API Credentials</h1>
                    {isCredentialTarget && settingsFeedback && (
                        <div className={settingsFeedback.className}>{settingsMessage || settingsFeedback.message}</div>
                    )}

                    {credentials.length > 0 && (
                        <div className="mb-6">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="border-b border-gray-200 text-left text-gray-600">
                                        <th className="pb-2 pr-4 font-medium">Name</th>
                                        <th className="pb-2 pr-4 font-medium">API Key</th>
                                        <th className="pb-2 font-medium"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {credentials.map((cred) => (
                                        <tr key={cred.id} className="border-b border-gray-100">
                                            <td className="py-2 pr-4 font-mono">{cred.name}</td>
                                            <td className="py-2 pr-4 font-mono text-gray-500">{maskSecret(cred.apiKey)}</td>
                                            <td className="py-2">
                                                <form action={handleDeleteCredential}>
                                                    <input type="hidden" name="credentialId" value={cred.id} />
                                                    <button
                                                        type="submit"
                                                        className="cursor-pointer rounded bg-red-100 px-3 py-1 text-red-700 hover:bg-red-200 text-xs"
                                                    >
                                                        Löschen
                                                    </button>
                                                </form>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {credentials.length === 0 && (
                        <p className="mb-4 text-sm text-gray-500">Noch keine Credentials angelegt. Ohne Credentials werden Umgebungsvariablen als Fallback verwendet.</p>
                    )}

                    <form action={handleCreateCredential} className="flex gap-3 items-end">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <input name="credentialName" type="text" placeholder="z.B. OpenAI, LocalLLM, …" className="w-full rounded border border-gray-300 p-2" required />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                            <input name="credentialApiKey" type="password" placeholder="sk-…" className="w-full rounded border border-gray-300 p-2" required />
                        </div>
                        <button type="submit" className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 whitespace-nowrap">
                            Credential anlegen
                        </button>
                    </form>
                </div>
            </div>

            {/* Stable Diffusion */}
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Bildgenerierung (Stable Diffusion)</h1>
                    {settingsFeedback?.target === 'stable-diffusion' && <div className={settingsFeedback.className}>{settingsFeedback.message}</div>}
                    <form action={handleStableDiffusionSettingsSubmit}>
                        <div className="mb-4">
                            <label htmlFor="stableDiffusionServer" className="block text-sm font-medium text-gray-700">
                                STABLE_DIFFUSION_SERVER
                            </label>
                            <input name="stableDiffusionServer" defaultValue={runtimeConfig?.stableDiffusionServer || ''} placeholder="https://... oder .../sdapi/v1/txt2img" className="mt-1 w-full rounded border border-gray-300 p-2" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="stableDiffusionBasicAuth" className="block text-sm font-medium text-gray-700">
                                STABLE_DIFFUSION_BASIC_AUTH
                            </label>
                            <input name="stableDiffusionBasicAuth" type="text" defaultValue={maskedStableDiffusionBasicAuth} placeholder="username:password" className="mt-1 w-full rounded border border-gray-300 p-2" />
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">
                                Save Stable Diffusion Settings
                            </button>
                            <ConfigTestAction action={handleStableDiffusionTest} label="Test Stable Diffusion Verbindung" pendingLabel="Teste Stable Diffusion..." />
                        </div>
                    </form>
                </div>
            </div>

            {/* LLM / TTS / Speech Endpoints */}
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">LLM, TTS und Speech Endpunkte</h1>
                    {settingsFeedback?.target === 'openai' && <div className={settingsFeedback.className}>{settingsFeedback.message}</div>}
                    <form action={handleOpenAISettingsSubmit}>
                        <div className="mb-4">
                            <label htmlFor="openAIChatEndpoint" className="block text-sm font-medium text-gray-700">
                                CHAT_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input name="openAIChatEndpoint" type="text" defaultValue={runtimeConfig?.openAIChatEndpoint || ''} placeholder="https://.../chat/completions" className="w-full rounded border border-gray-300 p-2" />
                                <select name="openAIChatCredentialId" defaultValue={chatCredentialId} className="w-56 rounded border border-gray-300 bg-white p-2">
                                    <option value="0">— Umgebungsvariable —</option>
                                    {credentials.map((cred) => (
                                        <option key={cred.id} value={cred.id.toString()}>{cred.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openAITtsEndpoint" className="block text-sm font-medium text-gray-700">
                                TTS_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input name="openAITtsEndpoint" type="text" defaultValue={runtimeConfig?.openAITtsEndpoint || ''} placeholder="https://.../audio/speech" className="w-full rounded border border-gray-300 p-2" />
                                <select name="openAITtsCredentialId" defaultValue={ttsCredentialId} className="w-56 rounded border border-gray-300 bg-white p-2">
                                    <option value="0">— Umgebungsvariable —</option>
                                    {credentials.map((cred) => (
                                        <option key={cred.id} value={cred.id.toString()}>{cred.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openAITranscriptionEndpoint" className="block text-sm font-medium text-gray-700">
                                TRANSCRIPTION_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input name="openAITranscriptionEndpoint" type="text" defaultValue={runtimeConfig?.openAITranscriptionEndpoint || ''} placeholder="https://.../audio/transcriptions" className="w-full rounded border border-gray-300 p-2" />
                                <select name="openAITranscriptionCredentialId" defaultValue={transcriptionCredentialId} className="w-56 rounded border border-gray-300 bg-white p-2">
                                    <option value="0">— Umgebungsvariable —</option>
                                    {credentials.map((cred) => (
                                        <option key={cred.id} value={cred.id.toString()}>{cred.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openWebUIModel" className="block text-sm font-medium text-gray-700">
                                OPENWEBUI_MODEL
                            </label>
                            <input name="openWebUIModel" type="text" defaultValue={runtimeConfig?.openWebUIModel || ''} placeholder="gpt-5.4" className="mt-1 w-full rounded border border-gray-300 p-2" />
                        </div>
                        <div className="mb-4 rounded bg-gray-50 p-3 text-sm text-gray-700">
                            Jeder Endpoint nutzt die vollständige URL aus dem Feld. Das Dropdown bestimmt, welches Credential (API Key) für diesen Endpoint verwendet wird. Ohne Auswahl wird die Umgebungsvariable als Fallback genutzt.
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">
                                Save Endpoint Settings
                            </button>
                            <ConfigTestAction action={handleOpenAITest} label="Test Chat Endpoint" pendingLabel="Teste Chat Endpoint..." />
                        </div>
                    </form>
                    <AdminSpeechTestPanel />
                </div>
            </div>

            <div className="w-full flex justify-center">
                <AdminStoryList stories={stories} />
            </div>
        </>
    );
};

export default UserPage;
