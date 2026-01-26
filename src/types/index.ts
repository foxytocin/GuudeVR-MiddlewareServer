export type ImageData = {
    id?: number;
    token: string;
    creator: string;
    canvasId: string;
    playerNetId?: string;
    visionDescription?: string;
    prompt: string;
    negativePrompt: string;
    spokenText: string;
    stylePrompt: string;
    negativeStylePrompt: string;
    imageBase64Bytes?: Buffer;
    imageBase64?: string;
    mood?: number;
    perspective?: number;
    finalPrompt?: string;
    finalNegativePrompt?: string;
    createdAt?: Date;
    updatedAt?: Date;
    fuelsId?: string;
    lesson?: Lesson;
    lessonId?: number;
};

export type DataBaseResponse = {
    id: number;
    token: string;
    creator: string;
    canvasId: string;
    playerNetId: string;
    imageBase64: string;
    prompt: string;
    spokenText: string;
    negativePrompt: string;
    stylePrompt: string;
    negativeStylePrompt: string;
    finalPrompt: string;
    finalNegativePrompt: string;
    createdAt: Date;
    updatedAt: Date;
    fuelsId?: string;
};

export type AnalysesDataRequest = {
    language: string;
    spokenText: string;
};

export type AnalysesDataResponse = {
    mood: number;
    perspective: number;
    sentiment_assessments: any;
};

export type StoryListEntry = {
    id: number;
    createdAt: Date;
    updatedAt: Date;
    token: string;
    title: string;
    subtitle: string;
    onboardingRequired: boolean;
    description: string | null;
    hasImage?: boolean;
    hasEnvironment?: boolean;
};

export type StoryListEntryWithImage = StoryListEntry & { hasImage: boolean; hasEnvironment: boolean };

export type RuleSet = {
    id: number;
    createdAt: Date;
    updatedAt: Date;
    name: string;
    description?: string | null;
    generalRules: string;
    successRules: string;
    helpRules: string;
    errorRules: string;
};

export type StoryWithRules = StoryListEntry & {
    ruleSetId?: number | null;
};

export type StableDiffsuionRequest = {
    prompt: string;
    negative_prompt: string;
    styles?: any[];
    seed?: number | -1;
    subseed?: number | -1;
    subseed_strength?: number | 0;
    seed_resize_from_h?: number | -1;
    seed_resize_from_w?: number | -1;
    sampler_name?: string | 'DPM++ 3M SDE Karras' | 'Euler a';
    batch_size: number | 1;
    n_iter?: number | 1;
    steps: number | 25;
    cfg_scale?: number | 7;
    width: number | 1024;
    height: number | 1024;
    restore_faces?: boolean | false;
    tiling?: boolean | false;
    do_not_save_samples?: boolean | true;
    do_not_save_grid?: boolean | true;
    eta?: boolean | 0;
    denoising_strength?: boolean | 0;
    s_min_uncond?: boolean | 0;
    s_churn?: boolean | 0;
    s_tmax?: boolean | 0;
    s_tmin?: boolean | 0;
    s_noise?: boolean | 0;
    override_settings?: any;
    override_settings_restore_afterwards?: boolean | true;
    refiner_checkpoint: string | 'sd_xl_refiner_1.0.safetensors';
    refiner_switch_at: number | 0.8;
    disable_extra_networks?: boolean | false;
    comments?: any;
    enable_hr?: boolean | false;
    firstphase_width?: boolean | 0;
    firstphase_height?: boolean | 0;
    hr_scale?: boolean | 2;
    hr_upscaler?: string;
    hr_second_pass_steps?: boolean | 0;
    hr_resize_x?: boolean | 0;
    hr_resize_y?: boolean | 0;
    hr_checkpoint_name?: string;
    hr_sampler_name?: string;
    hr_prompt?: string;
    hr_negative_prompt?: string;
    sampler_index?: string | 'DPM++ 3M SDE Karras';
    script_name?: string;
    script_args?: any;
    send_images: boolean | true;
    save_images: boolean | false;
    alwayson_scripts?: any;
};

// used only directly by webinterface
export type MiddlewareServerRequest = {
    language: string;
    creator: string;
    canvasId: string;
    playerNetId: string;
    spokenText: string;
    prompt: string;
    negativePrompt: string;
    stylePrompt: string;
    negativeStylePrompt: string;
    finalPrompt: string;
    finalNegativePrompt: string;
    fuelsId: string;
    refinerCheckpoint?: string;
    refinerSwitchAt?: number;
    batchSize?: number;
    steps?: number;
    tiling?: boolean;
    width?: number;
    height?: number;
};

export type ChatGPTDataRequest = {
    prompt: string;
};

export type User = {
    id?: number | null;
    email: string;
    name: string;
    password?: string;
    admin: boolean;
    teacher: boolean;
    forename: string;
    surename: string;
    fuelsId?: string;
    lessons?: Lesson[];
};

export type Lesson = {
    id?: number | null;
    createdAt?: Date;
    updatedAt?: Date;
    name: string;
    description: string;
    userId: number;
    lessonId: string;
    access?: Access;
    accessId?: number;
};

// authSession
export type Session = {
    user: {
        id: number;
        name: string;
        email: string;
        image: string;
        admin: boolean;
        teacher?: boolean;
        forename?: string;
        surename?: string;
    };
};

export type Access = {
    id?: number;
    createdAt?: Date;
    updatedAt?: Date;
    name: string;
    startDate: Date;
    endDate: Date;
    token: string;
    allowedSessions?: number;
    usageCount?: number;
    defaultRoom?: string;
    monday?: boolean;
    tuesday?: boolean;
    wednesday?: boolean;
    thursday?: boolean;
    friday?: boolean;
    saturday?: boolean;
    sunday?: boolean;
    lessons?: Lesson[];
};
