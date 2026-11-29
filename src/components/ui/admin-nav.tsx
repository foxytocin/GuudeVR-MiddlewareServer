'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
    { name: 'Übersicht', href: '/admin' },
    { name: 'Stories', href: '/admin/stories/manage', match: '/admin/stories' },
    { name: 'Benutzer', href: '/admin/user' },
    { name: 'Regel-Sets', href: '/admin/rule-sets' },
    { name: 'KI-Einstellungen', href: '/admin/settings' },
];

export default function AdminNav() {
    const pathname = usePathname();

    return (
        <nav aria-label="Verwaltung" className="border-b border-slate-200 bg-white">
            <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-1 sm:px-3 lg:px-5">
                {items.map((item) => {
                    const prefix = item.match ?? item.href;
                    const active = item.href === '/admin' ? pathname === '/admin' : pathname === prefix || pathname.startsWith(`${prefix}/`);
                    return (
                        <li key={item.href}>
                            <Link href={item.href} aria-current={active ? 'page' : undefined} className={`block whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium hover:no-underline ${active ? 'border-sun-500 text-night-950' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
                                {item.name}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
