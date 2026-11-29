'use client';

import { Disclosure, DisclosureButton, DisclosurePanel, Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Bars2Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { UserIcon } from '@heroicons/react/24/solid';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SignOutWithRedirect } from './buttons.component';

import Image from 'next/image';
import Link from 'next/link';
import ImageLogo from '@/images/guudevr-logo.png';

const menuItemClass = 'block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-200 data-[focus]:bg-white/10 data-[focus]:text-white hover:no-underline';

// True while the landing page is scrolled to the very top, so the bar can float over the key visual.
function useOverHero(pathname: string) {
    const [atTop, setAtTop] = useState(true);

    useEffect(() => {
        const sentinel = document.getElementById('nav-sentinel');
        if (!sentinel) return;
        const observer = new IntersectionObserver(([entry]) => setAtTop(entry.isIntersecting));
        observer.observe(sentinel);
        return () => {
            observer.disconnect();
            // A new visit starts at the top again.
            setAtTop(true);
        };
    }, [pathname]);

    return pathname === '/' && atTop;
}

export default function Navigation({ user }: any) {
    const pathname = usePathname();
    const isAdmin = user?.admin === true;
    const overHero = useOverHero(pathname);

    const navigation = [
        { name: 'Start', href: '/' },
        { name: 'Stories', href: '/stories' },
        ...(isAdmin ? [{ name: 'Verwaltung', href: '/admin' }] : []),
    ];
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
    const current = (href: string) => (isActive(href) ? ('page' as const) : undefined);

    return (
        <header className="fixed inset-x-0 top-0 z-50">
            <Disclosure as="nav" aria-label="Hauptnavigation">
                {({ open, close }) => (
                    <div className={`relative isolate border-b transition-colors duration-500 ${overHero && !open ? 'border-transparent' : 'border-white/10'}`}>
                        {/* Both looks of the bar are layers, so one can fade into the other. */}
                        <div className={`absolute inset-0 -z-10 bg-gradient-to-b from-night-950/70 to-transparent transition-opacity duration-500 ${overHero && !open ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
                        <div className={`absolute inset-0 -z-10 bg-night-950/95 backdrop-blur-xl transition-opacity duration-500 ${overHero && !open ? 'opacity-0' : 'opacity-100'}`} aria-hidden="true" />
                        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6 lg:px-8">
                            <Link href="/" onClick={() => close()} className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300">
                                <Image className="h-9 w-auto" src={ImageLogo} alt="GuudeVR Startseite" sizes="150px" priority />
                            </Link>

                            <ul className="hidden justify-self-center rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-md md:flex">
                                {navigation.map((item) => (
                                    <li key={item.href}>
                                        <Link href={item.href} aria-current={current(item.href)} className={`block rounded-full px-4 py-1.5 text-sm font-semibold transition-colors hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-300 ${isActive(item.href) ? 'bg-white text-night-950' : 'text-slate-200 hover:bg-white/10 hover:text-white'}`}>
                                            {item.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>

                            <div className="col-start-3 flex items-center gap-2">
                                {user ? (
                                    <Menu as="div" className="relative">
                                        <MenuButton className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-slate-100 ring-2 ring-white/20 transition hover:ring-sun-400 focus:outline-none focus-visible:ring-sun-300">
                                            <span className="sr-only">Benutzermenü öffnen</span>
                                            <UserIcon className="h-5 w-5" aria-hidden="true" />
                                        </MenuButton>
                                        <MenuItems transition className="absolute right-0 z-10 mt-3 w-60 origin-top-right rounded-2xl border border-white/10 bg-night-900 p-2 shadow-2xl shadow-night-950/60 transition duration-150 focus:outline-none data-[closed]:scale-95 data-[closed]:opacity-0">
                                            <p className="mb-1 border-b border-white/10 px-3 pb-2 pt-1 text-xs text-slate-400">
                                                Angemeldet als <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
                                            </p>
                                            <MenuItem>
                                                <Link href="/user/settings" className={menuItemClass}>
                                                    Profil
                                                </Link>
                                            </MenuItem>
                                            {isAdmin && (
                                                <MenuItem>
                                                    <Link href="/admin" className={menuItemClass}>
                                                        Verwaltung
                                                    </Link>
                                                </MenuItem>
                                            )}
                                            <MenuItem>
                                                <button type="button" onClick={() => SignOutWithRedirect()} className={`${menuItemClass} cursor-pointer`}>
                                                    Abmelden
                                                </button>
                                            </MenuItem>
                                        </MenuItems>
                                    </Menu>
                                ) : (
                                    <Link href="/auth/signin" className="btn btn-primary">
                                        Anmelden
                                    </Link>
                                )}
                                <DisclosureButton className="rounded-full p-2 text-slate-200 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-300 md:hidden">
                                    <span className="sr-only">Menü öffnen</span>
                                    {open ? <XMarkIcon className="h-6 w-6" aria-hidden="true" /> : <Bars2Icon className="h-6 w-6" aria-hidden="true" />}
                                </DisclosureButton>
                            </div>
                        </div>

                        <DisclosurePanel className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-night-950 px-4 py-6 md:hidden">
                            <ul className="space-y-1">
                                {navigation.map((item, index) => (
                                    <li key={item.href} className="rise-in" style={{ '--delay': `${index * 60}ms` } as React.CSSProperties}>
                                        <Link href={item.href} onClick={() => close()} aria-current={current(item.href)} className={`block rounded-2xl px-4 py-3 font-display text-2xl font-semibold hover:no-underline ${isActive(item.href) ? 'bg-white/10 text-sun-300' : 'text-white hover:bg-white/5'}`}>
                                            {item.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </DisclosurePanel>
                    </div>
                )}
            </Disclosure>
        </header>
    );
}
