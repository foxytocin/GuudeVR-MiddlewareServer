import { ImageData } from '@/types';

type Props = {
    item: ImageData;
    showDetails: boolean;
    showFullscreen: boolean;
    toggleFullscreenMode: () => void;
    imageOnFront: boolean;
};

export default function ImageFullscreen({ item: image, showDetails: showDetails, showFullscreen: showFullscreen, toggleFullscreenMode: ToggleFullscreenMode, imageOnFront: imageOnFront }: Props) {
    return (
        <div>
            {showDetails && (
                <div className={imageOnFront ? '' : 'hidden'}>
                    {/* <ul className="my-6">
                        <li>
                            <p className="inline-block">Mood:&nbsp;</p>
                            <p className="font-light inline-block">{image.mood}</p>
                            <p className="inline-block ml-6">Perspective:&nbsp;</p>
                            <p className="font-light inline-block">{image.perspective}</p>
                        </li>
                    </ul> */}
                    <ul className="my-6">
                        <li className="mt-4">
                            <p>Spoken Text</p>
                            <p className="font-light">{image?.spokenText}</p>
                        </li>
                        <li className="mt-4">
                            <p>Prompt</p>
                            <p className="font-light">{image?.prompt}</p>
                        </li>
                        <li className="mt-4">
                            <p>Final negative Prompt</p>
                            <p className="font-light">{image?.negativePrompt}</p>
                        </li>
                    </ul>
                </div>
            )}
            <div className="flex justify-center">
                <img
                    onClick={() => ToggleFullscreenMode()}
                    className={
                        showFullscreen
                            ? `${imageOnFront ? 'transition-opacity ease-in duration-1000 opacity-100' : 'transition-opacity ease-in duration-1000 opacity-0'} absolute overflow-visible top-0 object-cover h-full cursor-pointer z-20`
                            : `${imageOnFront ? 'transition-opacity ease-in duration-1000 opacity-100' : 'transition-opacity ease-in duration-1000 opacity-0'} rounded-lg cursor-pointer absolute z-0`
                    }
                    src={`data:image/png;base64, ${image?.imageBase64 ?? 'R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}`}
                    alt={image?.prompt}
                    loading="lazy"
                />
            </div>
        </div>
    );
}
