'use server';

import { User } from '@/types';
import MyPrismaClient from '@/utils/prisma-client';

export async function createNewUser(user: User): Promise<boolean> {
    try {
        const newUser = await MyPrismaClient().user.create({
            data: {
                name: user.name,
                forename: user.forename,
                surename: user.surename,
                fuelsId: user.fuelsId,
                password: user.password,
                email: user.email,
                teacher: user.teacher,
                admin: user.admin,
            },
        });

        if (newUser) return true;
        return false;
    } catch (error) {
        return false;
    }
}

export async function updateUser(user: { id: number; name: string; forename: string; surename: string; fuelsId: string }): Promise<boolean> {
    try {
        const newUser = await MyPrismaClient().user.update({ where: { id: user.id }, data: user });
        if (newUser) return true;
        return false;
    } catch (error) {
        return false;
    }
}

export async function getUser(id: number): Promise<User> {
    try {
        const user = await MyPrismaClient().user.findUnique({ where: { id: id } });

        if (user) return user;
        return null;
    } catch (error) {
        return null;
    }
}

export async function getAllUserFuelsIds(): Promise<string[]> {
    try {
        const fuelsIds = await MyPrismaClient().user.findMany({ select: { fuelsId: true } });

        if (fuelsIds)
            return fuelsIds.reduce((res: string[], user) => {
                if (user.fuelsId != '') res.push(user.fuelsId);
                return res;
            }, []);
        return null;
    } catch (error) {
        return null;
    }
}
