import Link from 'next/link';

export const metadata = { title: 'Seite nicht gefunden' };

export default function NotFound() {
    return (
        <div className="page-narrow py-20 text-center">
            <p className="text-sm font-semibold text-blue-700">404</p>
            <h1 className="page-title mt-2">Seite nicht gefunden</h1>
            <p className="mt-3 text-slate-600">Die aufgerufene Adresse gibt es nicht oder nicht mehr.</p>
            <div className="mt-6 flex justify-center gap-3">
                <Link href="/" className="btn btn-primary">
                    Zur Startseite
                </Link>
                <Link href="/stories" className="btn btn-secondary">
                    Zu den Stories
                </Link>
            </div>
        </div>
    );
}
