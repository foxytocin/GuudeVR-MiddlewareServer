import 'server-only';

import { User } from '@/types';
import MyPrismaClient from '@/utils/prisma-client';
import { hash, compare } from 'bcryptjs';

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

export async function getAllUsers(): Promise<User[]> {
    try {
        const users = await MyPrismaClient().user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                forename: true,
                surename: true,
                fuelsId: true,
                admin: true,
                teacher: true,
            },
            orderBy: { id: 'asc' },
        });
        return users as User[];
    } catch (error) {
        return [];
    }
}

export async function deleteUser(id: number): Promise<boolean> {
    try {
        await MyPrismaClient().user.delete({ where: { id } });
        return true;
    } catch (error) {
        return false;
    }
}

export async function adminUpdateUserRoles(id: number, admin: boolean, teacher: boolean): Promise<boolean> {
    try {
        await MyPrismaClient().user.update({ where: { id }, data: { admin, teacher } });
        return true;
    } catch (error) {
        return false;
    }
}

export async function adminUpdateUserPassword(id: number, passwordHash: string): Promise<boolean> {
    try {
        await MyPrismaClient().user.update({ where: { id }, data: { password: passwordHash } });
        return true;
    } catch (error) {
        return false;
    }
}

export async function changeOwnPassword(id: number, oldPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await MyPrismaClient().user.findUnique({ where: { id }, select: { password: true } });
        if (!user) return { success: false, error: 'not-found' };

        const isValid = await compare(oldPassword, user.password);
        if (!isValid) return { success: false, error: 'wrong-password' };

        const newHash = await hash(newPassword, 8);
        await MyPrismaClient().user.update({ where: { id }, data: { password: newHash } });
        return { success: true };
    } catch (error) {
        return { success: false, error: 'error' };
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
