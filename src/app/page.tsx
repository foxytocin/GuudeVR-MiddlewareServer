import { ChatBubbleLeftRightIcon, CheckCircleIcon, ComputerDesktopIcon, EyeIcon, LightBulbIcon, MicrophoneIcon, XCircleIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import DialogDemo from '@/components/landing/dialog-demo';
import HeroScene from '@/components/landing/hero-scene';
import PanoramaExplorer, { type Scenario } from '@/components/landing/panorama-explorer';
import Reveal from '@/components/ui/reveal';
import EditorPreview from '@/images/editor-preview.webp';
import { fetchUserDataFromSession } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';

// Stories with an environment and at least one dialogue step. The page works without them.
async function loadScenarios(): Promise<Scenario[]> {
    try {
        const stories = await MyPrismaClient().story.findMany({
            where: { environmentImageId: { not: null }, storyItems: { some: {} } },
            select: { id: true, token: true, title: true, subtitle: true, _count: { select: { storyItems: true } } },
            orderBy: { createdAt: 'desc' },
            take: 8,
        });
        return stories.map((s) => ({ id: s.id, token: s.token, title: s.title.trim(), subtitle: s.subtitle, steps: s._count.storyItems }));
    } catch (error) {
        console.error('Landing page: stories could not be loaded', error);
        return [];
    }
}

const partners = [
    { name: 'Hochschule Darmstadt', role: 'Sprachenzentrum und Fachbereich Media' },
    { name: 'LMU München', role: 'Institut für Deutsch als Fremdsprache' },
    { name: 'Deutsch-Uni Online', role: 'Digitale Lernplattform' },
    { name: 'g.a.s.t.', role: 'Studienvorbereitung und Testentwicklung' },
];

const heading = 'font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl';
const tile = 'relative h-full overflow-hidden rounded-3xl border border-white/10 p-6 sm:p-8';

export default async function IndexPage() {
    const [user, scenarios] = await Promise.all([fetchUserDataFromSession(), loadScenarios()]);

    return (
        <div className="-mb-12 -mt-16 bg-night-950 text-slate-300">
            {/* Hero */}
            <section className="relative isolate flex min-h-[100dvh] items-center overflow-hidden pb-16 pt-24">
                <div id="nav-sentinel" className="absolute inset-x-0 top-0 h-8" aria-hidden="true" />
                <div className="absolute inset-0 -z-10">
                    <HeroScene />
                </div>
                <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-8">
                    <div>
                        <p data-bubble-avoid="text" className="rise-in text-sm font-semibold text-sun-300">Deutsch als Fremdsprache in Virtual Reality</p>
                        <h1 data-bubble-avoid="text" className="rise-in mt-4 font-display text-[clamp(1.6rem,7.6vw,2.1rem)] font-semibold leading-[1.1] tracking-tight text-white sm:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl" style={{ '--delay': '90ms' } as React.CSSProperties}>
                            Deutsch lernen, <span className="text-sun-400">mitten im Gespräch.</span>
                        </h1>
                        <p data-bubble-avoid="text" className="rise-in mt-6 max-w-xl text-lg leading-relaxed text-slate-200" style={{ '--delay': '180ms' } as React.CSSProperties}>
                            Übe Alltagssituationen in VR mit KI-Gesprächspartnern, die zuhören, antworten und dir Rückmeldung geben.
                        </p>
                        <div className="rise-in mt-9 flex flex-wrap gap-3" style={{ '--delay': '270ms' } as React.CSSProperties}>
                            <a data-bubble-avoid="box" href={scenarios.length > 0 ? '#szenarien' : '/stories'} className="btn btn-primary btn-lg">
                                Szenarien entdecken
                            </a>
                            {!user && (
                                <Link data-bubble-avoid="box" href="/auth/signin" className="btn btn-ghost-dark btn-lg">
                                    Anmelden
                                </Link>
                            )}
                        </div>
                    </div>
                    {/* Room for the greetings where text and dialog are stacked */}
                    <div className="h-80 sm:h-64 lg:hidden" aria-hidden="true" />
                    <div className="rise-in flex justify-center lg:justify-end" style={{ '--delay': '360ms' } as React.CSSProperties}>
                        <div data-bubble-avoid="box" className="flex w-full max-w-md justify-center">
                            <DialogDemo />
                        </div>
                    </div>
                </div>
            </section>

            {/* Environments */}
            {scenarios.length > 0 && (
                <section id="szenarien" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
                    <Reveal>
                        <h2 className={heading}>Schau dich um.</h2>
                        <p className="mb-10 mt-4 max-w-2xl text-lg">Das sind Umgebungen, in denen in der VR-Brille gesprochen wird. Hier im Browser kannst du dich schon einmal umsehen: Zieh am Bild.</p>
                        <PanoramaExplorer scenarios={scenarios} />
                        <p className="mt-6">
                            <Link href="/stories" className="font-semibold text-sun-300 hover:text-sun-200">
                                Alle Stories anzeigen
                            </Link>
                        </p>
                    </Reveal>
                </section>
            )}

            {/* What learners practise */}
            <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
                <Reveal>
                    <h2 className={`${heading} max-w-3xl`}>Sprechen übt man, indem man spricht.</h2>
                    <p className="mt-4 max-w-2xl text-lg">GuudeVR ist für Meta-Quest-Brillen entwickelt. Dein Gegenüber reagiert auf das, was du wirklich sagst.</p>
                </Reveal>
                <div className="mt-12 grid gap-4 lg:grid-cols-6">
                    <Reveal className="lg:col-span-4">
                        <article className={`${tile} flex min-h-[20rem] flex-col justify-end`}>
                            <div className="absolute inset-x-0 top-0 flex h-44 items-center justify-center gap-[3px] px-4 sm:gap-2" aria-hidden="true">
                                {Array.from({ length: 36 }, (_, index) => (
                                    <span key={index} className="voice-bar w-1 flex-shrink rounded-full sm:w-1.5 bg-gradient-to-t from-sun-500 to-sun-200" style={{ height: `${28 + Math.abs(Math.sin(index * 0.55)) * 92}px`, '--delay': `${(index % 9) * -0.13}s` } as React.CSSProperties} />
                                ))}
                            </div>
                            <MicrophoneIcon className="h-8 w-8 text-sun-400" aria-hidden="true" />
                            <h3 className="mt-4 font-display text-2xl font-semibold text-white">Frei sprechen</h3>
                            <p className="mt-2 max-w-lg">Du antwortest mit deiner Stimme. Die Spracherkennung macht daraus Text, auf den die KI eingeht.</p>
                        </article>
                    </Reveal>
                    <Reveal className="lg:col-span-2" delay={120}>
                        <article className={`${tile} bg-sun-400 !text-night-900`}>
                            <ChatBubbleLeftRightIcon className="h-8 w-8" aria-hidden="true" />
                            <h3 className="mt-4 font-display text-2xl font-semibold text-night-950">Entscheidungen treffen</h3>
                            <p className="mt-2">Was du sagst, bestimmt, wie das Gespräch weitergeht.</p>
                            <div className="mt-6 space-y-2 text-sm font-semibold">
                                <p className="rounded-2xl bg-night-950 px-4 py-2.5 text-white">„Obst oder Gemüse?“</p>
                                <div className="grid grid-cols-2 gap-2 text-center">
                                    <p className="rounded-2xl bg-white/70 px-3 py-2.5">Obsttheke</p>
                                    <p className="rounded-2xl bg-white/70 px-3 py-2.5">Gemüsestand</p>
                                </div>
                            </div>
                        </article>
                    </Reveal>
                    <Reveal className="lg:col-span-3">
                        <article className={`${tile} bg-night-900`}>
                            <h3 className="font-display text-2xl font-semibold text-white">Auf deinem Niveau</h3>
                            <p className="mt-2 max-w-md">Lehrende erzeugen und prüfen Dialoge passend zum Sprachniveau.</p>
                            <ol className="mt-8 flex items-end gap-2" aria-label="Sprachniveaus A1 bis C2">
                                {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((level, index) => (
                                    <li key={level} className="flex flex-1 items-start justify-center rounded-xl pt-2 text-sm font-bold text-night-950" style={{ height: `${3 + index * 1.1}rem`, background: `color-mix(in srgb, #f5b83d ${35 + index * 13}%, #ffffff)` }}>
                                        {level}
                                    </li>
                                ))}
                            </ol>
                        </article>
                    </Reveal>
                    <Reveal className="lg:col-span-3" delay={120}>
                        <article className={`${tile} bg-gradient-to-br from-night-800 to-night-900`}>
                            <h3 className="font-display text-2xl font-semibold text-white">Rückmeldung, die weiterhilft</h3>
                            <ul className="mt-6 space-y-4">
                                <li className="flex gap-3">
                                    <CheckCircleIcon className="h-6 w-6 flex-shrink-0 text-emerald-300" aria-hidden="true" />
                                    <span>Gelungene Antworten werden bestätigt, und das Gespräch geht weiter.</span>
                                </li>
                                <li className="flex gap-3">
                                    <LightBulbIcon className="h-6 w-6 flex-shrink-0 text-sun-300" aria-hidden="true" />
                                    <span>Wer nicht weiterweiß, bekommt einen Hinweis statt der Lösung.</span>
                                </li>
                                <li className="flex gap-3">
                                    <XCircleIcon className="h-6 w-6 flex-shrink-0 text-rose-300" aria-hidden="true" />
                                    <span>Bei Fehlern erklärt die Rückmeldung kurz, was noch fehlt.</span>
                                </li>
                            </ul>
                        </article>
                    </Reveal>
                </div>
            </section>

            {/* Teachers */}
            <section className="overflow-hidden border-y border-white/10 bg-night-900">
                <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:px-8">
                    <Reveal>
                        <h2 className={heading}>Dein Unterricht, deine Szenen.</h2>
                        <p className="mt-5 max-w-lg text-lg">Mit einem Konto legst du Stories an, formulierst Aufgaben und Rückmeldungen und baust Verzweigungen. Die KI hilft beim Entwurf, du entscheidest.</p>
                        <p className="mt-3 max-w-lg text-lg">Jeden Dialogschritt kannst du direkt im Browser ausprobieren.</p>
                        <Link href="/stories" className="btn btn-primary btn-lg mt-8">
                            Story-Editor öffnen
                        </Link>
                    </Reveal>
                    <Reveal delay={120}>
                        <div className="[perspective:1600px]">
                            <Image src={EditorPreview} alt="Der Story-Editor mit nummerierten Dialogschritten und einer Verzweigung in zwei Pfade" sizes="(min-width: 1024px) 760px, 100vw" className="h-auto w-full rounded-2xl border border-white/15 shadow-2xl shadow-night-950 transition-transform duration-700 lg:[transform:rotateY(-9deg)_rotateX(2deg)] lg:hover:[transform:none]" />
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Access: the website is public, the VR application is not */}
            <section id="zugang" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-20 sm:px-6 sm:pt-28 lg:px-8">
                <Reveal>
                    <h2 className={`${heading} max-w-3xl`}>So kommst du an GuudeVR.</h2>
                    <p className="mt-5 max-w-2xl text-lg">GuudeVR ist ein Hochschulprojekt und kein öffentliches Angebot. Diese Website kann jeder ansehen, die VR-Anwendung ist nicht frei erhältlich.</p>
                </Reveal>
                <div className="mt-12 grid gap-4 md:grid-cols-2">
                    <Reveal>
                        <article className={`${tile} flex flex-col`}>
                            <ComputerDesktopIcon className="h-8 w-8 text-sun-400" aria-hidden="true" />
                            <h3 className="mt-4 font-display text-2xl font-semibold text-white">Hier im Browser</h3>
                            <ul className="mt-5 space-y-3">
                                {['Stories und ihre Umgebungen ansehen', 'Mit Konto: eigene Stories anlegen und bearbeiten', 'Mit Konto: Dialogschritte mit Mikrofon ausprobieren'].map((item) => (
                                    <li key={item} className="flex gap-3">
                                        <CheckCircleIcon className="h-6 w-6 flex-shrink-0 text-sun-300" aria-hidden="true" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-6 text-sm text-slate-400">Konten gibt es nur für Angehörige der Hochschule Darmstadt und für Projektpartner.</p>
                        </article>
                    </Reveal>
                    <Reveal delay={120}>
                        <article className={`${tile} flex flex-col !border-sun-400/60 bg-gradient-to-br from-sun-400/20 to-night-900`}>
                            <EyeIcon className="h-8 w-8 text-sun-400" aria-hidden="true" />
                            <h3 className="mt-4 font-display text-2xl font-semibold text-white">In der VR-Brille</h3>
                            <p className="mt-5">Das volle Erlebnis, mitten in der Szene und im Gespräch mit dem Avatar, gibt es nur mit einer Meta-Quest-Brille und der GuudeVR-Anwendung.</p>
                            <p className="mt-3">Die Anwendung steht intern an der Hochschule Darmstadt zur Verfügung. Außerdem kannst du sie über die Institutionen anfragen, die am Projekt mitgewirkt haben.</p>
                            <div className="mt-auto pt-6">
                                <a href="https://sprachen.h-da.de/ueber-uns/aktivitaeten/projekt-daf2l/freiraum-2023" target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">
                                    Zum Projekt an der h_da
                                </a>
                            </div>
                        </article>
                    </Reveal>
                </div>
            </section>

            {/* Project */}
            <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
                <Reveal>
                    <h2 className={`${heading} max-w-3xl`}>Entstanden im Projekt DaF2L.</h2>
                    <p className="mt-5 max-w-2xl text-lg">„Guude“ sagt man in Hessen zur Begrüßung. Gefördert wurde das Projekt im Programm Freiraum 2023 der Stiftung Innovation in der Hochschullehre.</p>
                    <ul className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                        {partners.map((partner) => (
                            <li key={partner.name} className="border-l-2 border-sun-400 pl-4">
                                <p className="font-display text-xl font-semibold text-white">{partner.name}</p>
                                <p className="mt-1 text-sm text-slate-400">{partner.role}</p>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
                        <a href="https://impact.h-da.de/virtuell-eintauchen-in-andere-sprachwelten" target="_blank" rel="noreferrer" className="font-semibold text-sun-300 hover:text-sun-200">
                            Abschlussbericht lesen
                        </a>
                        <Link href="/about" className="font-semibold text-sun-300 hover:text-sun-200">
                            Mehr über GuudeVR
                        </Link>
                    </div>
                </Reveal>
            </section>
        </div>
    );
}
