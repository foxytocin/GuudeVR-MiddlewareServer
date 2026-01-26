import { PrismaClient } from '@prisma/client';
import { seedStory } from './story';
import { seedDefaultRuleSet, seedGrumpyRuleSet } from './ruleset';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const start = new Date();
    console.log('Seeding database...');

    // Optional: full wipe before seeding to start from a clean slate
    await clearDatabase();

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

    const user1 = await prisma.user.upsert({
        where: { email: 'user@h-da.de' },
        update: {},
        create: {
            email: 'user@h-da.de',
            name: 'HDA User',
            password: await hash('HDAUser', 2),
            admin: false,
            teacher: true,
        },
    });

    const user2 = await prisma.user.upsert({
        where: { email: 'user@lmu.de' },
        update: {},
        create: {
            email: 'user@lmu.de',
            name: 'LMU User',
            password: await hash('LMUUser', 2),
            admin: false,
            teacher: true,
        },
    });

    // Seed demo story with 10 story items
    // await seedStory(prisma);

    // Seed default rule set and assign to all stories (if missing)
    await seedDefaultRuleSet(prisma);
    await seedGrumpyRuleSet(prisma);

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

/**
 * Deletes all application data in a safe order to satisfy FK constraints.
 * Intended for development seeding only.
 */
async function clearDatabase() {
    console.log('Clearing database before seed...');
    try {
        // Delete children before parents to respect relations
        const delStoryItems = await prisma.storyItem.deleteMany({});
        const delStories = await prisma.story.deleteMany({});
        const delRuleSets = await prisma.ruleSet.deleteMany({});
        const delImages = await prisma.image.deleteMany({});
        const delLessons = await prisma.lesson.deleteMany({});
        const delAccess = await prisma.access.deleteMany({});
        const delUsers = await prisma.user.deleteMany({});

        console.log(`Deleted: storyItems=${delStoryItems.count}, stories=${delStories.count}, ruleSets=${delRuleSets.count}, images=${delImages.count}, lessons=${delLessons.count}, access=${delAccess.count}, users=${delUsers.count}`);
    } catch (err) {
        console.warn('Database clear encountered an issue:', err);
        throw err;
    }
}
