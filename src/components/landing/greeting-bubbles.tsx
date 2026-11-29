'use client';

import { useEffect, useRef } from 'react';

// Greetings from across the German-speaking region. The order is the priority on small screens.
// "Guude" from Hessen gave the project its name, so it comes first.
const greetings: [string, string][] = [
    ['Guude!', 'Hessen'],
    ['Moin!', 'Norddeutschland'],
    ['Servus!', 'Bayern'],
    ['Grüß Gott!', 'Österreich'],
    ['Grüezi!', 'Schweiz'],
    ['Tach!', 'Ruhrgebiet'],
    ['Guten Tag!', 'Hochdeutsch'],
    ['Salli!', 'Baden'],
    ['Glück auf!', 'Erzgebirge'],
    ['Moien!', 'Luxemburg'],
    ['Grüß Gottle!', 'Schwaben'],
    ['Ei Gude, wie?', 'Frankfurt'],
    ['Hoi!', 'Liechtenstein'],
    ['Griaß di!', 'Oberbayern'],
    ['Tach zesamme!', 'Köln'],
    ['Moin moin!', 'Hamburg'],
    ['Servas!', 'Wien'],
    ['Salü!', 'Saarland'],
    ['Grüessech!', 'Bern'],
    ['Goden Dag!', 'Plattdeutsch'],
    ['Griaß enk!', 'Tirol'],
    ['Unn?', 'Pfalz'],
    ['Gudn Daach!', 'Sachsen'],
    ['Hallo!', 'überall'],
];

type Rect = { left: number; top: number; right: number; bottom: number };

const overlaps = (a: Rect, b: Rect, gap: number) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
const between = (min: number, max: number) => min + Math.random() * (max - min);

const tailHeight = 11;
const popOut = 420;

// Speech bubbles pop up in the free space of the hero, drift for a while, burst and reappear elsewhere.
export default function GreetingBubbles() {
    const layer = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = layer.current;
        const section = container?.closest('section');
        if (!container || !section) return;

        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const elements = [...container.children] as HTMLElement[];
        const shown = new Map<HTMLElement, Rect>();
        const timers = new Set<number>();
        let waiting: HTMLElement[] = [];
        let visible = true;
        let width = 0;

        const later = (action: () => void, delay: number) => {
            const timer = window.setTimeout(() => {
                timers.delete(timer);
                action();
            }, delay);
            timers.add(timer);
        };

        // Areas the bubbles must leave free. Text is measured line by line, so gaps next to short lines can be used.
        const blockedAreas = (origin: DOMRect): Rect[] =>
            [...section.querySelectorAll<HTMLElement>('[data-bubble-avoid]')].flatMap((element) => {
                let rects: DOMRect[] = [element.getBoundingClientRect()];
                if (element.dataset.bubbleAvoid === 'text') {
                    const range = document.createRange();
                    range.selectNodeContents(element);
                    rects = [...range.getClientRects()];
                }
                return rects.map((r) => ({ left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top }));
            });

        // A random free place for the bubble, preferably away from the one that just burst.
        const findSpot = (element: HTMLElement, avoid?: Rect): Rect | null => {
            const origin = container.getBoundingClientRect();
            const w = element.offsetWidth;
            const h = element.offsetHeight + tailHeight;
            const blocked = [...blockedAreas(origin), ...shown.values()];
            const free: Rect[] = [];
            for (let top = 88; top + h <= origin.height - 18; top += 16) {
                for (let left = 16; left + w <= origin.width - 16; left += 20) {
                    const rect = { left, top, right: left + w, bottom: top + h };
                    if (!blocked.some((other) => overlaps(rect, other, 20))) free.push(rect);
                }
            }
            const elsewhere = avoid ? free.filter((r) => Math.hypot(r.left - avoid.left, r.top - avoid.top) > 220) : free;
            const choice = elsewhere.length > 0 ? elsewhere : free;
            return choice[Math.floor(Math.random() * choice.length)] ?? null;
        };

        const place = (element: HTMLElement, rect: Rect, state: 'in' | 'still') => {
            element.style.left = `${rect.left}px`;
            element.style.top = `${rect.top}px`;
            element.style.setProperty('--duration', `${between(3.2, 5.4).toFixed(2)}s`);
            element.style.setProperty('--delay', `${(-between(0, 5)).toFixed(2)}s`);
            element.dataset.tail = Math.random() < 0.5 ? 'left' : 'right';
            element.dataset.tone = Math.random() < 0.25 ? 'sun' : 'light';
            element.dataset.state = state;
            shown.set(element, rect);
        };

        // Shows the next greeting; each one gets its turn before any repeats.
        const popUp = (avoid?: Rect) => {
            if (!visible || document.hidden) return later(() => popUp(avoid), 800);
            const element = waiting.shift();
            if (!element) return;
            const rect = findSpot(element, avoid);
            if (!rect) {
                waiting.push(element);
                return later(() => popUp(avoid), 900);
            }
            place(element, rect, 'in');
            later(() => {
                element.dataset.state = 'out';
                later(() => {
                    delete element.dataset.state;
                    shown.delete(element);
                    waiting.push(element);
                    later(() => popUp(rect), between(150, 900));
                }, popOut);
            }, between(4200, 8500));
        };

        const reset = () => {
            timers.forEach((timer) => window.clearTimeout(timer));
            timers.clear();
            shown.clear();
            elements.forEach((element) => delete element.dataset.state);
            width = container.getBoundingClientRect().width;
            // "Guude" opens the show, the others follow in random order.
            waiting = [elements[0], ...elements.slice(1).sort(() => Math.random() - 0.5)];

            if (still) {
                // Without motion the greetings simply stand there, as many as fit.
                waiting.forEach((element) => {
                    const rect = findSpot(element);
                    if (rect) place(element, rect, 'still');
                });
                return;
            }
            const atOnce = width >= 1280 ? 11 : width >= 1024 ? 8 : 5;
            for (let i = 0; i < atOnce; i++) later(() => popUp(), i * 260);
        };

        // Wait until the entrance animation of the text is over before measuring the free space.
        const start = window.setTimeout(reset, still ? 50 : 1300);
        const resize = new ResizeObserver(() => {
            if (width && Math.abs(container.getBoundingClientRect().width - width) > 1) reset();
        });
        resize.observe(container);
        const seen = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
        });
        seen.observe(section);

        return () => {
            window.clearTimeout(start);
            timers.forEach((timer) => window.clearTimeout(timer));
            resize.disconnect();
            seen.disconnect();
        };
    }, []);

    return (
        <>
            <p className="sr-only">Begrüßungen aus dem deutschsprachigen Raum: {greetings.map(([text, region]) => `${text} (${region})`).join(', ')}</p>
            <div ref={layer} className="pointer-events-none absolute inset-0" aria-hidden="true">
                {greetings.map(([text, region]) => (
                    <span key={text} className="greeting">
                        <span className="greeting-pop">
                            <span className="greeting-bubble">
                                <span className="font-display text-sm font-semibold sm:text-base">{text}</span>
                                <span className="greeting-region text-[10px] sm:text-[11px]">{region}</span>
                            </span>
                        </span>
                    </span>
                ))}
            </div>
        </>
    );
}
