'use server';

import MyPrismaClient from '@/utils/prisma-client';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { getDefaultRuntimeAiConfig, normalizeCredentialProvider, resolveConfiguredOpenAIEndpoint, type RuntimeAiConfig } from '@/utils/runtime-ai';

const APP_CONFIG_ID = 1;

type AppConfigInput = {
    stableDiffusionServer?: string | null;
    stableDiffusionBasicAuth?: string | null;
    openAIChatEndpoint?: string | null;
    openAIChatCredentialProvider?: string | null;
    openAITtsEndpoint?: string | null;
    openAITtsCredentialProvider?: string | null;
    openAITranscriptionEndpoint?: string | null;
    openAITranscriptionCredentialProvider?: string | null;
    openWebUIModel?: string | null;
    openAIApiKey?: string | null;
    openWebUIApiKey?: string | null;
};

export type AppConfigUpdateResult = {
    ok: boolean;
    error?: string;
};

type AppConfigField =
    | 'stableDiffusionServer'
    | 'stableDiffusionBasicAuth'
    | 'openAIChatEndpoint'
    | 'openAIChatCredentialProvider'
    | 'openAITtsEndpoint'
    | 'openAITtsCredentialProvider'
    | 'openAITranscriptionEndpoint'
    | 'openAITranscriptionCredentialProvider'
    | 'openWebUIModel'
    | 'openAIApiKey'
    | 'openWebUIApiKey';

const normalizeOptional = (value: string | null | undefined): string | null => {
    if (value === undefined || value === null) return null;

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
};

const normalizeProviderOptional = (value: string | null | undefined) => normalizeCredentialProvider(value);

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

export async function updateAppConfig(input: AppConfigInput): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) {
        return {
            ok: false,
            error: 'Nicht als Admin angemeldet.',
        };
    }

    try {
        const prisma = MyPrismaClient() as any;
        const updateData: Record<string, string | null> = {};

        if (input.stableDiffusionServer !== undefined) {
            updateData.stableDiffusionServer = normalizeOptional(input.stableDiffusionServer);
        }
        if (input.stableDiffusionBasicAuth !== undefined) {
            updateData.stableDiffusionBasicAuth = normalizeOptional(input.stableDiffusionBasicAuth);
        }
        if (input.openAIChatEndpoint !== undefined) {
            updateData.openAIChatEndpoint = normalizeOptional(input.openAIChatEndpoint);
        }
        if (input.openAIChatCredentialProvider !== undefined) {
            updateData.openAIChatCredentialProvider = normalizeProviderOptional(input.openAIChatCredentialProvider);
        }
        if (input.openAITtsEndpoint !== undefined) {
            updateData.openAITtsEndpoint = normalizeOptional(input.openAITtsEndpoint);
        }
        if (input.openAITtsCredentialProvider !== undefined) {
            updateData.openAITtsCredentialProvider = normalizeProviderOptional(input.openAITtsCredentialProvider);
        }
        if (input.openAITranscriptionEndpoint !== undefined) {
            updateData.openAITranscriptionEndpoint = normalizeOptional(input.openAITranscriptionEndpoint);
        }
        if (input.openAITranscriptionCredentialProvider !== undefined) {
            updateData.openAITranscriptionCredentialProvider = normalizeProviderOptional(input.openAITranscriptionCredentialProvider);
        }
        if (input.openWebUIModel !== undefined) {
            updateData.openWebUIModel = normalizeOptional(input.openWebUIModel);
        }
        if (input.openAIApiKey !== undefined) {
            updateData.openAIApiKey = normalizeOptional(input.openAIApiKey);
        }
        if (input.openWebUIApiKey !== undefined) {
            updateData.openWebUIApiKey = normalizeOptional(input.openWebUIApiKey);
        }

        await prisma.appConfig.upsert({
            where: { id: APP_CONFIG_ID },
            create: {
                id: APP_CONFIG_ID,
                stableDiffusionServer: updateData.stableDiffusionServer ?? null,
                stableDiffusionBasicAuth: updateData.stableDiffusionBasicAuth ?? null,
                openAIChatEndpoint: updateData.openAIChatEndpoint ?? null,
                openAIChatCredentialProvider: updateData.openAIChatCredentialProvider ?? null,
                openAITtsEndpoint: updateData.openAITtsEndpoint ?? null,
                openAITtsCredentialProvider: updateData.openAITtsCredentialProvider ?? null,
                openAITranscriptionEndpoint: updateData.openAITranscriptionEndpoint ?? null,
                openAITranscriptionCredentialProvider: updateData.openAITranscriptionCredentialProvider ?? null,
                openWebUIModel: updateData.openWebUIModel ?? null,
                openAIApiKey: updateData.openAIApiKey ?? null,
                openWebUIApiKey: updateData.openWebUIApiKey ?? null,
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
        });

        return {
            stableDiffusionServer: config?.stableDiffusionServer || defaults.stableDiffusionServer,
            stableDiffusionBasicAuth: config?.stableDiffusionBasicAuth || defaults.stableDiffusionBasicAuth,
            openAIEndpoint: defaults.openAIEndpoint,
            openAIChatEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAIChatEndpoint || defaults.openAIChatEndpoint, defaults.openAIEndpoint, '/chat/completions'),
            openAIChatCredentialProvider: normalizeCredentialProvider(config?.openAIChatCredentialProvider || defaults.openAIChatCredentialProvider),
            openAITtsEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAITtsEndpoint || defaults.openAITtsEndpoint, defaults.openAIEndpoint, '/audio/speech'),
            openAITtsCredentialProvider: normalizeCredentialProvider(config?.openAITtsCredentialProvider || defaults.openAITtsCredentialProvider),
            openAITranscriptionEndpoint: resolveConfiguredOpenAIEndpoint(config?.openAITranscriptionEndpoint || defaults.openAITranscriptionEndpoint, defaults.openAIEndpoint, '/audio/transcriptions'),
            openAITranscriptionCredentialProvider: normalizeCredentialProvider(config?.openAITranscriptionCredentialProvider || defaults.openAITranscriptionCredentialProvider),
            openWebUIModel: config?.openWebUIModel || defaults.openWebUIModel,
            openAIApiKey: config?.openAIApiKey || defaults.openAIApiKey,
            openWebUIApiKey: config?.openWebUIApiKey || defaults.openWebUIApiKey,
        };
    } catch {
        return defaults;
    }
}

export async function clearAppConfigField(field: AppConfigField): Promise<AppConfigUpdateResult> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) {
        return {
            ok: false,
            error: 'Nicht als Admin angemeldet.',
        };
    }

    try {
        const prisma = MyPrismaClient() as any;
        await prisma.appConfig.upsert({
            where: { id: APP_CONFIG_ID },
            create: {
                id: APP_CONFIG_ID,
                stableDiffusionServer: null,
                stableDiffusionBasicAuth: null,
                openAIChatEndpoint: null,
                openAIChatCredentialProvider: null,
                openAITtsEndpoint: null,
                openAITtsCredentialProvider: null,
                openAITranscriptionEndpoint: null,
                openAITranscriptionCredentialProvider: null,
                openWebUIModel: null,
                openAIApiKey: null,
                openWebUIApiKey: null,
                [field]: null,
            },
            update: {
                [field]: null,
            },
        });

        return { ok: true };
    } catch (error: any) {
        console.error('clearAppConfigField failed', { field, error });
        return {
            ok: false,
            error: error?.message || 'App-Konfigurationsfeld konnte nicht geleert werden.',
        };
    }
}
