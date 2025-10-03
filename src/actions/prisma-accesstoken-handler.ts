'use server';

import MyPrismaClient from '@/utils/prisma-client';
import { Access } from '@/types';

export async function createNewAccess(access: any, lessonId: number): Promise<boolean> {
    // prepare access object
    access.token = access.token.toUpperCase();
    access.allowedSessions = access.allowedSessions ? access.allowedSessions : -1;
    access.startDate = new Date(access.startDate);
    access.endDate = new Date(access.endDate);
    access.endDate.setHours(23, 59, 59, 999); // set end date to end of day

    console.log(lessonId);

    // accessId

    try {
        let newAccess = await MyPrismaClient().access.create({
            data: access,
        });

        if (lessonId != -1) {
            await MyPrismaClient().lesson.update({
                where: {
                    id: parseInt(lessonId.toString()),
                },
                data: {
                    accessId: parseInt(newAccess.id.toString()),
                },
            });
        }

        return true;
    } catch (error) {
        return false;
    }
}

export async function updateAccessToken(access: any): Promise<boolean> {
    access.token = access.token.toUpperCase();
    access.allowedSessions = access.allowedSessions ? access.allowedSessions : -1;
    access.startDate = new Date(access.startDate);
    access.endDate = new Date(access.endDate);
    access.endDate.setHours(23, 59, 59, 999); // set end date to end of day

    try {
        const updatedAccess = await MyPrismaClient().access.update({
            where: {
                id: access.id,
            },
            data: access,
        });

        if (updatedAccess) return true;
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

export async function getAllAccessEntries(): Promise<Access[] | null> {
    try {
        const accessEntries = await MyPrismaClient().access.findMany({});

        if (accessEntries) return accessEntries;
        return null;
    } catch (error) {
        return null;
    }
}

export async function getAccessTokenByToken(id: string): Promise<Access | null> {
    try {
        const accessEntries = await MyPrismaClient().access.findUnique({ where: { id: parseInt(id) } });

        if (accessEntries) return accessEntries;
        return null;
    } catch (error) {
        return null;
    }
}

export async function deleteAccessEntryById(id: number): Promise<boolean> {
    try {
        const deletedAccess = await MyPrismaClient().access.delete({
            where: {
                id: id,
            },
        });

        if (deletedAccess) return true;
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

export async function increaseAccessTokenUsageByToken(token: string): Promise<boolean> {
    try {
        const updatedAccess = await MyPrismaClient().access.update({
            where: {
                token: token,
            },
            data: {
                usageCount: {
                    increment: 1,
                },
            },
        });

        if (updatedAccess) return true;
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}
