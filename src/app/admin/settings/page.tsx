import { revalidatePath } from 'next/cache';
import { getAllApiCredentials, createApiCredential, deleteApiCredential, getRuntimeAiConfig, updateAppConfig } from '@/actions/app-config';
import ConfigTestAction from '@/components/config-test-action';
import AdminSpeechTestPanel from '@/components/admin-speech-test-panel';
import requestOnlyImage from '@/actions/request-only-image';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { MiddlewareServerRequest } from '@/types';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { requireAdmin } from '@/utils/permissions';
import PageHeader from '@/components/ui/page-header';
import ConfirmSubmitButton from '@/components/ui/confirm-submit-button';

export const metadata = { title: 'KI-Einstellungen' };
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
            'openai': 'Die Einstellungen der Sprach-KI wurden gespeichert.',
            'credential-created': 'API-Zugang wurde angelegt.',
            'credential-deleted': 'API-Zugang wurde gelöscht.',
        };
        return {
            target,
            className: 'notice notice-success mb-4',
            message: messages[target] ?? 'Einstellungen wurden gespeichert.',
        };
    }

    if (status === 'error') {
        const messages: Record<string, string> = {
            'stable-diffusion': 'Stable-Diffusion-Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
            'openai': 'Die Einstellungen der Sprach-KI konnten nicht gespeichert werden. Details stehen im Server-Log.',
            'credential-created': 'API-Zugang konnte nicht angelegt werden. Details stehen im Server-Log.',
            'credential-deleted': 'API-Zugang konnte nicht gelöscht werden. Details stehen im Server-Log.',
        };
        return {
            target,
            className: 'notice notice-error mb-4',
            message: messages[target] ?? 'Einstellungen konnten nicht gespeichert werden. Details stehen im Server-Log.',
        };
    }

    return null;
};

const SettingsPage = async ({ searchParams }: { searchParams: Promise<{ settingsStatus?: string; settingsTarget?: string; settingsMessage?: string }> }) => {
    const resolvedSearchParams = await searchParams;
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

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

        revalidatePath('/admin/settings');
        redirect(`/admin/settings?settingsTarget=stable-diffusion&settingsStatus=${result.ok ? 'saved' : 'error'}`);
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

        revalidatePath('/admin/settings');
        redirect(`/admin/settings?settingsTarget=openai&settingsStatus=${result.ok ? 'saved' : 'error'}`);
    };

    const handleCreateCredential = async (values: FormData) => {
        'use server';

        const name = values.get('credentialName')?.toString() ?? '';
        const apiKey = values.get('credentialApiKey')?.toString() ?? '';
        const result = await createApiCredential(name, apiKey);

        revalidatePath('/admin/settings');
        const message = result.error ? encodeURIComponent(result.error) : '';
        redirect(`/admin/settings?settingsTarget=credential-created&settingsStatus=${result.ok ? 'saved' : 'error'}${message ? `&settingsMessage=${message}` : ''}#credentials`);
    };

    const handleDeleteCredential = async (values: FormData) => {
        'use server';

        const id = parseInt(values.get('credentialId')?.toString() ?? '0', 10);
        const result = await deleteApiCredential(id);

        revalidatePath('/admin/settings');
        redirect(`/admin/settings?settingsTarget=credential-deleted&settingsStatus=${result.ok ? 'saved' : 'error'}#credentials`);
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

    const credentialOptions = (
        <>
            <option value="0">— Umgebungsvariable —</option>
            {credentials.map((cred) => (
                <option key={cred.id} value={cred.id.toString()}>
                    {cred.name}
                </option>
            ))}
        </>
    );
    const endpoints = [
        { id: 'openAIChat', label: 'Chat (Dialog und Bewertung)', value: runtimeConfig?.openAIChatEndpoint, credential: chatCredentialId, placeholder: 'https://…/chat/completions' },
        { id: 'openAITts', label: 'Sprachausgabe (Text-to-Speech)', value: runtimeConfig?.openAITtsEndpoint, credential: ttsCredentialId, placeholder: 'https://…/audio/speech' },
        { id: 'openAITranscription', label: 'Spracherkennung (Transkription)', value: runtimeConfig?.openAITranscriptionEndpoint, credential: transcriptionCredentialId, placeholder: 'https://…/audio/transcriptions' },
    ];

    return (
        <div className="page space-y-6">
            <PageHeader title="KI-Einstellungen" description="Diese Einstellungen gelten für den Story-Editor und für alle Anfragen der VR-Brille." />

            <section className="card card-body scroll-mt-24" id="credentials" aria-labelledby="credentials-title">
                <h2 id="credentials-title" className="section-title mb-4">
                    API-Zugänge
                </h2>
                {isCredentialTarget && settingsFeedback && (
                    <p className={settingsFeedback.className} role="status">
                        {settingsMessage || settingsFeedback.message}
                    </p>
                )}

                {credentials.length > 0 ? (
                    <table className="data-table mb-6">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>API-Key</th>
                                <th>
                                    <span className="sr-only">Aktionen</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {credentials.map((cred) => (
                                <tr key={cred.id}>
                                    <td data-label="Name" className="font-medium">
                                        {cred.name}
                                    </td>
                                    <td data-label="API-Key" className="font-mono text-slate-500">
                                        {maskSecret(cred.apiKey)}
                                    </td>
                                    <td className="md:text-right">
                                        <form action={handleDeleteCredential}>
                                            <input type="hidden" name="credentialId" value={cred.id} />
                                            <ConfirmSubmitButton label="Löschen" title="API-Zugang löschen" message={`Soll „${cred.name}“ wirklich gelöscht werden? Endpunkte, die ihn nutzen, funktionieren dann eventuell nicht mehr.`} />
                                        </form>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="mb-4 text-sm text-slate-600">Noch keine API-Zugänge angelegt. Ohne sie werden die Umgebungsvariablen verwendet.</p>
                )}

                <form action={handleCreateCredential} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="label">
                        Name
                        <input name="credentialName" type="text" placeholder="Zum Beispiel: OpenAI" className="input" required />
                    </label>
                    <label className="label">
                        API-Key
                        <input name="credentialApiKey" type="password" autoComplete="off" placeholder="sk-…" className="input" required />
                    </label>
                    <button type="submit" className="btn btn-primary">
                        Zugang anlegen
                    </button>
                </form>
            </section>

            <section className="card card-body" aria-labelledby="endpoints-title">
                <h2 id="endpoints-title" className="section-title mb-4">
                    Sprach-KI
                </h2>
                {settingsFeedback?.target === 'openai' && (
                    <p className={settingsFeedback.className} role="status">
                        {settingsFeedback.message}
                    </p>
                )}
                <form action={handleOpenAISettingsSubmit} className="space-y-5">
                    {endpoints.map((endpoint) => (
                        <fieldset key={endpoint.id} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_16rem]">
                            <legend className="mb-1 text-sm font-semibold text-slate-900">{endpoint.label}</legend>
                            <label className="label">
                                Endpunkt
                                <input name={`${endpoint.id}Endpoint`} type="text" defaultValue={endpoint.value || ''} placeholder={endpoint.placeholder} className="input" />
                            </label>
                            <label className="label">
                                API-Zugang
                                <select name={`${endpoint.id}CredentialId`} defaultValue={endpoint.credential} className="input">
                                    {credentialOptions}
                                </select>
                            </label>
                        </fieldset>
                    ))}
                    <label className="label">
                        Sprachmodell
                        <input name="openWebUIModel" type="text" defaultValue={runtimeConfig?.openWebUIModel || ''} placeholder="gpt-5.4" className="input md:max-w-sm" />
                    </label>
                    <p className="hint">Es wird genau die eingetragene Adresse verwendet. Ohne ausgewählten API-Zugang greift die Umgebungsvariable.</p>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" className="btn btn-primary">
                            Speichern
                        </button>
                        <ConfigTestAction action={handleOpenAITest} label="Chat testen" pendingLabel="Chat wird getestet…" />
                    </div>
                </form>
                <div className="mt-6">
                    <AdminSpeechTestPanel />
                </div>
            </section>

            <section className="card card-body" aria-labelledby="images-title">
                <h2 id="images-title" className="section-title mb-4">
                    Bilderzeugung (Stable Diffusion)
                </h2>
                {settingsFeedback?.target === 'stable-diffusion' && (
                    <p className={settingsFeedback.className} role="status">
                        {settingsFeedback.message}
                    </p>
                )}
                <form action={handleStableDiffusionSettingsSubmit} className="space-y-4">
                    <label className="label">
                        Server-Adresse
                        <input name="stableDiffusionServer" defaultValue={runtimeConfig?.stableDiffusionServer || ''} placeholder="https://… oder …/sdapi/v1/txt2img" className="input" />
                    </label>
                    <label className="label">
                        Zugangsdaten (Basic Auth)
                        <input name="stableDiffusionBasicAuth" type="text" autoComplete="off" defaultValue={maskedStableDiffusionBasicAuth} placeholder="benutzer:passwort" className="input" />
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" className="btn btn-primary">
                            Speichern
                        </button>
                        <ConfigTestAction action={handleStableDiffusionTest} label="Verbindung testen" pendingLabel="Verbindung wird getestet…" />
                    </div>
                </form>
            </section>
        </div>
    );
};

export default SettingsPage;
