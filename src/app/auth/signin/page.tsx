'use client';

import { signIn } from 'next-auth/react';
import { CancleButton } from '@/components/buttons.component';
import Image from 'next/image';
import GuudeVRImage from '@/images/background.jpeg';
import { toast } from 'react-hot-toast';
import { useRef } from 'react';

export default function SignIn() {
    const formRef = useRef<HTMLFormElement>(null);

    function handleEnterKey(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key !== 'Enter') {
            return;
        }

        const form = formRef.current;
        if (!form) {
            return;
        }

        const formData = new FormData(form);
        const email = formData.get('email')?.toString() ?? '';
        const password = formData.get('password')?.toString() ?? '';

        if (!email || !password) {
            return;
        }

        e.preventDefault();
        form.requestSubmit();
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);
        const email = formData.get('email')?.toString() ?? '';
        const password = formData.get('password')?.toString() ?? '';

        if (!email || !password) {
            return;
        }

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
            window.location.href = '/stories';
        }
    }

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded fixed shadow-md w-full max-w-sm">
                <h1 className="text-2xl font-semibold mb-6">Login</h1>
                <form ref={formRef} onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input id="email" name="email" type="email" required className="mt-1 p-2 border border-gray-300 rounded w-full" onKeyDown={handleEnterKey} />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Passwort
                        </label>
                        <input id="password" name="password" type="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" onKeyDown={handleEnterKey} />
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
