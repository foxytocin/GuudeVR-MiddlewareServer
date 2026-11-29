import '@/styles/global.css';

import { Toaster } from 'react-hot-toast';
import { Footer, Navigation } from '@/components';
import PageCrossfade from '@/components/ui/page-crossfade';
import { Bitter, Figtree } from 'next/font/google';
import { fetchUserDataFromSession } from '@/utils/helper';
import { Viewport } from 'next';

const display = Bitter({ subsets: ['latin'], variable: '--font-display' });
const sans = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' });
const DOMAIN_BASE = process.env.DOMAIN_BASE;

export const metadata = {
    metadataBase: new URL(DOMAIN_BASE),
    title: { default: 'GuudeVR', template: '%s · GuudeVR' },
    description: 'Story-Editor für GuudeVR, die VR-Anwendung zum Sprachenlernen mit KI',
    keywords: 'guudevr, vr, virtual reality',
    alternates: {
        canonical: '/',
    },
    creator: 'Andreas Fuchs',
    publisher: 'Andreas Fuchs',
    authors: [{ name: 'Andreas Fuchs', url: 'https://anfuchs.de' }],
    openGraph: {
        title: 'GuudeVR',
        description: 'Story-Editor für GuudeVR, die VR-Anwendung zum Sprachenlernen mit KI',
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
    width: 'device-width',
    initialScale: 1,
    themeColor: '#070c18',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const user = await fetchUserDataFromSession();

    return (
        <html lang="de" data-scroll-behavior="smooth" style={{ viewTransitionName: 'root' }}>
            <body className={`${display.variable} ${sans.variable} flex min-h-[100dvh] flex-col bg-slate-50 font-sans`}>
                <a href="#inhalt" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-lg">
                    Zum Inhalt springen
                </a>
                <Navigation user={user} />
                <PageCrossfade />
                <Toaster position="bottom-center" toastOptions={{ duration: 5000 }} />
                {/* At least one screen high, so a page that is still loading starts at the top. */}
                <main id="inhalt" className="flex min-h-[100dvh] flex-1 flex-col pt-16">
                    {children}
                </main>
                <Footer />
            </body>
        </html>
    );
}
