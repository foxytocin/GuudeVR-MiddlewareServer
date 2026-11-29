'use client';

import { useEffect, useRef } from 'react';

// Fades content in when it scrolls into view. Without JavaScript or with reduced motion it is simply visible.
export default function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (element.getBoundingClientRect().top < window.innerHeight * 0.9) return;

        element.classList.add('reveal-pending');
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                element.classList.remove('reveal-pending');
                observer.disconnect();
            },
            { threshold: 0.12 },
        );
        observer.observe(element);
        return () => {
            observer.disconnect();
            element.classList.remove('reveal-pending');
        };
    }, []);

    return (
        <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
            {children}
        </div>
    );
}
