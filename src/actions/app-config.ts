'use server';

import MyPrismaClient from '@/utils/prisma-client';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { getDefaultRuntimeAiConfig, type RuntimeAiConfig } from '@/utils/runtime-ai';

const APP_CONFIG_ID = 1;

type AppConfigInput = {
    stableDiffusionServer?: string | null;
    stableDiffusionBasicAuth?: string | null;
    openAIEndpoint?: string | null;
    openAIModel?: string | null;
    openAIApiKey?: string | null;
};

type AppConfigField = 'stableDiffusionServer' | 'stableDiffusionBasicAuth' | 'openAIEndpoint' | 'openAIModel' | 'openAIApiKey';

const normalizeOptional = (value: string | null | undefined): string | null => {
    if (value === undefined || value === null) return null;

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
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

export async function updateAppConfig(input: AppConfigInput): Promise<boolean> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return false;

    try {
        const prisma = MyPrismaClient() as any;
        const updateData: Record<string, string | null> = {};

        if (input.stableDiffusionServer !== undefined) {
            updateData.stableDiffusionServer = normalizeOptional(input.stableDiffusionServer);
        }
        if (input.stableDiffusionBasicAuth !== undefined) {
            updateData.stableDiffusionBasicAuth = normalizeOptional(input.stableDiffusionBasicAuth);
        }
        if (input.openAIEndpoint !== undefined) {
            updateData.openAIEndpoint = normalizeOptional(input.openAIEndpoint);
        }
        if (input.openAIModel !== undefined) {
            updateData.openAIModel = normalizeOptional(input.openAIModel);
        }
        if (input.openAIApiKey !== undefined) {
            updateData.openAIApiKey = normalizeOptional(input.openAIApiKey);
        }

        await prisma.appConfig.upsert({
            where: { id: APP_CONFIG_ID },
            create: {
                id: APP_CONFIG_ID,
                stableDiffusionServer: updateData.stableDiffusionServer ?? null,
                stableDiffusionBasicAuth: updateData.stableDiffusionBasicAuth ?? null,
                openAIEndpoint: updateData.openAIEndpoint ?? null,
                openAIModel: updateData.openAIModel ?? null,
                openAIApiKey: updateData.openAIApiKey ?? null,
            },
            update: updateData,
        });

        return true;
    } catch {
        return false;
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
            openAIEndpoint: config?.openAIEndpoint || defaults.openAIEndpoint,
            openAIModel: config?.openAIModel || defaults.openAIModel,
            openAIApiKey: config?.openAIApiKey || defaults.openAIApiKey,
        };
    } catch {
        return defaults;
    }
}

export async function clearAppConfigField(field: AppConfigField): Promise<boolean> {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return false;

    try {
        const prisma = MyPrismaClient() as any;
        await prisma.appConfig.upsert({
            where: { id: APP_CONFIG_ID },
            create: {
                id: APP_CONFIG_ID,
                stableDiffusionServer: null,
                stableDiffusionBasicAuth: null,
                openAIEndpoint: null,
                openAIModel: null,
                openAIApiKey: null,
                [field]: null,
            },
            update: {
                [field]: null,
            },
        });

        return true;
    } catch {
        return false;
    }
}
