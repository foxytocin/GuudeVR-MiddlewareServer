'use server';

import MyPrismaClient from '@/utils/prisma-client';
import ImageDetail from '@/components/image-details';
import { fetchUserDataFromSession, isLoggedInAsAdmin } from '@/utils/helper';
import { getAllUserFuelsIds } from '@/actions/prisma-user-handler';

const ImageDetailPage = async ({ params }: { params: { id: number } }) => {
    const isAdmin = await isLoggedInAsAdmin();
    const user = await fetchUserDataFromSession();
    const isTeacher = user?.teacher;
    const allfuelsId = await getAllUserFuelsIds();
    const fuelsId = user?.fuelsId;

    const showName = allfuelsId.includes(fuelsId) ? true : false;

    try {
        const id: string = (params?.id).toString();

        const image = await MyPrismaClient().image.findUnique({
            where: { token: id },
        });

        if (!image)
            return (
                <div className="w-full max-w-3xl mx-auto">
                    <h1 className="mb-6">Invalid Image token</h1>
                    <p className="font-light">Your provided image token isn't valid.</p>
                    <div className="w-full flex justify-center mt-16">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={0.6} stroke="currentColor" className="w-32 h-32">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                            />
                        </svg>
                    </div>
                </div>
            );

        const imageResponse = {
            id: image.id,
            token: image.token,
            imageBase64: image.imageBase64Bytes.toString('base64'),
            prompt: image.prompt,
            negativePrompt: image.negativePrompt,
            spokenText: image.spokenText,
            stylePrompt: image.stylePrompt,
            negativeStylePrompt: image.negativeStylePrompt,
            finalPrompt: image.finalPrompt,
            finalNegativePrompt: image.finalNegativePrompt,
            mood: image.mood,
            perspective: image.perspective,
            createdAt: image.createdAt,
            updatedAt: image.updatedAt,
            creator: image.creator,
            fuelsId: image.fuelsId,
            canvasId: image.canvasId,
            visionDescription: image.visionDescription,
        };

        return <div className="w-full max-w-3xl mx-auto ">{imageResponse && <ImageDetail imageData={imageResponse} showBackButton={true} isAdmin={isAdmin} isTeacher={isTeacher} showName={showName} />}</div>;
    } catch (err: any) {
        return { props: { errors: err.message } };
    }
};

export default ImageDetailPage;
