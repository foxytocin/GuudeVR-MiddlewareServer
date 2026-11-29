'use client';

import { Disclosure, DisclosureButton, DisclosurePanel, Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { usePathname } from 'next/navigation';
import { SignOutWithRedirect } from './buttons.component';

import Image from 'next/image';
import Link from 'next/link';
import ImageLogo from '@/images/guudevr-logo.png';
import ImageFox from '@/images/fox.png';

const menuItemClass = 'block w-full px-4 py-2 text-left text-sm text-slate-700 data-[focus]:bg-slate-100 hover:no-underline';

export default function Navigation({ user }: any) {
    const pathname = usePathname();
    const isAdmin = user?.admin === true;

    const navigation = [
        { name: 'Start', href: '/' },
        { name: 'Stories', href: '/stories' },
        { name: 'Über GuudeVR', href: '/about' },
        ...(isAdmin ? [{ name: 'Verwaltung', href: '/admin' }] : []),
    ];
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
    const linkClass = (href: string) => `block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:no-underline ${isActive(href) ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`;

    return (
        <header className="fixed inset-x-0 top-0 z-50">
            <Disclosure as="nav" className="bg-gray-800" aria-label="Hauptnavigation">
                {({ open, close }) => (
                    <>
                        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-3 sm:px-6 lg:px-8">
                            <DisclosureButton className="rounded-md p-2 text-gray-300 hover:bg-gray-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white md:hidden">
                                <span className="sr-only">Menü öffnen</span>
                                {open ? <XMarkIcon className="h-6 w-6" aria-hidden="true" /> : <Bars3Icon className="h-6 w-6" aria-hidden="true" />}
                            </DisclosureButton>

                            <div className="flex flex-1 items-center justify-center gap-6 md:justify-start">
                                <Link href="/" className="flex-shrink-0 rounded focus-visible:ring-2 focus-visible:ring-white">
                                    <Image className="h-8 w-auto" src={ImageLogo} alt="GuudeVR – Startseite" sizes="130px" priority />
                                </Link>
                                <div className="hidden gap-1 md:flex">
                                    {navigation.map((item) => (
                                        <Link key={item.href} href={item.href} className={linkClass(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
                                            {item.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            {user ? (
                                <Menu as="div" className="relative">
                                    <MenuButton className="flex rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
                                        <span className="sr-only">Benutzermenü öffnen</span>
                                        <Image className="h-9 w-9 rounded-full" src={ImageFox} alt="" sizes="36px" />
                                    </MenuButton>
                                    <MenuItems className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-lg bg-white py-1 shadow-lg ring-1 ring-black/5 focus:outline-none">
                                        <p className="border-b border-slate-100 px-4 py-2 text-xs text-slate-500">
                                            Angemeldet als <span className="block truncate text-sm font-semibold text-slate-800">{user.name}</span>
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
                                <Link href="/auth/signin" className="rounded-md border border-gray-600 px-3 py-1.5 text-sm font-medium text-gray-100 hover:bg-gray-700 hover:no-underline">
                                    Anmelden
                                </Link>
                            )}
                        </div>

                        <DisclosurePanel className="space-y-1 px-3 pb-3 md:hidden">
                            {navigation.map((item) => (
                                <Link key={item.href} href={item.href} onClick={() => close()} className={linkClass(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
                                    {item.name}
                                </Link>
                            ))}
                        </DisclosurePanel>
                    </>
                )}
            </Disclosure>
        </header>
    );
}
