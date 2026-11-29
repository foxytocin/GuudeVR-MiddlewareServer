import 'server-only';

import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { generateOpenAIImageBase64 } from '@/actions/openai-images';
import { compressBase64 } from '@/utils/image-compress';

type OpenAIEnvOverrides = {
  size?: string | null; // e.g. '1792x1024'
  style?: 'vivid' | 'natural' | string | null;
  quality?: 'standard' | 'hd' | string | null;
  model?: string | null;
  outFmt?: 'jpeg' | 'png' | 'webp' | string | null;
  outQ?: number | string | null; // 1..100
  maxW?: number | string | null;
  maxH?: number | string | null;
};

function toNum(v: unknown, fb: number): number {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : fb;
}

export async function generateEnvironmentWithOpenAI(storyId: number, overrides: OpenAIEnvOverrides = {}) {
  const story = await MyPrismaClient().story.findUnique({ where: { id: storyId }, include: { storyItems: true } });
  if (!story) throw new Error('Story nicht gefunden');

  const title = story.title || '';
  const subtitle = story.subtitle || '';
  const description = (story as any).description?.toString().trim() || '';

  // Short environment-focused description via ChatGPT
  const sys = 'Du bist Prompt-Engineer für Bildgenerierung. Formuliere eine kurze, präzise deutschsprachige Beschreibung (max. 160 Zeichen) für eine realistische Außenumgebung, passend zu Titel/Untertitel/Beschreibung. Fokus: Umgebung draußen, Landschaft/Architektur, Wetter, Tageszeit, Stimmung. Keine Anführungszeichen.';
  const user = `Titel: ${title}\nUntertitel: ${subtitle}\nBeschreibung: ${description}`;
  const gpt = await getAnswerFromChatGPT({ content: sys, prompt: user });
  const envSummary: string = (gpt?.choices?.[0]?.message?.content || description || '').toString().trim().slice(0, 400);

  // OpenAI image prompt (panoramic-style, but OpenAI does not guarantee true 360 equirectangular)
  const size = (overrides.size || process.env.OPENAI_ENV_IMAGE_SIZE || '1792x1024') as string;
  const style = (overrides.style || process.env.OPENAI_IMAGES_STYLE || 'natural') as 'vivid' | 'natural' | string;
  const quality = (overrides.quality || process.env.OPENAI_IMAGES_QUALITY || 'standard') as 'standard' | 'hd' | string;
  const model = (overrides.model || process.env.OPENAI_IMAGES_MODEL || 'gpt-image-1') as string;

  const prompt = [
    envSummary,
    'wide panoramic scenic environment, seen from outside through windows and doors',
    'realistic lighting, detailed textures, horizon aligned, no text or people, high quality',
  ].join(', ');

  const base64 = await generateOpenAIImageBase64(prompt, {
    size: size as any,
    style: style as any,
    quality: quality as any,
    model,
  });

  if (!base64) throw new Error('Bildgenerierung fehlgeschlagen');

  const outFmtRaw = (overrides.outFmt || process.env.STORY_IMAGE_FMT || 'jpeg').toString().toLowerCase();
  const outFmt = outFmtRaw === 'jpg' ? 'jpeg' : (['jpeg', 'png', 'webp'].includes(outFmtRaw) ? outFmtRaw : 'jpeg');
  const outQ = Math.max(1, Math.min(100, toNum(overrides.outQ, Number(process.env.STORY_IMAGE_QUALITY) || 80)));
  const maxW = Math.max(256, toNum(overrides.maxW, Number(process.env.OPENAI_ENV_MAX_W) || 2048));
  const maxH = Math.max(128, toNum(overrides.maxH, Number(process.env.OPENAI_ENV_MAX_H) || 1024));

  const { bytes, mime } = await compressBase64(base64, { target: outFmt as any, quality: outQ, maxWidth: maxW, maxHeight: maxH });
  type ImageBytes = Parameters<ReturnType<typeof MyPrismaClient>['image']['create']>[0]['data']['imageBase64Bytes'];
  const imageBytes = bytes as unknown as ImageBytes;

  // Overwrite or create environment image and link on Story
  if ((story as any).environmentImageId) {
    await MyPrismaClient().image.update({ where: { id: (story as any).environmentImageId }, data: { imageBase64Bytes: imageBytes, imageMimeType: mime } });
  } else {
    const img = await MyPrismaClient().image.create({ data: { imageBase64Bytes: imageBytes, imageMimeType: mime } });
    // Prisma type definitions currently miss the `environmentImageId` scalar, so cast to any.
    await MyPrismaClient().story.update({ where: { id: storyId }, data: { environmentImageId: img.id } as any });
  }

  return { id: storyId, mime };
}
