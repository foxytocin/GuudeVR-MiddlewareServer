import axios from 'axios';
import { StableDiffsuionRequest, MiddlewareServerRequest } from '@/types';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { buildStableDiffusionTxt2ImgUrl } from '@/utils/runtime-ai';

export default async function StableDiffusion(data: MiddlewareServerRequest) {
    try {
        const { stableDiffusionServer, stableDiffusionBasicAuth } = await getRuntimeAiConfig();
        const stableDiffusionUrl = buildStableDiffusionTxt2ImgUrl(stableDiffusionServer);
        if (!stableDiffusionUrl || !stableDiffusionBasicAuth) {
            throw new Error('STABLE_DIFFUSION_SERVER and STABLE_DIFFUSION_BASIC_AUTH must be set');
        }
        const token = Buffer.from(stableDiffusionBasicAuth, 'utf8').toString('base64');
        const headers = {
            headers: {
                Authorization: `Basic ${token}`,
                'Content-Type': 'application/json',
            },
        };

        const stableDiffsuionData: StableDiffsuionRequest = {
            prompt: data.finalPrompt,
            negative_prompt: data.finalNegativePrompt,
            sampler_name: 'DPM++ 3M SDE',
            refiner_checkpoint: 'sd_xl_refiner_1.0.safetensors',
            refiner_switch_at: data.refinerSwitchAt || 0.8,
            batch_size: data.batchSize || 1,
            steps: data.steps || 25,
            width: (data as any).width && Number((data as any).width) > 0 ? Number((data as any).width) : 1024,
            height: (data as any).height && Number((data as any).height) > 0 ? Number((data as any).height) : 1024,
            tiling: data.tiling || false,
            send_images: true,
            save_images: false,
        };

        return await axios
            .post(stableDiffusionUrl, stableDiffsuionData, headers)
            .then(async (res) => {
                if (res.status === 200) {
                    // stable diffusion image as imageBase64String
                    return res.data.images[0];
                }
            })
            .catch((err): any => {
                console.log(err);
                return null;
            });
    } catch (error) {
        return null;
    }
}
