import MyPrismaClient from '@/utils/prisma-client';
import { NextRequest, NextResponse } from 'next/server';

// Next.js 16 app routes now provide params as a Promise in the proxy/middleware pipeline.
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;

    try {
        const access = await MyPrismaClient().access.findUnique({
            where: {
                token: token.toString().toUpperCase(),
            },
        });

        if (access) {
            const currentDate = new Date();

            // Check if current date is between startDate and endDate
            if (access.startDate <= currentDate && access.endDate >= currentDate) {
                // Check if current weekday is set to true within the response
                const currentWeekday = currentDate.toLocaleString('en-US', { weekday: 'long' }).toLowerCase();

                // -1 not found
                // 1 expired
                // 2 not valid today (to early)
                // 3 valid (matching weekday)
                // 4 valid (not matching weekday)
                if (access[currentWeekday as keyof typeof access]) {
                    return NextResponse.json({ ...access, valid: 3, message: 'Join Server' }); // 2 valid (matching weekday)
                } else {
                    return NextResponse.json({ ...access, valid: 4, message: 'Not valid today' }); // 3 valid (not matching weekday)
                }
            } else if (access.endDate < currentDate) {
                return NextResponse.json({ ...access, valid: 1, message: 'Token expired' }); // 0 expired
            } else if (access.startDate > currentDate) {
                return NextResponse.json({ ...access, valid: 2, message: 'Not valid today' }); // 1 not valid today (to early)
            }
        }

        return NextResponse.json({ valid: -1, message: 'Token invalid' }); // -1 not found
    } catch (err: any) {
        return NextResponse.json({ valid: -1, message: 'Token invalid' }); // -1 not found
    }
}
