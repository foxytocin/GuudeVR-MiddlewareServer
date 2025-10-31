'use server';

import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { generateOpenAIImageBase64 } from '@/actions/openai-images';
import { compressBase64 } from '@/utils/image-compress';
import { v4 as uuidv4 } from 'uuid';

const allowedSizes = ['256x256', '512x512', '1024x1024'] as const;
const allowedQuality = ['standard', 'hd'] as const;
const allowedStyle = ['vivid', 'natural'] as const;
const allowedFormats = ['webp', 'png', 'jpeg'] as const;

type AllowedSize = (typeof allowedSizes)[number];
type AllowedQuality = (typeof allowedQuality)[number];
type AllowedStyle = (typeof allowedStyle)[number];
type AllowedFormat = (typeof allowedFormats)[number];

export type ResolvedStoryImageOptions = {
    size: AllowedSize;
    quality: AllowedQuality;
    style: AllowedStyle;
    model?: string;
    targetFormat: AllowedFormat;
    qualityValue: number;
    maxEdge: number;
};

export type StoryImageOptionOverrides = {
    size?: string | null;
    quality?: string | null;
    style?: string | null;
    model?: string | null;
    targetFormat?: string | null;
    qualityValue?: number | string | null;
    maxEdge?: number | string | null;
};

function isAllowed<T extends readonly string[]>(allowed: T, value: string | null | undefined): value is T[number] {
    return !!value && (allowed as readonly string[]).includes(value);
}

function toNumber(value: string | number | null | undefined): number | null {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function clampNumber(value: number | null, fallback: number, min: number, max: number): number {
    if (!Number.isFinite(value ?? NaN)) return fallback;
    return Math.min(max, Math.max(min, value!));
}

const defaultSize: AllowedSize = isAllowed(allowedSizes, process.env.OPENAI_IMAGES_SIZE) ? (process.env.OPENAI_IMAGES_SIZE as AllowedSize) : '1024x1024';
const defaultQuality: AllowedQuality = isAllowed(allowedQuality, process.env.OPENAI_IMAGES_QUALITY) ? (process.env.OPENAI_IMAGES_QUALITY as AllowedQuality) : 'standard';
const defaultStyle: AllowedStyle = isAllowed(allowedStyle, process.env.OPENAI_IMAGES_STYLE) ? (process.env.OPENAI_IMAGES_STYLE as AllowedStyle) : 'vivid';
const defaultFormat: AllowedFormat = isAllowed(allowedFormats, process.env.STORY_IMAGE_FMT?.toLowerCase()) ? (process.env.STORY_IMAGE_FMT!.toLowerCase() as AllowedFormat) : 'webp';
const defaultQualityValue = clampNumber(toNumber(process.env.STORY_IMAGE_QUALITY), 70, 1, 100);
const defaultMaxEdge = clampNumber(toNumber(process.env.STORY_IMAGE_MAX), 1024, 64, 4096);

function resolveStoryImageOptions(overrides: StoryImageOptionOverrides = {}): ResolvedStoryImageOptions {
    const size = isAllowed(allowedSizes, overrides.size as any) ? (overrides.size as AllowedSize) : defaultSize;
    const quality = isAllowed(allowedQuality, overrides.quality as any) ? (overrides.quality as AllowedQuality) : defaultQuality;
    const style = isAllowed(allowedStyle, overrides.style as any) ? (overrides.style as AllowedStyle) : defaultStyle;
    const fmtValue = typeof overrides.targetFormat === 'string' ? overrides.targetFormat.toLowerCase() : overrides.targetFormat;
    const targetFormat = isAllowed(allowedFormats, fmtValue as any) ? (fmtValue as AllowedFormat) : defaultFormat;
    const qualityValue = clampNumber(toNumber(overrides.qualityValue), defaultQualityValue, 1, 100);
    const maxEdge = clampNumber(toNumber(overrides.maxEdge), defaultMaxEdge, 64, 4096);
    const model = typeof overrides.model === 'string' && overrides.model.trim().length > 0 ? overrides.model.trim() : process.env.OPENAI_IMAGES_MODEL || undefined;

    return {
        size,
        quality,
        style,
        model,
        targetFormat,
        qualityValue,
        maxEdge,
    };
}

export async function generateImageForStory(storyId: number, overrides: StoryImageOptionOverrides = {}) {
    const options = resolveStoryImageOptions(overrides);

    const story = await MyPrismaClient().story.findUnique({
        where: { id: storyId },
        include: { storyItems: true },
    });
    if (!story) throw new Error('Nicht gefunden');

    const description = (story as any).description?.toString().trim() || '';
    if (!description) throw new Error('Beschreibung erforderlich');

    const itemsBrief = (story.storyItems || [])
        .sort((a, b) => (a.orderNumber ?? 0) - (b.orderNumber ?? 0))
        .map((it) => {
            const parts = [it.instructionText, it.talkToAssistantExpectedResult]
                .filter(Boolean)
                .map((s) => String(s).trim());
            return `- Schritt ${it.orderNumber}: ${parts.join(' / ')}`;
        })
        .join('\n');

    // Logo-orientierte Prompt-Erstellung für ein tresen-taugliches Signage-Logo
    const systemPrompt = [
        'Du bist erfahrener Logo-/Brand-Designer und Prompt-Engineer.',
        'Formuliere eine sehr kurze, präzise deutschsprachige Bildbeschreibung (max. 160 Zeichen)',
        'für ein professionelles Logo/Schriftzug als Schild für einen Tresen.',
        'Stil: minimalistisches, vektorartiges Logo, klare Silhouette, hoher Kontrast, zentriert.',
        'Farbigkeit ausdrücklich erlaubt und erwünscht: 1–3 Hauptfarben, passend zu Thema/Branche.',
        'Logo groß und präsent, darf den Bildbereich dominieren/ausfüllen.',
        'Wenn passend, ein einfaches Piktogramm/Icon passend zur Branche.',
        'Nutze ggf. einen kurzen fiktiven Markennamen aus Titel/Untertitel (max. 2 Wörter).',
        'Hintergrund neutral/ruhig ohne Details. Keine Anführungszeichen, kein Fließtext, kein Wasserzeichen.'
    ].join(' ');
    const userPrompt = [
        `Titel: ${story.title}`,
        `Untertitel: ${story.subtitle}`,
        `Beschreibung: ${description}`,
        itemsBrief ? `Hinweise/Schritte:\n${itemsBrief}` : '',
        'Leite Branche/Thema ab (z. B. Apotheke, Hotel, Café, Werkstatt) und formuliere eine passende Logo-Bildbeschreibung.',
        'Beispiele: Apotheke → typisches Apotheken-Signage (rotes A, Kreuz); Hotel → Wappen/Monogramm/Schriftzug.',
        'Hintergrund neutral/transparent, Fokus auf Emblem/Schriftzug.'
    ].filter(Boolean).join('\n');

    const gptResponse = await getAnswerFromChatGPT({ content: systemPrompt, prompt: userPrompt });
    const textAnswer: string = (gptResponse?.choices?.[0]?.message?.content || (gptResponse as any)?.data?.choices?.[0]?.message?.content || description || '')
        .toString()
        .trim()
        .slice(0, 1200);

    const base64 = await generateOpenAIImageBase64(textAnswer, {
        size: options.size,
        quality: options.quality,
        style: options.style,
        model: options.model,
    });
    if (!base64) throw new Error('Bildgenerierung fehlgeschlagen');

    const { bytes, mime } = await compressBase64(base64, {
        target: options.targetFormat,
        quality: options.qualityValue,
        maxWidth: options.maxEdge,
        maxHeight: options.maxEdge,
    });
    type ImageBytes = Parameters<ReturnType<typeof MyPrismaClient>['image']['create']>[0]['data']['imageBase64Bytes'];
    const imageBytes = bytes as unknown as ImageBytes;

    // Overwrite or create the logo image and link on Story
    if ((story as any).logoImageId) {
        await MyPrismaClient().image.update({
            where: { id: (story as any).logoImageId },
            data: { imageBase64Bytes: imageBytes, imageMimeType: mime },
        });
    } else {
        const img = await MyPrismaClient().image.create({
            data: { imageBase64Bytes: imageBytes, imageMimeType: mime },
        });
        // Prisma type definitions currently miss the `logoImageId` scalar, so cast to any.
        await MyPrismaClient().story.update({ where: { id: storyId }, data: { logoImageId: img.id } as any });
    }

    return {
        id: storyId,
        prompt: textAnswer,
        mime,
    };
}
