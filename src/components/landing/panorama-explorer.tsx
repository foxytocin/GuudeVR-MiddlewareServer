'use client';

import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export type Scenario = { id: number; token: string; title: string; subtitle: string; steps: number };

// Look around the real environments learners see in the headset. Panoramas wrap horizontally.
export default function PanoramaExplorer({ scenarios }: { scenarios: Scenario[] }) {
    const [activeId, setActiveId] = useState(scenarios[0]?.id);
    const view = useRef<HTMLDivElement>(null);
    const offset = useRef(0);
    const drag = useRef<{ x: number; start: number } | null>(null);
    const idle = useRef(true);
    const active = scenarios.find((s) => s.id === activeId) ?? scenarios[0];

    const look = (value: number) => {
        offset.current = value;
        if (view.current) view.current.style.backgroundPositionX = `${value}px`;
    };

    // Slow turn until the visitor takes over, only while the panorama is on screen.
    useEffect(() => {
        const element = view.current;
        if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let frame = 0;
        let last = 0;
        const turn = (time: number) => {
            if (last && idle.current && !drag.current) look(offset.current - (time - last) * 0.018);
            last = time;
            frame = requestAnimationFrame(turn);
        };
        const observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            last = 0;
            if (entry.isIntersecting) frame = requestAnimationFrame(turn);
        });
        observer.observe(element);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, []);

    const step = (direction: number) => {
        idle.current = false;
        look(offset.current + direction * 160);
    };

    if (!active) return null;

    return (
        <div>
            <div className="relative overflow-hidden rounded-3xl bg-night-800 shadow-2xl shadow-night-950/50">
                <div
                    ref={view}
                    role="img"
                    aria-label={`360-Grad-Umgebung der Story ${active.title}. Mit den Pfeiltasten umsehen.`}
                    tabIndex={0}
                    className="h-[22rem] cursor-grab touch-pan-y select-none bg-center bg-repeat-x outline-none transition-[background-image] duration-500 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun-400 active:cursor-grabbing sm:h-[32rem]"
                    style={{ backgroundImage: `url(/api/stories/${active.id}/environment-preview?width=2048&loop=1)`, backgroundSize: 'auto 118%' }}
                    onPointerDown={(event) => {
                        idle.current = false;
                        drag.current = { x: event.clientX, start: offset.current };
                        event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                        if (drag.current) look(drag.current.start + (event.clientX - drag.current.x) * 1.4);
                    }}
                    onPointerUp={() => (drag.current = null)}
                    onPointerCancel={() => (drag.current = null)}
                    onKeyDown={(event) => {
                        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                        event.preventDefault();
                        step(event.key === 'ArrowLeft' ? 1 : -1);
                    }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-4 bg-gradient-to-t from-night-950/95 via-night-950/60 to-transparent p-5 pt-24 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                    <div className="min-w-0 text-white">
                        <h3 className="font-display text-2xl font-semibold sm:text-3xl">{active.title}</h3>
                        <p className="mt-1 max-w-xl text-sm text-slate-200 sm:text-base">{active.subtitle}</p>
                    </div>
                    <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => step(1)} className="btn btn-ghost-dark h-11 w-11 !p-0" aria-label="Nach links umsehen">
                            <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => step(-1)} className="btn btn-ghost-dark h-11 w-11 !p-0" aria-label="Nach rechts umsehen">
                            <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <Link href={`/stories/${active.token}`} className="btn btn-primary h-11">
                            Dialog ansehen
                            <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </div>

            <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                {scenarios.map((scenario) => (
                    <li key={scenario.id} className="snap-start">
                        <button
                            type="button"
                            onClick={() => {
                                idle.current = true;
                                setActiveId(scenario.id);
                            }}
                            aria-pressed={scenario.id === active.id}
                            className={`flex w-56 cursor-pointer items-center gap-3 rounded-2xl border p-2 pr-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300 active:translate-y-px ${scenario.id === active.id ? 'border-sun-400 bg-white/10' : 'border-white/10 hover:border-white/40 hover:bg-white/5'}`}
                        >
                            <img src={`/api/stories/${scenario.id}/logo-image?fmt=webp&max=112&q=80`} alt="" loading="lazy" className="h-14 w-14 flex-shrink-0 rounded-xl bg-night-700 object-cover" />
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-white">{scenario.title}</span>
                                <span className="block text-xs text-slate-300">
                                    {scenario.steps === 1 ? '1 Dialogschritt' : `${scenario.steps} Dialogschritte`}
                                </span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
