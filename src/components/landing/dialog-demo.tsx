'use client';

import { ArrowPathIcon, ChatBubbleOvalLeftEllipsisIcon, SpeakerWaveIcon } from '@heroicons/react/24/solid';
import { useEffect, useRef, useState } from 'react';

// Condensed from the story "Einkaufen": one decision with two paths.
// The speech files were generated once with the text-to-speech service of the app, so nothing is requested from an AI here.
const question = { text: 'Möchten Sie zuerst Obst oder lieber Gemüse einkaufen?', audio: '/audio/landing/frage.mp3' };
const choices = [
    { answer: 'Zuerst Obst, bitte.', reply: { text: 'Gern. Welche Obstsorten möchten Sie kaufen?', audio: '/audio/landing/antwort-obst.mp3' } },
    { answer: 'Lieber Gemüse.', reply: { text: 'Gern. Welche Gemüsesorten möchten Sie kaufen?', audio: '/audio/landing/antwort-gemuese.mp3' } },
];

function VoiceBars({ active }: { active: boolean }) {
    return (
        <span className="flex h-5 items-center gap-0.5" aria-hidden="true">
            {[0, 0.35, 0.1, 0.55, 0.2, 0.45, 0.05].map((delay, index) => (
                <span key={index} className={`w-1 rounded-full bg-sun-400 ${active ? 'voice-bar h-5' : 'h-1.5'}`} style={{ '--delay': `${delay}s` } as React.CSSProperties} />
            ))}
        </span>
    );
}

export default function DialogDemo() {
    const [selected, setSelected] = useState<number | null>(null);
    const [thinking, setThinking] = useState(false);
    // File that is playing right now, to show it on the matching bubble.
    const [playing, setPlaying] = useState<string | null>(null);
    const player = useRef<HTMLAudioElement | null>(null);
    const timer = useRef<number>(0);

    useEffect(
        () => () => {
            player.current?.pause();
            window.clearTimeout(timer.current);
        },
        [],
    );

    function stop() {
        player.current?.pause();
        setPlaying(null);
    }

    function play(source: string) {
        stop();
        const audio = player.current ?? new Audio();
        player.current = audio;
        audio.src = source;
        audio.onended = () => setPlaying(null);
        setPlaying(source);
        // Browsers may block playback that does not follow a click directly. The bubble then still offers its button.
        audio.play().catch(() => setPlaying(null));
    }

    function choose(index: number) {
        window.clearTimeout(timer.current);
        stop();
        setSelected(index);
        setThinking(true);
        timer.current = window.setTimeout(() => {
            setThinking(false);
            play(choices[index].reply.audio);
        }, 600);
    }

    function restart() {
        window.clearTimeout(timer.current);
        stop();
        setSelected(null);
        setThinking(false);
    }

    const avatarBubble = (line: { text: string; audio: string }, className = '') => (
        <div className={`flex max-w-[92%] items-end gap-2 self-start ${className}`}>
            <p className="rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[15px] leading-snug text-night-950">{line.text}</p>
            <button type="button" onClick={() => play(line.audio)} aria-label={`Anhören: ${line.text}`} className={`flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300 ${playing === line.audio ? 'border-sun-400 bg-sun-400 text-night-950' : 'border-white/30 text-sun-300 hover:border-sun-300 hover:bg-white/10'}`}>
                <SpeakerWaveIcon className="h-4 w-4" aria-hidden="true" />
            </button>
        </div>
    );

    return (
        <section aria-label="Beispieldialog zum Ausprobieren" className="w-full max-w-md rounded-3xl border border-white/15 bg-night-950/70 p-5 text-white shadow-2xl shadow-night-950/60 backdrop-blur-xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sun-400 text-night-950" aria-hidden="true">
                        <ChatBubbleOvalLeftEllipsisIcon className="h-6 w-6" />
                    </span>
                    <div>
                        <p className="font-display text-base font-semibold leading-tight">Im Supermarkt</p>
                        <p className="text-xs text-slate-300">Beispiel zum Ausprobieren, mit Ton</p>
                    </div>
                </div>
                <VoiceBars active={playing !== null} />
            </div>

            <div className="flex min-h-[13rem] flex-col gap-3" aria-live="polite">
                {avatarBubble(question)}
                {selected !== null && <p className="rise-in max-w-[88%] self-end rounded-2xl rounded-br-md bg-sun-400 px-4 py-3 text-[15px] font-medium leading-snug text-night-950">{choices[selected].answer}</p>}
                {selected !== null &&
                    (thinking ? (
                        <p className="flex gap-1.5 self-start rounded-2xl rounded-bl-md bg-white px-4 py-4">
                            <span className="sr-only">Antwort wird erstellt</span>
                            {[0, 0.15, 0.3].map((delay) => (
                                <span key={delay} className="typing-dot h-2 w-2 rounded-full bg-night-700" style={{ '--delay': `${delay}s` } as React.CSSProperties} aria-hidden="true" />
                            ))}
                        </p>
                    ) : (
                        avatarBubble(choices[selected].reply, 'rise-in')
                    ))}
            </div>

            <div className="mb-2 mt-4 flex items-center justify-between gap-3">
                <p className="text-sm text-slate-300">Was antwortest du?</p>
                {selected !== null && (
                    <button type="button" onClick={restart} className="inline-flex cursor-pointer items-center gap-1.5 rounded text-sm text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300">
                        <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
                        Noch einmal
                    </button>
                )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
                {choices.map((choice, index) => (
                    <button key={choice.answer} type="button" onClick={() => choose(index)} aria-pressed={selected === index} className={`cursor-pointer rounded-full border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300 active:translate-y-px ${selected === index ? 'border-sun-400 bg-sun-400/15 text-sun-200' : 'border-white/30 text-white hover:border-sun-300 hover:bg-white/10'}`}>
                        {choice.answer}
                    </button>
                ))}
            </div>
        </section>
    );
}
