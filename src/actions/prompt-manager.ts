import { fillers, nomen } from '@/utils/wordlists';

export function RemoveFillWordsAndProcessPromptText(text: string) {
    const words = RemoveComma(text).split(' ');
    let removedFills = words.filter((word: string) => !fillers.includes(word.toLowerCase()));
    removedFills = removedFills.filter((word: string) => !nomen.includes(word.toLowerCase()));
    return removedFills.join(' ');
}

export function RemoveComma(text: string) {
    return text.replace(/,/g, '');
}

export function ProcessNegativePromptText(text: string): string {
    text += ', EasyNegative, worst quality, low quality, normal quality, child, painting, drawing, sketch, cartoon, anime, render, 3d, blurry, deformed, disfigured, morbid, mutated, bad anatomy, bad art';
    return text;
}
