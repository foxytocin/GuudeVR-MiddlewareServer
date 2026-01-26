import MyPrismaClient from './prisma-client';
import { compare } from 'bcryptjs';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const authOptions: NextAuthOptions = {
    session: {
        strategy: 'jwt',
    },
    pages: {
        signIn: '/auth/signin',
        // signOut: '/auth/signout',
        // error: '/auth/error', // Error code passed in query string as ?error=
        // verifyRequest: '/auth/verify-request', // (used for check email message)
        // newUser: '/auth/new-user', // New users will be directed here on first sign in (leave the property out if not of interest)
    },
    providers: [
        CredentialsProvider({
            name: 'Sign in',
            credentials: {
                email: {
                    label: 'Email',
                    type: 'email',
                    placeholder: 'example@example.com',
                },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials): Promise<any> {
                if (!credentials?.email || !credentials.password) {
                    return null;
                }

                const user = await MyPrismaClient().user.findUnique({
                    where: {
                        email: credentials.email,
                    },
                });

                if (!user || !(await compare(credentials.password, user.password))) {
                    return null;
                }

                return {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    admin: user.admin,
                    teacher: user.teacher,
                    forename: user.forename,
                    surename: user.surename,
                };
            },
        }),
    ],
    callbacks: {
        session: ({ session, token }) => {
            // console.log('Session Callback', { session, token });
            return {
                ...session,
                user: {
                    ...session.user,
                    id: token.id,
                    admin: token.admin,
                    teacher: token.teacher,
                    forename: token.forename,
                    surename: token.surename,
                },
            };
        },
        jwt: ({ token, user }) => {
            // console.log('JWT Callback', { token, user });
            if (user) {
                const u = user as unknown as any;
                return {
                    ...token,
                    id: u.id,
                    admin: u.admin,
                    teacher: u.teacher,
                    forename: u.forename,
                    surename: u.surename,
                };
            }
            return token;
        },
    },
};
