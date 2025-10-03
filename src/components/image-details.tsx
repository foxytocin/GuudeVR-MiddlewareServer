'use client';

import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { deleteImage } from '@/actions/prisma-image-handler';
import { useRouter } from 'next/navigation';
import { ImageData } from '@/types';
import { useState } from 'react';

export default function ImageDetails(props: { imageData: ImageData; showBackButton: boolean; isAdmin: boolean; isTeacher: boolean; showName: boolean }) {
    const { imageData, showBackButton, isAdmin, showName, isTeacher } = props;

    const router = useRouter();
    const [visionDescription, setVisionDescription] = useState(imageData.visionDescription);
    const [loading, setLoading] = useState(false);

    const deleteFromDatabase = async (token: string) => {
        await deleteImage(token)
            .then((res) => {
                if (res === 1) {
                    toast.success('Successfully deleted!');
                    router.push('/images');
                    router.refresh();
                }
            })
            .catch((err) => {
                toast.error('Something went wrong!');
            });
    };

    const requestImageDescriptionByVision = async (token: string) => {
        setLoading(true);

        await fetch(`/api/unity/request-image-description-by-token/${token}`)
            .then((res) => {
                if (res.ok) {
                    const description: any = res.json();
                    setVisionDescription(description);
                    toast.success('Requested successfully!');
                } else {
                    toast.error('Something went wrong!');
                }
            })
            .catch((err) => {
                toast.error('Something went wrong!');
            });

        setLoading(false);
    };

    return (
        <div>
            <ul className="mb-6">
                <li>
                    <p className="inline-block">Image Id:&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    <p className="font-light inline-block">{imageData.id}</p>
                </li>
                <li>
                    <p className="inline-block">fuels Id:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    <p className="font-light inline-block">{imageData.fuelsId}</p>
                </li>
                <li>
                    <p className="inline-block">Canvas Id:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    <p className="font-light inline-block">{imageData.canvasId}</p>
                </li>
                <li>
                    <p className="inline-block">User:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    <p className="font-light inline-block">{showName ? imageData.creator : 'Not Connected'}</p>
                </li>
                <li>
                    <p className="inline-block">Token:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    <p className="font-light inline-block">
                        <Link target="_blank" href={`/api/unity/get-image-by-token/${imageData.token}`}>
                            {imageData.token}
                        </Link>
                    </p>
                </li>
                <li>
                    <p className="inline-block">Mood:&nbsp;</p>
                    <p className="font-light inline-block">{imageData.mood}</p>
                    <p className="inline-block ml-6">Perspective:&nbsp;</p>
                    <p className="font-light inline-block">{imageData.perspective}</p>
                </li>
            </ul>
            <div className="flex justify-center">
                <img className="rounded-lg" src={`data:image/png;base64, ${imageData.imageBase64}`} alt={imageData.prompt} loading="lazy" />
            </div>
            <ul className="my-6">
                <li className="mt-4">
                    <p>Spoken Text</p>
                    <p className="font-light">{imageData?.spokenText}</p>
                </li>
                <li className="mt-4">
                    <p>Prompt</p>
                    <p className="font-light">{imageData?.prompt}</p>
                </li>
                <li className="mt-4">
                    <p>Final negative Prompt</p>
                    <p className="font-light">{imageData?.negativePrompt}</p>
                </li>
                {visionDescription && (
                    <li className="mt-4">
                        <p>Vision Description</p>
                        <p className="font-light">{visionDescription}</p>
                    </li>
                )}
            </ul>
            <div className="flex justify-center mb-20">
                {showBackButton && (
                    <button
                        type="button"
                        className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-blue-500 bg-blue-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-all hover:border-blue-700 hover:bg-blue-700 focus:ring focus:ring-blue-200 disabled:cursor-not-allowed disabled:border-blue-300 disabled:bg-blue-300"
                        onClick={() => router.back()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-backspace-fill" viewBox="0 0 16 16">
                            <path d="M15.683 3a2 2 0 0 0-2-2h-7.08a2 2 0 0 0-1.519.698L.241 7.35a1 1 0 0 0 0 1.302l4.843 5.65A2 2 0 0 0 6.603 15h7.08a2 2 0 0 0 2-2V3zM5.829 5.854a.5.5 0 1 1 .707-.708l2.147 2.147 2.146-2.147a.5.5 0 1 1 .707.708L9.39 8l2.146 2.146a.5.5 0 0 1-.707.708L8.683 8.707l-2.147 2.147a.5.5 0 0 1-.707-.708L7.976 8 5.829 5.854z" />
                        </svg>
                        Back
                    </button>
                )}
                {(isAdmin || isTeacher) && (
                    <>
                        <button
                            type="button"
                            onClick={() => deleteFromDatabase(imageData.token)}
                            className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-all hover:border-red-700 hover:bg-red-700 focus:ring focus:ring-red-200 disabled:cursor-not-allowed disabled:border-red-300 disabled:bg-red-300"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" className="h-4 w-4">
                                <path
                                    fill="currentColor"
                                    d="M13.5 6.5V7h5v-.5a2.5 2.5 0 0 0-5 0Zm-2 .5v-.5a4.5 4.5 0 1 1 9 0V7H28a1 1 0 1 1 0 2h-1.508L24.6 25.568A5 5 0 0 1 19.63 30h-7.26a5 5 0 0 1-4.97-4.432L5.508 9H4a1 1 0 0 1 0-2h7.5Zm2.5 6.5a1 1 0 1 0-2 0v10a1 1 0 1 0 2 0v-10Zm5-1a1 1 0 0 0-1 1v10a1 1 0 1 0 2 0v-10a1 1 0 0 0-1-1Z"
                                />
                            </svg>
                            Delete
                        </button>
                        {!visionDescription && !loading && (
                            <button
                                type="button"
                                onClick={() => requestImageDescriptionByVision(imageData.token)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500 bg-orange-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-all hover:border-orange-700 hover:bg-orange-700 focus:ring focus:ring-orange-200 disabled:cursor-not-allowed disabled:border-orange-300 disabled:bg-orange-300"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-eye-fill" viewBox="0 0 16 16">
                                    <path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0" />
                                    <path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8m8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7" />
                                </svg>
                                Vision
                            </button>
                        )}
                        {!visionDescription && loading && (
                            <button
                                type="button"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500 bg-orange-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-all hover:border-orange-700 hover:bg-orange-700 focus:ring focus:ring-orange-200 disabled:cursor-not-allowed disabled:border-orange-300 disabled:bg-orange-300"
                                disabled
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-cloud-download" viewBox="0 0 16 16">
                                    <path d="M4.406 1.342A5.53 5.53 0 0 1 8 0c2.69 0 4.923 2 5.166 4.579C14.758 4.804 16 6.137 16 7.773 16 9.569 14.502 11 12.687 11H10a.5.5 0 0 1 0-1h2.688C13.979 10 15 8.988 15 7.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 2.825 10.328 1 8 1a4.53 4.53 0 0 0-2.941 1.1c-.757.652-1.153 1.438-1.153 2.055v.448l-.445.049C2.064 4.805 1 5.952 1 7.318 1 8.785 2.23 10 3.781 10H6a.5.5 0 0 1 0 1H3.781C1.708 11 0 9.366 0 7.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383" />
                                    <path d="M7.646 15.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 14.293V5.5a.5.5 0 0 0-1 0v8.793l-2.146-2.147a.5.5 0 0 0-.708.708z" />
                                </svg>
                                <div className="animate-pulse">Loading...</div>
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
