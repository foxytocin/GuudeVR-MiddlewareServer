'use client';

import { signOut } from 'next-auth/react';

export const SignOutWithRedirect = async () => {
    signOut({
        callbackUrl: '/',
    });
};
