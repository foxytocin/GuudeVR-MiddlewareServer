'use client';

import { Disclosure, Menu, Transition } from '@headlessui/react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { usePathname } from 'next/navigation';
import { SignOutWithRedirect } from './buttons.component';
import { signIn } from 'next-auth/react';
import { Fragment } from 'react';

import Image from 'next/image';
import Link from 'next/link';
import ImageLogo from '@/images/guudevr-logo.png';
import ImageFox from '@/images/fox.png';

//const production = process.env.NEXT_PUBLIC_PRODUCTION_SERVER === 'true';
const production = true;

function classNames(...classes: any) {
    return classes.filter(Boolean).join(' ');
}

const navigation = [
    { name: 'Home', href: '/' },
    // { name: 'Admin', href: '/admin' },
    { name: 'Stories', href: '/stories' },
    // { name: 'Grid', href: '/images' },
    // { name: 'Timeline', href: '/timeline' },
    // { name: 'Live', href: '/live' },
    // { name: 'Demo', href: '/demo' },
    // { name: 'Server', href: '/server' },
    { name: 'About', href: '/about' },
];

export default function Navigation({ user }: any) {
    const isAdmin = user?.admin == true || false;
    const isTeacher = user?.teacher == true || false;
    const isLoggedIn = user ? true : false;

    return (
        <>
            <div className={production ? 'hidden' : 'fixed top-0 w-full text-center bg-yellow-500 z-10'}>Development Server</div>
            <header className="fixed top-0 w-screen z-50">
                <Disclosure as="nav" className={`${production ? '' : 'mt-6 '}bg-gray-800`}>
                    {({ open, close }) => (
                        <>
                            <div className="mx-auto max-w-7xl px-2 sm:px-6 lg:px-8">
                                <div className="relative flex h-16 items-center justify-between">
                                    <div className="absolute inset-y-0 left-0 flex items-center sm:hidden">
                                        {/* Mobile menu button*/}
                                        <Disclosure.Button className="relative inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white">
                                            <span className="absolute -inset-0.5" />
                                            <span className="sr-only">Open main menu</span>
                                            {open ? <XMarkIcon className="block h-6 w-6" aria-hidden="true" /> : <Bars3Icon className="block h-6 w-6" aria-hidden="true" />}
                                        </Disclosure.Button>
                                    </div>
                                    <div className="flex flex-1 items-center justify-center sm:items-stretch sm:justify-start">
                                        <div className="flex flex-shrink-0 items-center">
                                            <Image className="h-8 w-auto" src={ImageLogo} alt="fuelsME - Immersive Spaces for Creativity: Smart Working Environments" />
                                        </div>
                                        <div className="hidden sm:ml-6 sm:block">
                                            <div className="flex space-x-2">
                                                {navigation.map((item) => (
                                                    <Link
                                                        key={item.name}
                                                        href={item.href}
                                                        className={classNames(
                                                            usePathname() == item.href || usePathname() == item.href.substring(0, item.href.indexOf('?page')) ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white',
                                                            'rounded-md px-4 py-2 text-sm font-medium hover:no-underline',
                                                        )}
                                                        aria-current={usePathname() == item.href || usePathname() == item.href.substring(0, item.href.indexOf('?page')) ? 'page' : undefined}
                                                    >
                                                        {item.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 sm:static sm:inset-auto sm:ml-6 sm:pr-0">
                                        {/* <button type="button" className="relative rounded-full bg-gray-800 p-1 text-gray-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-800">
                                            <span className="absolute -inset-1.5" />
                                            <span className="sr-only">View notifications</span>
                                            <BellIcon className="h-6 w-6" aria-hidden="true" />
                                        </button> */}

                                        {/* Profile dropdown */}
                                        <Menu as="div" className="relative ml-3">
                                            <div>
                                                <Menu.Button className="relative flex rounded-full bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-800">
                                                    <span className="absolute -inset-1.5" />
                                                    <span className="sr-only">Open user menu</span>
                                                    {isLoggedIn ? (
                                                        <Image className="h-8 w-8 rounded-full" src={ImageFox} alt="" />
                                                    ) : (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="white" className="w-6 h-6">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                                                        </svg>
                                                    )}
                                                </Menu.Button>
                                            </div>
                                            <Transition
                                                as={Fragment}
                                                enter="transition ease-out duration-100"
                                                enterFrom="transform opacity-0 scale-95"
                                                enterTo="transform opacity-100 scale-100"
                                                leave="transition ease-in duration-75"
                                                leaveFrom="transform opacity-100 scale-100"
                                                leaveTo="transform opacity-0 scale-95"
                                            >
                                                <Menu.Items className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                                                    {isLoggedIn ? (
                                                        <>
                                                            <Menu.Item>
                                                                <div className="font-bold border-b block px-4 py-2 text-sm text-gray-700">Welcome {user.name}</div>
                                                            </Menu.Item>
                                                            <Menu.Item>
                                                                {({ active }) => (
                                                                    <Link href="/user/settings" className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700 cursor-pointer')}>
                                                                        Profile
                                                                    </Link>
                                                                )}
                                                            </Menu.Item>

                                                            {/* {isTeacher && (
                                                                <Menu.Item>
                                                                    {({ active }) => (
                                                                        <Link href="/user/lessons" className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700')}>
                                                                            Lessons
                                                                        </Link>
                                                                    )}
                                                                </Menu.Item>
                                                            )} */}

                                                            {isAdmin && (
                                                                <Menu.Item>
                                                                    {({ active }) => (
                                                                        <Link href="/admin" className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700')}>
                                                                            Admin Page
                                                                        </Link>
                                                                    )}
                                                                </Menu.Item>
                                                            )}
                                                            <Menu.Item>
                                                                {({ active }) => (
                                                                    <div onClick={() => SignOutWithRedirect()} className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700 cursor-pointer')}>
                                                                        Logout
                                                                    </div>
                                                                )}
                                                            </Menu.Item>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Menu.Item>
                                                                <div className="font-bold border-b block px-4 py-2 text-sm text-gray-700">Welcome</div>
                                                            </Menu.Item>
                                                            <Menu.Item>
                                                                {({ active }) => (
                                                                    <div onClick={() => signIn()} className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700 cursor-pointer')}>
                                                                        Login
                                                                    </div>
                                                                )}
                                                            </Menu.Item>
                                                        </>
                                                    )}
                                                </Menu.Items>
                                            </Transition>
                                        </Menu>
                                    </div>
                                </div>
                            </div>

                            <Disclosure.Panel className="sm:hidden">
                                <div className="space-y-1 px-2 pb-3 pt-2">
                                    {navigation.map((item) => (
                                        <Link
                                            key={item.name}
                                            href={item.href}
                                            onClick={() => close()}
                                            className={classNames(usePathname() == item.href || usePathname() == item.href.substring(0, item.href.indexOf('?page')) ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white', 'block rounded-md px-3 py-2 text-base font-medium')}
                                            aria-current={usePathname() == item.href || usePathname() == item.href.substring(0, item.href.indexOf('?page')) ? 'page' : undefined}
                                        >
                                            {item.name}
                                        </Link>
                                    ))}
                                </div>
                            </Disclosure.Panel>
                        </>
                    )}
                </Disclosure>
            </header>
        </>
    );
}
