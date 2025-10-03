'use client';

import { useState } from 'react';
import { MiddlewareServerRequest, ImageData } from '@/types';
import Spinner from '@/ui/spinner';
import ImageDetailsAddLesson from '@/components/image-details-addlesson';

const RequestImageForSessionForm = ({ params }: { params: { id: number } }) => {
    const lessonId: number = parseInt(params?.id.toString());

    const [prompt, setPrompt] = useState('');
    const [imageData, setImageData] = useState<ImageData>();
    const [requestImage, setRequestImage] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);

    const handleSubmit = async (event: any) => {
        event.preventDefault();

        if (prompt.length == 0) return;

        setImageLoaded(false);
        setRequestImage(true);

        const data: MiddlewareServerRequest = {
            language: 'German',
            creator: 'Web',
            canvasId: 'undefined',
            playerNetId: 'undefined',
            fuelsId: 'ONLINE',
            prompt: prompt,
            spokenText: prompt,
            negativePrompt: '',
            stylePrompt: '',
            negativeStylePrompt: '',
            finalPrompt: '',
            finalNegativePrompt: '',
        };

        try {
            await fetch('/api/unity/request-new-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            })
                .then(async (res) => {
                    if (res != null) {
                        const json = await res.json();
                        const responseImage = await fetch(`/api/unity/get-image-by-token/${json.token}`);
                        const dataImage = await responseImage.json();

                        setImageData(dataImage);
                        setRequestImage(false);
                        setImageLoaded(true);
                    } else {
                        setRequestImage(false);
                        setImageLoaded(false);
                    }
                })
                .catch((err) => {
                    console.log('error on response');
                    setRequestImage(false);
                    setImageLoaded(false);
                });
        } catch (err) {}
    };

    return (
        <div className="w-full max-w-3xl mx-auto">
            {!imageLoaded && (
                <form onSubmit={handleSubmit} className="mb-14">
                    <label htmlFor="prompt" className="block text-gray-700 text-sm font-bold mb-2">
                        Stable Diffusion Prompt:
                    </label>
                    <div className="mb-4">
                        <input
                            disabled={requestImage}
                            autoFocus
                            type="text"
                            id="prompt"
                            name="prompt"
                            value={prompt}
                            onChange={(event) => setPrompt(event.target.value)}
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                        />
                    </div>
                    {prompt.length > 0 && (
                        <button disabled={requestImage} type="submit" className="float-right bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:bg-red-500">
                            {requestImage ? 'Loading...' : 'Generate'}
                        </button>
                    )}
                </form>
            )}
            {requestImage && <Spinner />}
            {imageLoaded && <ImageDetailsAddLesson imageData={imageData} showBackButton={false} isAdmin={true} isTeacher={true} showName={false} lessonId={lessonId}></ImageDetailsAddLesson>}
        </div>
    );
};

export default RequestImageForSessionForm;
