import Image from 'next/image';
import Link from 'next/link';
import BackgroundImage from '@/images/background.jpeg';
import { fetchUserDataFromSession } from '@/utils/helper';

export default async function IndexPage() {
    const user = await fetchUserDataFromSession();

    return (
        <div className="relative -mb-12 flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-16">
            <Image className="-z-10 object-cover" src={BackgroundImage} alt="" fill sizes="100vw" priority />
            <div className="w-full max-w-2xl rounded-2xl bg-white/95 p-6 text-center shadow-2xl sm:p-10">
                <h1 className="page-title">Willkommen zu GuudeVR</h1>
                <p className="mt-3 text-lg text-slate-700" style={{ textWrap: 'balance' }}>
                    VR-gestützte Lernszenarien zum Sprachtraining basierend auf generativer KI
                </p>
                <p className="mx-auto mt-4 max-w-lg text-sm text-slate-600">Lehrende gestalten hier die Dialoge, die Lernende anschließend in der VR-Brille mit virtuellen Gesprächspartnern üben.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link href="/stories" className="btn btn-primary">
                        Stories ansehen
                    </Link>
                    {user ? (
                        <Link href="/about" className="btn btn-secondary">
                            Über GuudeVR
                        </Link>
                    ) : (
                        <Link href="/auth/signin" className="btn btn-secondary">
                            Als Lehrende anmelden
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
