'use client';

import { PhotoIcon } from '@heroicons/react/24/outline';
import { VerticalTimelineElement } from 'react-vertical-timeline-component';
import Link from 'next/link';
import { useInView } from 'react-intersection-observer';
import colorMapper from '@/utils/colorMapper';
import { User, ImageData } from '@/types';

function shortenString(str: string) {
    let words = str.split(' ');
    if (words.length > 50) {
        words = words.slice(0, 50);
        return words.join(' ') + '...';
    } else {
        return str;
    }
}

export default function ListItem(props: { imageData: ImageData; user: User; showName: boolean }) {
    const { ref, inView } = useInView({
        threshold: 0,
    });

    const { imageData, user, showName } = props;

    return (
        <VerticalTimelineElement
            id={imageData.token}
            className="vertical-timeline-element--work"
            date={new Date(imageData.updatedAt).toLocaleDateString('de-DE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            iconStyle={{ background: `${colorMapper(imageData.creator)}`, color: '#fff' }}
            icon={<PhotoIcon />}
            visible={inView}
        >
            <div className="flex">
                <div className="w-2/5">
                    <Link href={`/image-details/${imageData.token}`}>
                        <img className="rounded-lg" src={`data:image/png;base64, ${imageData.imageBase64}`} alt={imageData.prompt} loading="lazy" />
                    </Link>
                </div>
                <div className="w-3/5 ml-6">
                    <h3 className="vertical-timeline-element-title">{showName ? imageData.creator : 'Not connected'}</h3>
                    <h4 className="hidden md:flex vertical-timeline-element-subtitle">
                        <Link target="_blank font" href={`/api/unity/get-image-by-token/${imageData.token}`}>
                            {imageData.token}
                        </Link>
                    </h4>
                    <p className="font-fine">{shortenString(imageData.spokenText)}</p>
                </div>
            </div>
            <div ref={ref}></div>
        </VerticalTimelineElement>
    );
}
