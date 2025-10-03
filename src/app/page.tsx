import Image from 'next/image';
import ImaginariumImage from '@/images/background.jpeg';

export default function IndexPage() {
    return (
        <>
            <div className="pt-8 flex justify-center w-auto mx-auto">
                <h1 className="bg-white shadow-xl -rotate-2 -z-10 px-8 py-6 text-sm sm:text-xl md:text-2xl lg:text-3xl text-black mt-6 text-center max-w-2xl">
                    Willkommen zu GuudeVR
                    <br />
                    <br />
                    VR-gestützte Lernszenarien zum Sprachtraining basierend auf generativer KI
                </h1>
            </div>
            <div className="absolute top-12 left-0 right-0 -z-20">
                <Image className="object-cover min-w-screen min-h-screen" src={ImaginariumImage} alt="GuudeVR" />
            </div>
        </>
    );
}
