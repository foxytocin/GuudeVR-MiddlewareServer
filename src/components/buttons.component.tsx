'use client';

import { signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export const SignOutWithRedirect = async () => {
    signOut({
        callbackUrl: '/',
    });
};

export const CreateNewUser = async () => {
    window.location.href = '/admin/user/create';
};

export const RegisterButton = () => {
    return (
        <Link href="/register" style={{ marginRight: 10 }}>
            Register
        </Link>
    );
};

export const LogoutButton = (path: any) => {
    return (
        <button className="text-gray-500 transition hover:opacity-75 dark:text-gray-400 cursor-pointer" onClick={() => SignOutWithRedirect()}>
            Abmelden
        </button>
    );
};

export const LoginButton = () => {
    return (
        <button type="submit" className="text-gray-500 transition hover:opacity-75 dark:text-gray-400 cursor-pointer" onClick={() => signIn()}>
            Anmelden
        </button>
    );
};

export const LoginButtonWithCredentials = (email: string, password: string) => {
    return (
        <button type="submit" className="text-gray-500 transition hover:opacity-75 dark:text-gray-400 cursor-pointer" onClick={() => signIn('credentials', { email: email, password: password })}>
            Anmelden
        </button>
    );
};

export const CancleButton = ({ redirectUrl, buttonTitle }: any) => {
    return (
        <button type="button" className={`bg-transparent hover:bg-red-500 text-red-700 float-right font-semibold hover:text-white py-2 px-4 border border-red-500 hover:border-transparent rounded`} onClick={() => (window.location.href = redirectUrl)}>
            {buttonTitle}
        </button>
    );
};

export const NavigationButton = ({ redirectUrl, buttonTitle, buttonColor }: any) => {
    return (
        <button className={`bg-transparent mr-1 hover:bg-${buttonColor}-500 text-${buttonColor}-700 font-semibold hover:text-white py-2 px-4 border border-${buttonColor}-500 hover:border-transparent rounded`} onClick={() => redirect(redirectUrl)}>
            {buttonTitle}
        </button>
    );
};
