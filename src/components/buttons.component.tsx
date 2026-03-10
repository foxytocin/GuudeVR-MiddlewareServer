'use client';

import { deleteAccessEntryById } from '@/actions/prisma-accesstoken-handler';
import { signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import toast from 'react-hot-toast';

const deleteFromDatabase = async (accessId: number) => {
    await deleteAccessEntryById(accessId)
        .then((res) => {
            if (res) toast.success('Successfully deleted!');
        })
        .catch((err) => {
            console.log(err);
            toast.error('Something went wrong!');
        });

    window.location.href = '/admin';
};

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

// export const DeletePositionButton = ({ positionId, invoiceId }: any) => {
//     const [isPending, deletePosition] = useTransition();

//     return (
//         <button
//             className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 cursor-pointer float-right absolute right-0 bottom-0"
//             onClick={() =>
//                 deletePosition(() => {
//                     deletePositionAction(positionId);
//                     redirect(`/admin/invoice/${invoiceId}`);
//                 })
//             }
//         >
//             Position löschen
//         </button>
//     );
// };

export const CancleButton = ({ redirectUrl, buttonTitle }: any) => {
    return (
        <button
            type="button"
            className={`bg-transparent hover:bg-red-500 text-red-700 float-right font-semibold hover:text-white py-2 px-4 border border-red-500 hover:border-transparent rounded`}
            onClick={() => (window.location.href = redirectUrl)}
        >
            {buttonTitle}
        </button>
    );
};

export const NavigationButton = ({ redirectUrl, buttonTitle, buttonColor }: any) => {
    // const [isPending, linkClicked] = useTransition();

    return (
        <button
            className={`bg-transparent mr-1 hover:bg-${buttonColor}-500 text-${buttonColor}-700 font-semibold hover:text-white py-2 px-4 border border-${buttonColor}-500 hover:border-transparent rounded`}
            // onClick={() =>
            //     linkClicked(() => {
            //         redirect(redirectUrl);
            //     })
            // }
            onClick={() => redirect(redirectUrl)}
        >
            {buttonTitle}
        </button>
    );
};

export const DeleteAccessTokenFromDbButton = ({ id }: any) => {
    return (
        <button id={id} className={`bg-transparent mr-2 hover:bg-red-500 text-red-700 float-right font-semibold hover:text-white p-2 border border-red-500 hover:border-transparent rounded`} onClick={() => deleteFromDatabase(id)}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                />
            </svg>
        </button>
    );
};

export const EditAccessTokenFromDbButton = ({ id }: any) => {
    return (
        <button id={id} className={`bg-transparent hover:bg-blue-300 text-blue-700 float-right font-semibold hover:text-white p-2 border border-blue-500 hover:border-transparent rounded`}>
            <a href={`/admin/access/edit/${id}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-pencil-square" viewBox="0 0 16 16">
                    <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z" />
                    <path fillRule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z" />
                </svg>
            </a>
        </button>
    );
};
