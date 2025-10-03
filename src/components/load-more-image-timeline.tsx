'use client';

import { useEffect, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { fetchImages } from '@/actions/prisma-image-handler';
import { VerticalTimeline } from 'react-vertical-timeline-component';
import Spinner from '@/ui/spinner';
import TimelineItem from './images-timeline';
import { ImageData, User } from '@/types';

export function LoadMoreImageTimeline(props: { images: ImageData[]; user: User; showName: boolean }) {
    const { images, user, showName } = props;
    const [imagesList, setImages] = useState(images ?? []);
    const [pagesLoaded, setPagesLoaded] = useState(0);
    const [noMoreImages, setNoMoreImages] = useState(false);
    const { ref, inView } = useInView();

    const loadMoreImages = async () => {
        try {
            const nextPage = pagesLoaded + 1;
            const newImages = (await fetchImages(nextPage, 12)) ?? [];
            if (newImages.length == 0) setNoMoreImages(true);
            setImages((prevImages: any) => [...prevImages, ...newImages]);
            setPagesLoaded(nextPage);
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        if (inView) {
            loadMoreImages();
        }
    }, [inView]);

    return (
        <>
            <VerticalTimeline>
                {imagesList.map((item: any) => (
                    <TimelineItem key={item.id} imageData={item} user={user} showName={showName} />
                ))}
            </VerticalTimeline>
            <div ref={ref}>{!noMoreImages && <Spinner />}</div>
        </>
    );
}
