'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition } from 'react';

// Makes every page change a soft cross-fade of the whole screen, header included.
// React only starts a view transition when a <ViewTransition> changes, so this invisible
// element changes with the address. React would hide the animation of the whole screen unless
// <html> carries an inline view-transition-name (set in app/layout.tsx).
// Browsers without view transitions switch instantly.
export default function PageCrossfade() {
    const pathname = usePathname();

    return (
        <ViewTransition key={pathname} default="none" enter="page-marker" exit="page-marker">
            <span className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0" aria-hidden="true" />
        </ViewTransition>
    );
}
