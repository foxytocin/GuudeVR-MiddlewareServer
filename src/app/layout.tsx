import '@/styles/global.css';

import { Toaster } from 'react-hot-toast';
import { Footer, Navigation } from '@/components';
import { Bitter } from 'next/font/google';
import { fetchUserDataFromSession } from '@/utils/helper';
import { Viewport } from 'next';

const inter = Bitter({ subsets: ['latin'] });
const DOMAIN_BASE = process.env.DOMAIN_BASE;

export const metadata = {
    metadataBase: new URL(DOMAIN_BASE),
    title: 'GuudeVR',
    description: 'Middleware Server',
    keywords: 'guudevr, vr, virtual reality',
    alternates: {
        canonical: '/',
    },
    creator: 'Andreas Fuchs',
    publisher: 'Andreas Fuchs',
    authors: [{ name: 'Andreas Fuchs', url: 'https://anfuchs.de' }],
    openGraph: {
        title: 'GuudeVR',
        description: 'MiddlewareServer',
        // url: data.url,
        siteName: 'GuudeVR',
        locale: 'de_DE',
        type: 'article',
        publishedTime: new Date(),
        authors: ['Andreas Fuchs'],
    },
    twitter: {
        site: '@incrediblefox',
    },
    robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    // icons: {
    //     icon: '/icons/android-chrome-512x512.png',
    //     shortcut: '/icons/android-chrome-512x512.png',
    //     apple: '/icons/apple-touch-icon.png',
    // },
};

export const viewport: Viewport = {
    themeColor: 'rgb(var(--background-start-rgb)',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const production = process.env.NEXT_PUBLIC_PRODUCTION_SERVER === 'true';
    const user = await fetchUserDataFromSession();

    return (
        <html lang="de">
            <body className={inter.className}>
                <Navigation user={user} />
                <Toaster />
                <main className={production ? 'main-wrapper p-6 mt-14' : 'main-wrapper p-6 mt-20'}>{children}</main>
                <Footer />
            </body>
        </html>
    );
}
