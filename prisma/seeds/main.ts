import { PrismaClient } from '@prisma/client';
import { seedStory } from './story';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const start = new Date();
    console.log('Seeding database...');

    const admin = await prisma.user.upsert({
        where: { email: 'admin@guudevr.de' },
        update: {},
        create: {
            email: 'admin@guudevr.de',
            name: 'Admin',
            password: await hash('GuudeVR', 2),
            admin: true,
            teacher: false,
        },
    });

    // Seed demo story with 10 story items
    await seedStory(prisma);

    const end = new Date();
    console.log(`Seeding completed: ${end.getTime() - start.getTime()}ms`);
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });
