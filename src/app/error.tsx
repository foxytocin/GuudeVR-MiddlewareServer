'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="page-narrow py-20 text-center">
            <h1 className="page-title">Etwas ist schiefgelaufen</h1>
            <p className="mt-3 text-slate-600">Die Seite konnte nicht geladen oder die Aktion nicht ausgeführt werden.</p>
            <div className="mt-6 flex justify-center gap-3">
                <button type="button" className="btn btn-primary" onClick={reset}>
                    Erneut versuchen
                </button>
                <Link href="/" className="btn btn-secondary">
                    Zur Startseite
                </Link>
            </div>
        </div>
    );
}
