'use client';

import { useEffect, useState } from 'react';
import ImageFullscreen from '@/components/image-fullscreen';
import { ImageData } from '@/types';

const SlideShowPage = ({ imageList }: any) => {
    const [imageDataOne, setImageOneData] = useState<ImageData>();
    const [imageDataTwo, setImageTwoData] = useState<ImageData>();
    const [imageOne, setImageOneAsTarget] = useState(true);
    const [showFullscreen, setShowFullscreen] = useState(false);
    const [imageOneOnFront, setImageOneOnFront] = useState(true);
    const [imageIndex, setImageIndex] = useState(0);

    const ToggleFullscreenMode = async () => {
        setShowFullscreen(!showFullscreen);
    };

    const GenerateNewImage = (index: number) => {
        const result = imageList[index];

        if (imageOne) {
            setImageOneData(result);
            setImageOneOnFront(true);
        } else {
            setImageTwoData(result);
            setImageOneOnFront(false);
        }

        setImageOneAsTarget(!imageOne);
    };

    useEffect(() => {
        if (!imageList || imageList.length == 0) return;

        const interval = setInterval(() => {
            GenerateNewImage(imageIndex % imageList.length);
            setImageIndex((prevCount) => prevCount + 1);
        }, 5 * 1000);

        return () => {
            clearInterval(interval);
        };
    }, [imageList, GenerateNewImage]);

    return (
        <div className="w-full max-w-3xl mx-auto">
            <div className={showFullscreen ? '' : 'relative mb-8 heiht-screen-width'}>
                <div className={showFullscreen ? 'absolute top-0 left-0 bg-white w-screen min-h-screen z-10' : ''}></div>
                {showFullscreen && (
                    <div className="absolute top-10 left-10 z-30 w-auto mx-auto">
                        <h1 className="bg-white shadow-xl -rotate-2 px-8 py-6 text-sm sm:text-xl md:text-2xl lg:text-3xl text-black text-center">
                            Welcome to the Imaginarium
                            <br />
                            <br />
                            Immersive Spaces for Creativity:
                            <br /> Smart Working Environments
                        </h1>
                    </div>
                )}
                <ImageFullscreen item={imageDataOne} showDetails={false} showFullscreen={showFullscreen} toggleFullscreenMode={ToggleFullscreenMode} imageOnFront={imageOneOnFront}></ImageFullscreen>
                <ImageFullscreen item={imageDataTwo} showDetails={false} showFullscreen={showFullscreen} toggleFullscreenMode={ToggleFullscreenMode} imageOnFront={!imageOneOnFront}></ImageFullscreen>
            </div>
        </div>
    );
};

export default SlideShowPage;
