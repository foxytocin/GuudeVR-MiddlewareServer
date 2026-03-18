import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { getAllAccessEntries } from '@/actions/prisma-accesstoken-handler';
import { EditAccessTokenFromDbButton } from '@/components/buttons.component';
import { getAllStoriesWithImageFlag } from '@/actions/prisma-lesson-handler';
import AdminStoryList from '@/components/admin-story-list';
import { getRuntimeAiConfig, updateAppConfig } from '@/actions/app-config';
import ConfigTestAction from '@/components/config-test-action';
import AdminSpeechTestPanel from '@/components/admin-speech-test-panel';
import requestOnlyImage from '@/actions/request-only-image';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { MiddlewareServerRequest } from '@/types';
import { isLoggedInAsAdmin } from '@/utils/helper';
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

const credentialProviderOptions = [
    { value: 'openai', label: 'OpenAI' },
    { value: 'openwebui', label: 'Open WebUI' },
];

const getSettingsFeedback = (status?: string, target?: string) => {
    if (!status || !target) return null;

    if (status === 'saved') {
        return {
            target,
            className: 'mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800',
            message: target === 'stable-diffusion' ? 'Stable-Diffusion-Einstellungen wurden gespeichert.' : 'Endpoint-Einstellungen wurden gespeichert.',
        };
    }

    if (status === 'error') {
        return {
            target,
            className: 'mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
            message:
                target === 'stable-diffusion'
                    ? 'Stable-Diffusion-Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.'
                    : 'Endpoint-Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
        };
    }

    return null;
};

const UserPage = async ({
    searchParams,
}: {
    searchParams: Promise<{ settingsStatus?: string; settingsTarget?: string }>;
}) => {
    const resolvedSearchParams = await searchParams;
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const tokens = await getAllAccessEntries();
    const stories = (await getAllStoriesWithImageFlag()) ?? [];
    const runtimeConfig = await getRuntimeAiConfig();

    const maskedStableDiffusionBasicAuth = maskSecret(runtimeConfig?.stableDiffusionBasicAuth);
    const maskedOpenAIApiKey = maskSecret(runtimeConfig?.openAIApiKey);
    const maskedOpenWebUIApiKey = maskSecret(runtimeConfig?.openWebUIApiKey);
    const settingsFeedback = getSettingsFeedback(resolvedSearchParams?.settingsStatus, resolvedSearchParams?.settingsTarget);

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
        const openAIChatCredentialProvider = values.get('openAIChatCredentialProvider')?.toString() ?? 'openai';
        const openAITtsEndpoint = values.get('openAITtsEndpoint')?.toString() ?? '';
        const openAITtsCredentialProvider = values.get('openAITtsCredentialProvider')?.toString() ?? 'openai';
        const openAITranscriptionEndpoint = values.get('openAITranscriptionEndpoint')?.toString() ?? '';
        const openAITranscriptionCredentialProvider = values.get('openAITranscriptionCredentialProvider')?.toString() ?? 'openai';
        const openWebUIModel = values.get('openWebUIModel')?.toString() ?? '';
        const openAIApiKeyInput = values.get('openAIApiKey')?.toString() ?? '';
        const openAIApiKey = openAIApiKeyInput === maskedOpenAIApiKey ? undefined : openAIApiKeyInput;
        const openWebUIApiKeyInput = values.get('openWebUIApiKey')?.toString() ?? '';
        const openWebUIApiKey = openWebUIApiKeyInput === maskedOpenWebUIApiKey ? undefined : openWebUIApiKeyInput;

        const result = await updateAppConfig({
            openAIChatEndpoint,
            openAIChatCredentialProvider,
            openAITtsEndpoint,
            openAITtsCredentialProvider,
            openAITranscriptionEndpoint,
            openAITranscriptionCredentialProvider,
            openWebUIModel,
            openAIApiKey,
            openWebUIApiKey,
        });

        revalidatePath('/admin');
        redirect(`/admin?settingsTarget=openai&settingsStatus=${result.ok ? 'saved' : 'error'}`);
    };

    const handleStableDiffusionTest = async (_previousState: ConfigTestResult): Promise<ConfigTestResult> => {
        'use server';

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

    return (
        <>
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Admin Page</h1>
                    <p>Welcome to Admin Page</p>
                    <div className="mt-6">
                        <Link href="/admin/user/create" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mr-1 hover:no-underline">
                            Create User
                        </Link>
                        <Link href="/admin/access/create" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded hover:no-underline">
                            Create Access Token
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
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Bildgenerierung (Stable Diffusion)</h1>
                    {settingsFeedback?.target === 'stable-diffusion' && <div className={settingsFeedback.className}>{settingsFeedback.message}</div>}
                    <form action={handleStableDiffusionSettingsSubmit}>
                        <div className="mb-4">
                            <label htmlFor="stableDiffusionServer" className="block text-sm font-medium text-gray-700">
                                STABLE_DIFFUSION_SERVER
                            </label>
                            <input
                                name="stableDiffusionServer"
                                defaultValue={runtimeConfig?.stableDiffusionServer || ''}
                                placeholder="https://... oder .../sdapi/v1/txt2img"
                                className="mt-1 w-full rounded border border-gray-300 p-2"
                            />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="stableDiffusionBasicAuth" className="block text-sm font-medium text-gray-700">
                                STABLE_DIFFUSION_BASIC_AUTH
                            </label>
                            <input
                                name="stableDiffusionBasicAuth"
                                type="text"
                                defaultValue={maskedStableDiffusionBasicAuth}
                                placeholder="username:password"
                                className="mt-1 w-full rounded border border-gray-300 p-2"
                            />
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
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">LLM, TTS und Speech Endpunkte</h1>
                    {settingsFeedback?.target === 'openai' && <div className={settingsFeedback.className}>{settingsFeedback.message}</div>}
                    <form action={handleOpenAISettingsSubmit}>
                        <div className="mb-4">
                            <label htmlFor="openAIApiKey" className="block text-sm font-medium text-gray-700">
                                OPENAI_API_KEY
                            </label>
                            <input
                                name="openAIApiKey"
                                type="text"
                                defaultValue={maskedOpenAIApiKey}
                                placeholder="sk-..."
                                className="mt-1 w-full rounded border border-gray-300 p-2"
                            />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openWebUIApiKey" className="block text-sm font-medium text-gray-700">
                                OPENWEBUI_API_KEY
                            </label>
                            <input
                                name="openWebUIApiKey"
                                type="text"
                                defaultValue={maskedOpenWebUIApiKey}
                                placeholder="api key oder bearer token"
                                className="mt-1 w-full rounded border border-gray-300 p-2"
                            />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openAIChatEndpoint" className="block text-sm font-medium text-gray-700">
                                CHAT_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input
                                    name="openAIChatEndpoint"
                                    type="text"
                                    defaultValue={runtimeConfig?.openAIChatEndpoint || ''}
                                    placeholder="https://.../chat/completions"
                                    className="w-full rounded border border-gray-300 p-2"
                                />
                                <select
                                    name="openAIChatCredentialProvider"
                                    defaultValue={runtimeConfig?.openAIChatCredentialProvider || 'openai'}
                                    className="w-48 rounded border border-gray-300 bg-white p-2"
                                >
                                    {credentialProviderOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openAITtsEndpoint" className="block text-sm font-medium text-gray-700">
                                TTS_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input
                                    name="openAITtsEndpoint"
                                    type="text"
                                    defaultValue={runtimeConfig?.openAITtsEndpoint || ''}
                                    placeholder="https://.../audio/speech"
                                    className="w-full rounded border border-gray-300 p-2"
                                />
                                <select
                                    name="openAITtsCredentialProvider"
                                    defaultValue={runtimeConfig?.openAITtsCredentialProvider || 'openai'}
                                    className="w-48 rounded border border-gray-300 bg-white p-2"
                                >
                                    {credentialProviderOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openAITranscriptionEndpoint" className="block text-sm font-medium text-gray-700">
                                TRANSCRIPTION_ENDPOINT
                            </label>
                            <div className="mt-1 flex gap-3">
                                <input
                                    name="openAITranscriptionEndpoint"
                                    type="text"
                                    defaultValue={runtimeConfig?.openAITranscriptionEndpoint || ''}
                                    placeholder="https://.../audio/transcriptions"
                                    className="w-full rounded border border-gray-300 p-2"
                                />
                                <select
                                    name="openAITranscriptionCredentialProvider"
                                    defaultValue={runtimeConfig?.openAITranscriptionCredentialProvider || 'openai'}
                                    className="w-48 rounded border border-gray-300 bg-white p-2"
                                >
                                    {credentialProviderOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="openWebUIModel" className="block text-sm font-medium text-gray-700">
                                OPENWEBUI_MODEL
                            </label>
                            <input
                                name="openWebUIModel"
                                type="text"
                                defaultValue={runtimeConfig?.openWebUIModel || ''}
                                placeholder="gpt-5.4"
                                className="mt-1 w-full rounded border border-gray-300 p-2"
                            />
                        </div>
                        <div className="mb-4 rounded bg-gray-50 p-3 text-sm text-gray-700">
                            Jeder Endpoint nutzt die vollständige URL aus dem Feld. Das Dropdown bestimmt nur, ob für diesen Endpoint der OpenAI- oder der Open-WebUI-API-Key gesendet wird.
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
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Access Token List</h1>
                    <div className="overflow-x-auto">
                        <table className="table-auto border-collapse w-full">
                            <thead>
                                <tr className="text-left">
                                    <th className="px-4 py-2 border">Name</th>
                                    <th className="px-4 py-2 border">Start Date</th>
                                    <th className="px-4 py-2 border">End Date</th>
                                    <th className="px-4 py-2 border">Valid Days</th>
                                    <th className="px-4 py-2 border">Token</th>
                                    <th className="px-4 py-2 border">Allowed Sessions</th>
                                    <th className="px-4 py-2 border">Usage Count</th>
                                    <th className="px-4 py-2 border">Default Room</th>
                                    <th className="px-4 py-2 border">Edit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tokens.map((token) => (
                                    <tr key={token.id} className={`${token.startDate > new Date() ? 'bg-orange-300' : token.endDate < new Date() ? 'bg-red-300' : 'bg-green-300'}`}>
                                        <td className="border px-4 py-2">{token.name}</td>
                                        <td className="border px-4 py-2">{token.startDate.toDateString()}</td>
                                        <td className="border px-4 py-2">{token.endDate.toDateString()}</td>
                                        <td className="border px-4 py-2">
                                            {token.monday && token.tuesday && token.wednesday && token.thursday && token.friday && token.saturday && token.sunday ? (
                                                'Always'
                                            ) : (
                                                <>
                                                    {token.monday && 'Monday '}
                                                    {token.tuesday && 'Tuesday '}
                                                    {token.wednesday && 'Wednesday '}
                                                    {token.thursday && 'Thursday '}
                                                    {token.friday && 'Friday '}
                                                    {token.saturday && 'Saturday '}
                                                    {token.sunday && 'Sunday '}
                                                </>
                                            )}
                                        </td>
                                        <td className="border px-4 py-2">{token.token}</td>
                                        <td className="border px-4 py-2">{token.allowedSessions == -1 ? 'Unlimited' : token.allowedSessions}</td>
                                        <td className="border px-4 py-2">{token.usageCount}</td>
                                        <td className="border px-4 py-2">{token.defaultRoom == 'Lobby' ? 'All Rooms' : token.defaultRoom}</td>
                                        <td className="border px-4 py-2">
                                            <EditAccessTokenFromDbButton id={token.id} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
};

export default UserPage;
