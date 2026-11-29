import 'server-only';

import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import StableDiffusion from '@/actions/stable-diffusion';
import { compressBase64 } from '@/utils/image-compress';
import { MiddlewareServerRequest } from '@/types';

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
    width: number;
    height: number;
    steps: number;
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
    width?: number | string | null;
    height?: number | string | null;
    steps?: number | string | null;
};

type StoryLogoDraft = {
    title: string;
    subtitle: string;
    description: string;
    itemsBrief?: string;
};

type GeneratedStoryLogo = {
    prompt: string;
    imageBase64: string;
    bytes: Buffer;
    mime: string;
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

function sizeToEdge(size: AllowedSize): number {
    if (size === '256x256') return 256;
    if (size === '512x512') return 512;
    return 1024;
}

function qualityToSteps(quality: AllowedQuality): number {
    return quality === 'hd' ? 32 : 24;
}

function styleToPromptSuffix(style: AllowedStyle): string {
    if (style === 'natural') {
        return 'ruhige, glaubwuerdige Materialwirkung, ausgewogene Farben, sauber und reduziert';
    }
    return 'markante Brand-Farben, starke Kontraste, plakativ und einpraegsam';
}

function resolveStoryImageOptions(overrides: StoryImageOptionOverrides = {}): ResolvedStoryImageOptions {
    const size = isAllowed(allowedSizes, overrides.size as any) ? (overrides.size as AllowedSize) : defaultSize;
    const quality = isAllowed(allowedQuality, overrides.quality as any) ? (overrides.quality as AllowedQuality) : defaultQuality;
    const style = isAllowed(allowedStyle, overrides.style as any) ? (overrides.style as AllowedStyle) : defaultStyle;
    const fmtValue = typeof overrides.targetFormat === 'string' ? overrides.targetFormat.toLowerCase() : overrides.targetFormat;
    const targetFormat = isAllowed(allowedFormats, fmtValue as any) ? (fmtValue as AllowedFormat) : defaultFormat;
    const qualityValue = clampNumber(toNumber(overrides.qualityValue), defaultQualityValue, 1, 100);
    const maxEdge = clampNumber(toNumber(overrides.maxEdge), defaultMaxEdge, 64, 4096);
    const fallbackEdge = sizeToEdge(size);
    const width = clampNumber(toNumber(overrides.width), fallbackEdge, 256, 1536);
    const height = clampNumber(toNumber(overrides.height), fallbackEdge, 256, 1536);
    const steps = clampNumber(toNumber(overrides.steps), qualityToSteps(quality), 10, 60);

    return {
        size,
        quality,
        style,
        width,
        height,
        steps,
        targetFormat,
        qualityValue,
        maxEdge,
    };
}

async function buildStoryLogoPrompt(input: StoryLogoDraft, style: AllowedStyle): Promise<string> {
    const systemPrompt = [
        'Du bist erfahrener Logo-Designer und Prompt-Engineer fuer Stable-Diffusion.',
        'Formuliere eine praezise deutschsprachige Bildbeschreibung fuer ein professionelles Emblem oder Schildmotiv.',
        'Wichtig: keine lesbare Schrift, keine Buchstaben, kein Fliesstext.',
        'Stil: minimalistisches, ikonisches Signet, klare Silhouette, zentriert, hoher Kontrast.',
        'Das Motiv soll wie ein praegnantes Logo-Symbol fuer Thema oder Branche wirken.',
        `Bildwirkung: ${styleToPromptSuffix(style)}.`,
        'Beschreibe nur Form, Symbolik, Farben, Material und Hintergrund.',
        'Maximal 180 Zeichen, keine Anfuehrungszeichen.',
    ].join(' ');

    const userPrompt = [
        `Titel: ${input.title}`,
        `Untertitel: ${input.subtitle}`,
        `Beschreibung: ${input.description}`,
        input.itemsBrief ? `Hinweise/Schritte:\n${input.itemsBrief}` : '',
        'Leite Branche oder Thema ab und formuliere eine passende Motivbeschreibung fuer ein Schild/Logo-Icon.',
        'Beispiele: Apotheke -> Kreuz oder rotes Aehnlichkeitssymbol ohne Buchstaben; Hotel -> Wappen, Schluessel, stilisierte Krone; Cafe -> Tasse oder Bohne.',
        'Neutraler, ruhiger Hintergrund. Keine Menschen. Keine Wasserzeichen. Keine Schrift.',
    ]
        .filter(Boolean)
        .join('\n');

    const gptResponse = await getAnswerFromChatGPT({ content: systemPrompt, prompt: userPrompt });
    return (gptResponse?.choices?.[0]?.message?.content || (gptResponse as any)?.data?.choices?.[0]?.message?.content || input.description || '')
        .toString()
        .trim()
        .slice(0, 1200);
}

async function renderStoryLogoImage(input: StoryLogoDraft, overrides: StoryImageOptionOverrides = {}): Promise<GeneratedStoryLogo> {
    const options = resolveStoryImageOptions(overrides);
    const logoPrompt = await buildStoryLogoPrompt(input, options.style);

    const finalPrompt = [
        logoPrompt,
        'professionelles logo-icon, signage emblem, clean centered composition',
        'flat graphic design, vector-like shapes, simple silhouette, high contrast, premium branding',
        'single emblem, no readable text, no letters, no words, no watermark, no mockup, no people, plain subtle background',
    ].join(', ');

    const finalNegativePrompt = [
        'text, letters, typography, readable words, watermark, signature',
        'photo, 3d render, mockup, hands, people, face, cluttered background',
        'blurry, low quality, noisy, artifacts, cropped, duplicate elements',
    ].join(', ');

    const request: MiddlewareServerRequest = {
        language: 'German',
        creator: 'story-logo',
        canvasId: 'story-logo',
        playerNetId: 'story-logo',
        spokenText: logoPrompt,
        prompt: logoPrompt,
        negativePrompt: finalNegativePrompt,
        stylePrompt: '{prompt}',
        negativeStylePrompt: finalNegativePrompt,
        finalPrompt,
        finalNegativePrompt,
        fuelsId: 'story-logo',
        steps: options.steps,
        batchSize: 1,
        width: options.width,
        height: options.height,
    };

    const imageBase64 = await StableDiffusion(request);
    if (!imageBase64) throw new Error('Logo-Bildgenerierung fehlgeschlagen');

    const { bytes, mime } = await compressBase64(imageBase64, {
        target: options.targetFormat,
        quality: options.qualityValue,
        maxWidth: options.maxEdge,
        maxHeight: options.maxEdge,
    });

    return {
        prompt: logoPrompt,
        imageBase64,
        bytes,
        mime,
    };
}

export async function generateImagePreviewForDraft(input: StoryLogoDraft, overrides: StoryImageOptionOverrides = {}) {
    const generated = await renderStoryLogoImage(input, overrides);

    return {
        prompt: generated.prompt,
        imageBase64: generated.bytes.toString('base64'),
        imageMimeType: generated.mime,
    };
}

export async function generateImageForStory(storyId: number, overrides: StoryImageOptionOverrides = {}) {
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
            const parts = [it.instructionText, it.talkToAssistantExpectedResult].filter(Boolean).map((s) => String(s).trim());
            return `- Schritt ${it.orderNumber}: ${parts.join(' / ')}`;
        })
        .join('\n');

    const generated = await renderStoryLogoImage(
        {
            title: story.title,
            subtitle: story.subtitle,
            description,
            itemsBrief,
        },
        overrides,
    );

    type ImageBytes = Parameters<ReturnType<typeof MyPrismaClient>['image']['create']>[0]['data']['imageBase64Bytes'];
    const imageBytes = generated.bytes as unknown as ImageBytes;

    if ((story as any).logoImageId) {
        await MyPrismaClient().image.update({
            where: { id: (story as any).logoImageId },
            data: { imageBase64Bytes: imageBytes, imageMimeType: generated.mime },
        });
    } else {
        const img = await MyPrismaClient().image.create({
            data: { imageBase64Bytes: imageBytes, imageMimeType: generated.mime },
        });
        await MyPrismaClient().story.update({ where: { id: storyId }, data: { logoImageId: img.id } as any });
    }

    return {
        id: storyId,
        prompt: generated.prompt,
        mime: generated.mime,
    };
}
