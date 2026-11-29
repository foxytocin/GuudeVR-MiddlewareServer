import 'server-only';

import axios from 'axios';
import MyPrismaClient from '@/utils/prisma-client';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { compressBase64 } from '@/utils/image-compress';
import { buildStableDiffusionTxt2ImgUrl } from '@/utils/runtime-ai';

type EnvPanoramaOverrides = {
    width?: number | string | null;
    height?: number | string | null;
    steps?: number | string | null;
    quality?: number | string | null; // output compression quality (1..100)
    targetFormat?: 'webp' | 'jpeg' | 'png' | string | null;
};

function toNum(v: unknown, fb: number): number {
    const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
    return Number.isFinite(n) ? n : fb;
}

export async function generateEnvironmentPanoramaForStory(storyId: number, overrides: EnvPanoramaOverrides = {}) {
    const story = await MyPrismaClient().story.findUnique({ where: { id: storyId }, include: { storyItems: true } });
    if (!story) throw new Error('Story nicht gefunden');

    const title = story.title || '';
    const subtitle = story.subtitle || '';
    const description = (story as any).description?.toString().trim() || '';

    // Build short environment-oriented scene description
    const sys =
        'Du bist Prompt-Engineer für Bildgenerierung. Formuliere eine kurze, präzise deutschsprachige Beschreibung (max. 160 Zeichen) für eine realistische Außenumgebung, passend zu Titel/Untertitel/Beschreibung. Fokus: Umgebung draußen, Landschaft/Architektur, Wetter, Tageszeit, Stimmung. Keine Anführungszeichen.';
    const user = `Titel: ${title}\nUntertitel: ${subtitle}\nBeschreibung: ${description}`;
    const gpt = await getAnswerFromChatGPT({ content: sys, prompt: user });
    const envSummary: string = (gpt?.choices?.[0]?.message?.content || description || '').toString().trim().slice(0, 400);

    // Compose a Stable Diffusion friendly prompt for equirectangular panorama
    const sdPrompt = [
        envSummary,
        'photorealistic, 360 grad equirectangular panoramic environment (2:1)',
        'viewed from inside through windows, exterior landscape at distance',
        'wide open vista, long shot, distant scenery, layered depth, atmospheric perspective',
        'horizon clearly visible and centered, more ground and more sky visible, balanced natural lighting, seamless edges, high distant detail, high quality, sharp focus, no people, no text',
    ].join(', ');

    const negative = [
        'close-up, extreme close-up, macro, foreground object, near object, tight framing, giant tree close to camera',
        'fisheye, strong distortion, vignette, oversharpen, posterize',
        'text, caption, watermark, logo, people, person, human, crowd, indoors, interior',
        'lowres, blurry, noisy, artifacts, jpeg artifacts, low quality',
    ].join(', ');

    // SD settings (use 2:1 for skybox)
    const defW = toNum(process.env.ENV_PANO_WIDTH, 2048);
    const defH = toNum(process.env.ENV_PANO_HEIGHT, 1024);
    const defSteps = toNum(process.env.ENV_PANO_STEPS, 28);
    const width = Math.max(512, toNum(overrides.width, defW));
    const height = Math.max(256, toNum(overrides.height, defH));
    const steps = Math.max(15, toNum(overrides.steps, defSteps));

    // Call Stable Diffusion via runtime config
    const { stableDiffusionServer, stableDiffusionBasicAuth } = await getRuntimeAiConfig();
    const stableDiffusionUrl = buildStableDiffusionTxt2ImgUrl(stableDiffusionServer);
    if (!stableDiffusionBasicAuth || !stableDiffusionUrl) {
        throw new Error('Stable Diffusion Server nicht konfiguriert');
    }
    const token = Buffer.from(stableDiffusionBasicAuth, 'utf8').toString('base64');

    async function tryGenerate(w: number, h: number, s: number) {
        const body = {
            prompt: sdPrompt,
            negative_prompt: negative,
            sampler_name: 'DPM++ 3M SDE',
            refiner_checkpoint: 'sd_xl_refiner_1.0.safetensors',
            refiner_switch_at: 0.8,
            batch_size: 1,
            steps: s,
            width: w,
            height: h,
            tiling: false,
            send_images: true,
            save_images: false,
        };
        const res = await axios.post(stableDiffusionUrl, body, {
            headers: {
                Authorization: `Basic ${token}`,
                'Content-Type': 'application/json',
            },
            timeout: 300000,
            validateStatus: () => true,
        });
        if (res.status < 200 || res.status >= 300) {
            const apiErr = (res.data && (res.data.error?.message || res.data.error)) || `HTTP ${res.status}`;
            throw new Error(String(apiErr));
        }
        const base64: string | undefined = res?.data?.images?.[0];
        if (!base64) throw new Error('Kein Panorama von Stable Diffusion erhalten');
        return base64;
    }

    // Progressive Fallbacks bei OOM/Fehler: 100% -> 75% -> 50% Größe, ggf. weniger Steps
    const sizes: Array<{ w: number; h: number; s: number }> = [
        { w: width, h: height, s: steps },
        { w: Math.round(width * 0.75), h: Math.round(height * 0.75), s: Math.max(20, Math.round(steps * 0.9)) },
        { w: Math.round(width * 0.5), h: Math.round(height * 0.5), s: Math.max(18, Math.round(steps * 0.8)) },
    ];

    let base64: string | undefined;
    let lastErr: any;
    for (const opt of sizes) {
        try {
            base64 = await tryGenerate(opt.w, opt.h, opt.s);
            break;
        } catch (e: any) {
            const msg = String(e?.message || '').toLowerCase();
            const likelyOOM = msg.includes('out of memory') || msg.includes('cuda') || msg.includes('cublas') || msg.includes('oom');
            lastErr = e;
            if (!likelyOOM && !(e && typeof e === 'object')) {
                break; // Non-OOM error: don't keep retrying blindly
            }
            // else: try next smaller size
        }
    }
    if (!base64) throw lastErr || new Error('Bildgenerierung fehlgeschlagen');

    // Compress and persist as Image
    const targetFmtRaw = (overrides.targetFormat || process.env.STORY_IMAGE_FMT || 'jpeg').toString().toLowerCase();
    const targetFormat = targetFmtRaw === 'jpg' ? 'jpeg' : ['jpeg', 'png', 'webp'].includes(targetFmtRaw) ? targetFmtRaw : 'jpeg';
    const outQ = Math.max(1, Math.min(100, toNum(overrides.quality, Number(process.env.STORY_IMAGE_QUALITY) || 80)));

    const { bytes, mime } = await compressBase64(base64, {
        target: targetFormat as any,
        quality: outQ,
        maxWidth: width,
        maxHeight: height,
    });
    type ImageBytes = Parameters<ReturnType<typeof MyPrismaClient>['image']['create']>[0]['data']['imageBase64Bytes'];
    const imageBytes = bytes as unknown as ImageBytes;

    // Overwrite or create the environment image and link on Story
    if ((story as any).environmentImageId) {
        await MyPrismaClient().image.update({
            where: { id: (story as any).environmentImageId },
            data: { imageBase64Bytes: imageBytes, imageMimeType: mime },
        });
    } else {
        const img = await MyPrismaClient().image.create({ data: { imageBase64Bytes: imageBytes, imageMimeType: mime } });
        // Prisma type definitions currently miss the `environmentImageId` scalar, so cast to any.
        await MyPrismaClient().story.update({ where: { id: storyId }, data: { environmentImageId: img.id } as any });
    }

    return { id: storyId, mime, width, height };
}
