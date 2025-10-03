'use client';

import { signIn } from 'next-auth/react';
import { CancleButton } from '@/components/buttons.component';
import Image from 'next/image';
import GuudeVRImage from '@/images/background.jpeg';
import { toast } from 'react-hot-toast';

export default async function SignIn() {
    async function handleSubmit(e: any) {
        const email = e.get('email');
        const password = e.get('password');

        const response = await signIn('credentials', {
            redirect: false,
            email: email,
            password: password,
        });

        if (response.error) {
            // Handle error (e.g. show error message)
            toast.error("No, that's not right!");
        } else {
            // If no error, redirect to the desired page
            // toast.success('Successfully logged in!');
            window.location.href = '/';
        }
    }

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded fixed shadow-md w-full max-w-sm">
                <h1 className="text-2xl font-semibold mb-6">Login</h1>
                <form action={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input name="email" type="email" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Passwort
                        </label>
                        <input name="password" type="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                        Login
                    </button>
                    <CancleButton redirectUrl={`/admin/user`} buttonTitle={'Abbrechen'} buttonColor={'red'} />
                </form>
            </div>
            <div className="fixed top-12 left-0 right-0 -z-20">
                <Image className="object-cover min-w-screen min-h-screen" src={GuudeVRImage} alt="fuelsME - Immersive Spaces for Creativity: Smart Working Environments" />
            </div>
        </div>
    );
}
