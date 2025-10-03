'use client';

import { toast } from 'react-hot-toast';
import { deleteImage } from '@/actions/prisma-image-handler';
import { useRouter } from 'next/navigation';
import { ImageData } from '@/types';
import { addImageToLesson } from '@/actions/prisma-lesson-handler';

export default function ImageDetailsAddLesson(props: { imageData: ImageData; showBackButton: boolean; isAdmin: boolean; isTeacher: boolean; showName: boolean; lessonId: number }) {
    const router = useRouter();
    const { imageData, showBackButton, isAdmin, isTeacher, showName, lessonId } = props;

    const deleteFromDatabase = async (token: string) => {
        await deleteImage(token)
            .then((res) => {
                if (res === 1) {
                    toast.success('Successfully deleted!');
                    router.push(`/lesson/${lessonId}`);
                    router.refresh();
                }
            })
            .catch((err) => {
                toast.error('Something went wrong!');
            });
    };

    const addImageToLessonHandler = async (lessonId: number, imageId: number) => {
        await addImageToLesson(lessonId, imageId)
            .then((res) => {
                if (res) {
                    toast.success('Successfully deleted!');
                    router.push(`/lesson/${lessonId}`);
                    router.refresh();
                }
            })
            .catch((err) => {
                toast.error('Something went wrong!');
            });
    };

    return (
        <div>
            <div className="flex justify-center mb-2 gap-1.5 w-full">
                {showBackButton && (
                    <button
                        type="button"
                        className="inline-flex rounded-lg border border-blue-500 bg-blue-500 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-all hover:border-blue-700 hover:bg-blue-700 focus:ring focus:ring-blue-200 disabled:cursor-not-allowed disabled:border-blue-300 disabled:bg-blue-300"
                        onClick={() => router.back()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-backspace-fill" viewBox="0 0 16 16">
                            <path d="M15.683 3a2 2 0 0 0-2-2h-7.08a2 2 0 0 0-1.519.698L.241 7.35a1 1 0 0 0 0 1.302l4.843 5.65A2 2 0 0 0 6.603 15h7.08a2 2 0 0 0 2-2V3zM5.829 5.854a.5.5 0 1 1 .707-.708l2.147 2.147 2.146-2.147a.5.5 0 1 1 .707.708L9.39 8l2.146 2.146a.5.5 0 0 1-.707.708L8.683 8.707l-2.147 2.147a.5.5 0 0 1-.707-.708L7.976 8 5.829 5.854z" />
                        </svg>
                        Back
                    </button>
                )}
                {(isAdmin || isTeacher) && (
                    <button
                        type="button"
                        onClick={() => deleteFromDatabase(imageData.token)}
                        className="inline-flex rounded-lg border border-red-500 bg-red-500 px-5 py-2.5 text-base font-medium text-white shadow-sm transition-all hover:border-red-700 hover:bg-red-700 focus:ring focus:ring-red-200 disabled:cursor-not-allowed disabled:border-red-300 disabled:bg-red-300"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" className="h-5 w-4 mr-1">
                            <path
                                fill="currentColor"
                                d="M13.5 6.5V7h5v-.5a2.5 2.5 0 0 0-5 0Zm-2 .5v-.5a4.5 4.5 0 1 1 9 0V7H28a1 1 0 1 1 0 2h-1.508L24.6 25.568A5 5 0 0 1 19.63 30h-7.26a5 5 0 0 1-4.97-4.432L5.508 9H4a1 1 0 0 1 0-2h7.5Zm2.5 6.5a1 1 0 1 0-2 0v10a1 1 0 1 0 2 0v-10Zm5-1a1 1 0 0 0-1 1v10a1 1 0 1 0 2 0v-10a1 1 0 0 0-1-1Z"
                            />
                        </svg>
                        Delete
                    </button>
                )}
                {lessonId != -1 && (
                    <button
                        type="button"
                        onClick={() => addImageToLessonHandler(lessonId, imageData.id)}
                        className="inline-flex rounded-lg border border-green-500 bg-green-500 px-5 py-2.5 text-base font-medium text-white shadow-sm transition-all hover:border-green-700 hover:bg-green-700 focus:ring focus:ring-red-200 disabled:cursor-not-allowed disabled:border-green-300 disabled:bg-green-300"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-1">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                            />
                        </svg>
                        Save to Lesson
                    </button>
                )}
            </div>
            <div className="flex w-full justify-center mb-20">
                <img className="rounded-lg" src={`data:image/png;base64, ${imageData.imageBase64}`} alt={imageData.prompt} loading="lazy" />
            </div>
        </div>
    );
}
