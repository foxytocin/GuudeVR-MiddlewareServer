'use client';

import { signIn } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import GuudeVRImage from '@/images/background.jpeg';
import { Spinner } from '@/components/ui/spinner';

// Only ever redirect within this site, whatever the callbackUrl parameter says.
function redirectTarget(): string {
    const callbackUrl = new URLSearchParams(window.location.search).get('callbackUrl');
    if (!callbackUrl) return '/stories';
    try {
        const url = new URL(callbackUrl, window.location.origin);
        if (url.origin !== window.location.origin || url.pathname === '/' || url.pathname.startsWith('//')) return '/stories';
        return `${url.pathname}${url.search}`;
    } catch {
        return '/stories';
    }
}

export default function SignIn() {
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);
        const email = formData.get('email')?.toString() ?? '';
        const password = formData.get('password')?.toString() ?? '';

        if (!email || !password) return;

        setBusy(true);
        setError(null);
        try {
            const response = await signIn('credentials', { redirect: false, email, password });
            if (!response || response.error) {
                setError('E-Mail oder Passwort ist falsch.');
                setBusy(false);
                return;
            }
            window.location.href = redirectTarget();
        } catch {
            setError('Die Anmeldung ist gerade nicht möglich. Bitte versuche es erneut.');
            setBusy(false);
        }
    }

    return (
        <div className="relative -mb-12 flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
            <Image className="-z-10 object-cover" src={GuudeVRImage} alt="" fill sizes="100vw" priority />
            <div className="card card-body w-full max-w-sm shadow-2xl">
                <h1 className="page-title mb-6">Anmelden</h1>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="label">
                            E-Mail
                        </label>
                        <input id="email" name="email" type="email" autoComplete="username" required className="input" aria-describedby={error ? 'signin-error' : undefined} />
                    </div>
                    <div>
                        <label htmlFor="password" className="label">
                            Passwort
                        </label>
                        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" aria-describedby={error ? 'signin-error' : undefined} />
                    </div>
                    {error && (
                        <p id="signin-error" role="alert" className="notice notice-error">
                            {error}
                        </p>
                    )}
                    <div className="flex items-center justify-between pt-2">
                        <button type="submit" className="btn btn-primary" disabled={busy}>
                            {busy && <Spinner />}
                            Anmelden
                        </button>
                        <Link href="/" className="btn btn-secondary">
                            Abbrechen
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
