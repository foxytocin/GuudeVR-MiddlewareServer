'use client';

import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { fetchImages } from '@/actions/prisma-image-handler';
import { ImageGrid } from './images-grid';
import Spinner from '@/ui/spinner';
import { delay } from '@/utils/delay';

export function LoadMoreImageGrid({ imageList }: any) {
    const [images, setImages] = useState(imageList);
    const [pagesLoaded, setPagesLoaded] = useState(0);
    const [noMoreImages, setNoMoreImages] = useState(false);
    const { ref, inView } = useInView();

    const loadMoreImages = async () => {
        try {
            const nextPage = pagesLoaded + 1;
            const newImages = (await fetchImages(nextPage, 24)) ?? [];
            if (newImages.length == 0) {
                setNoMoreImages(true);
                return;
            }
            setImages((prevImages: any) => [...prevImages, ...newImages]);
            setPagesLoaded(nextPage);
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        if (inView) loadMoreImages();
    }, [inView]);

    return (
        <>
            <div className="grid gap-2 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                <ImageGrid images={images} />
            </div>
            <div ref={ref}>{!noMoreImages && <Spinner />}</div>
        </>
    );
}
