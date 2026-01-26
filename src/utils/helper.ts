'use server';

import MyPrismaClient from './prisma-client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth';
import { Session, User } from '@/types';

export const MapStatus = async (status: boolean) => {
    return status ? 'Ja' : 'Nein';
};

export const PadWithLeadingZeros = async (number: number) => {
    const stringWithZeros = number.toString().padStart(3, '0');
    return stringWithZeros;
};

export const fetchAllUsers = async () => {
    return await MyPrismaClient().user.findMany({ where: { admin: false } });
};

export const fetchUserDataFromSession = async (): Promise<User> => {
    const session: Session = await getServerSession(authOptions);
    const id = session?.user?.id;
    if (!id) return null;

    return await MyPrismaClient().user.findUnique({
        where: { id },
        select: {
            id: true,
            createdAt: false,
            updatedAt: false,
            name: true,
            email: true,
            password: false,
            admin: true,
            teacher: true,
            fuelsId: true,
            forename: true,
            surename: true,
        },
    });
};

export const fetchLessonData = async (): Promise<any> => {
    const session: Session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    return await MyPrismaClient().lesson.findMany({ where: { userId } });
};

export const fetchAllLessonData = async (): Promise<any> => {
    return await MyPrismaClient().lesson.findMany({ include: { user: true } });
};

export const fetchAppUserData = async () => {
    return await MyPrismaClient().user.findFirst({ where: { admin: true } });
};

export const isLoggedInAsAdmin = async () => {
    const session: Session = await getServerSession(authOptions);
    const isAdmin = session?.user?.admin || false;
    return isAdmin;
};

export const hasStoryEditorRole = async () => {
    const session: Session = await getServerSession(authOptions);
    return Boolean(session?.user?.admin || session?.user?.teacher);
};

export const formatDateForForm = async (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return [year, month, day].join('-');
};

export const formatDate = async (date: Date) => {
    if (!date) return;
    return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatEuro = async (value: number) => {
    return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
    }).format(value);
};

export const generateRandomNumber = async (length: number) => {
    const characters = '1234567890';
    let result = '';

    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    return parseInt(result);
};

export const fetchAccessData = async () => {
    return await MyPrismaClient().access.findMany({});
};
