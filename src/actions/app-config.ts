import 'server-only';

import MyPrismaClient from '@/utils/prisma-client';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { getDefaultRuntimeAiConfig, resolveConfiguredOpenAIEndpoint, type RuntimeAiConfig } from '@/utils/runtime-ai';

const APP_CONFIG_ID = 1;

type AppConfigInput = {
    stableDiffusionServer?: string | null;
    stableDiffusionBasicAuth?: string | null;
    openAIChatEndpoint?: string | null;
    openAIChatCredentialId?: number | null;
    openAITtsEndpoint?: string | null;
    openAITtsCredentialId?: number | null;
    openAITranscriptionEndpoint?: string | null;
    openAITranscriptionCredentialId?: number | null;
    openWebUIModel?: string | null;
};

export type AppConfigUpdateResult = {
    ok: boolean;
    error?: string;
};

export type ApiCredentialItem = {
    id: number;
    name: string;
    apiKey: string;
};

const normalizeOptional = (value: string | null | undefined): string | null => {
    if (value === undefined || value === null) return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
};

const normalizeCredentialId = (value: number | null | undefined): number | null => {
    if (value === undefined || value === null || value <= 0) return null;
    return value;
};

export async function getStoredAppConfig() {
    try {
        const prisma = MyPrismaClient() as any;
        return await prisma.appConfig.findUnique({
            where: { id: APP_CONFIG_ID },
        });
    } catch {
        return null;
    }
}

export async function getAllApiCredentials(): Promise<ApiCredentialItem[]> {
    try {
        const prisma = MyPrismaClient() as any;
        return await prisma.apiCredential.findMany({
            orderBy: { name: 'asc' },
            select: { id: true, name: true, apiKey: true },
        });
    } catch {
        return [];
    }
}

export async function createApiCredential(name: string, apiKey: string): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return { ok: false, error: 'Nicht als Admin angemeldet.' };

    const normalizedName = name.trim();
    const normalizedKey = apiKey.trim();

    if (!normalizedName) return { ok: false, error: 'Name darf nicht leer sein.' };
    if (!normalizedKey) return { ok: false, error: 'API Key darf nicht leer sein.' };

    try {
        const prisma = MyPrismaClient() as any;
        await prisma.apiCredential.create({
            data: { name: normalizedName, apiKey: normalizedKey },
        });
        return { ok: true };
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return { ok: false, error: `Ein Credential mit dem Namen "${normalizedName}" existiert bereits.` };
        }
        console.error('createApiCredential failed', error);
        return { ok: false, error: error?.message || 'Credential konnte nicht erstellt werden.' };
    }
}

export async function updateApiCredential(id: number, name: string, apiKey?: string): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return { ok: false, error: 'Nicht als Admin angemeldet.' };

    const normalizedName = name.trim();
    if (!normalizedName) return { ok: false, error: 'Name darf nicht leer sein.' };

    try {
        const prisma = MyPrismaClient() as any;
        const updateData: Record<string, string> = { name: normalizedName };
        if (apiKey !== undefined && apiKey.trim().length > 0) {
            updateData.apiKey = apiKey.trim();
        }
        await prisma.apiCredential.update({ where: { id }, data: updateData });
        return { ok: true };
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return { ok: false, error: `Ein Credential mit dem Namen "${normalizedName}" existiert bereits.` };
        }
        console.error('updateApiCredential failed', error);
        return { ok: false, error: error?.message || 'Credential konnte nicht aktualisiert werden.' };
    }
}

export async function deleteApiCredential(id: number): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return { ok: false, error: 'Nicht als Admin angemeldet.' };

    try {
        const prisma = MyPrismaClient() as any;
        await prisma.apiCredential.delete({ where: { id } });
        return { ok: true };
    } catch (error: any) {
        console.error('deleteApiCredential failed', error);
        return { ok: false, error: error?.message || 'Credential konnte nicht gelöscht werden.' };
    }
}

export async function updateAppConfig(input: AppConfigInput): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) {
        return { ok: false, error: 'Nicht als Admin angemeldet.' };
    }

    try {
        const prisma = MyPrismaClient() as any;
        const updateData: Record<string, string | number | null> = {};

        if (input.stableDiffusionServer !== undefined) {
            updateData.stableDiffusionServer = normalizeOptional(input.stableDiffusionServer);
        }
        if (input.stableDiffusionBasicAuth !== undefined) {
            updateData.stableDiffusionBasicAuth = normalizeOptional(input.stableDiffusionBasicAuth);
        }
        if (input.openAIChatEndpoint !== undefined) {
            updateData.openAIChatEndpoint = normalizeOptional(input.openAIChatEndpoint);
        }
        if (input.openAIChatCredentialId !== undefined) {
            updateData.openAIChatCredentialId = normalizeCredentialId(input.openAIChatCredentialId);
        }
        if (input.openAITtsEndpoint !== undefined) {
            updateData.openAITtsEndpoint = normalizeOptional(input.openAITtsEndpoint);
        }
        if (input.openAITtsCredentialId !== undefined) {
            updateData.openAITtsCredentialId = normalizeCredentialId(input.openAITtsCredentialId);
        }
        if (input.openAITranscriptionEndpoint !== undefined) {
            updateData.openAITranscriptionEndpoint = normalizeOptional(input.openAITranscriptionEndpoint);
        }
        if (input.openAITranscriptionCredentialId !== undefined) {
            updateData.openAITranscriptionCredentialId = normalizeCredentialId(input.openAITranscriptionCredentialId);
        }
        if (input.openWebUIModel !== undefined) {
            updateData.openWebUIModel = normalizeOptional(input.openWebUIModel);
        }

        await prisma.appConfig.upsert({
            where: { id: APP_CONFIG_ID },
            create: {
                id: APP_CONFIG_ID,
                stableDiffusionServer: updateData.stableDiffusionServer ?? null,
                stableDiffusionBasicAuth: updateData.stableDiffusionBasicAuth ?? null,
                openAIChatEndpoint: updateData.openAIChatEndpoint ?? null,
                openAIChatCredentialId: updateData.openAIChatCredentialId ?? null,
                openAITtsEndpoint: updateData.openAITtsEndpoint ?? null,
                openAITtsCredentialId: updateData.openAITtsCredentialId ?? null,
                openAITranscriptionEndpoint: updateData.openAITranscriptionEndpoint ?? null,
                openAITranscriptionCredentialId: updateData.openAITranscriptionCredentialId ?? null,
                openWebUIModel: updateData.openWebUIModel ?? null,
            },
            update: updateData,
        });

        return { ok: true };
    } catch (error: any) {
        console.error('updateAppConfig failed', error);
        return {
            ok: false,
            error: error?.message || 'App-Konfiguration konnte nicht gespeichert werden.',
        };
    }
}

export async function getRuntimeAiConfig(): Promise<RuntimeAiConfig> {
    const defaults = getDefaultRuntimeAiConfig();

    try {
        const prisma = MyPrismaClient() as any;
        const config = await prisma.appConfig.findUnique({
            where: { id: APP_CONFIG_ID },
            include: {
                openAIChatCredential: true,
                openAITtsCredential: true,
                openAITranscriptionCredential: true,
            },
        });

        return {
            stableDiffusionServer: config?.stableDiffusionServer || defaults.stableDiffusionServer,
            stableDiffusionBasicAuth: config?.stableDiffusionBasicAuth || defaults.stableDiffusionBasicAuth,
            openAIEndpoint: defaults.openAIEndpoint,
            openAIChatEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAIChatEndpoint || defaults.openAIChatEndpoint, defaults.openAIEndpoint, '/chat/completions'),
            openAIChatApiKey: config?.openAIChatCredential?.apiKey || defaults.openAIChatApiKey,
            openAIChatCredentialName: config?.openAIChatCredential?.name || defaults.openAIChatCredentialName,
            openAITtsEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAITtsEndpoint || defaults.openAITtsEndpoint, defaults.openAIEndpoint, '/audio/speech'),
            openAITtsApiKey: config?.openAITtsCredential?.apiKey || defaults.openAITtsApiKey,
            openAITtsCredentialName: config?.openAITtsCredential?.name || defaults.openAITtsCredentialName,
            openAITranscriptionEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAITranscriptionEndpoint || defaults.openAITranscriptionEndpoint, defaults.openAIEndpoint, '/audio/transcriptions'),
            openAITranscriptionApiKey: config?.openAITranscriptionCredential?.apiKey || defaults.openAITranscriptionApiKey,
            openAITranscriptionCredentialName: config?.openAITranscriptionCredential?.name || defaults.openAITranscriptionCredentialName,
            openWebUIModel: config?.openWebUIModel || defaults.openWebUIModel,
        };
    } catch {
        return defaults;
    }
}
