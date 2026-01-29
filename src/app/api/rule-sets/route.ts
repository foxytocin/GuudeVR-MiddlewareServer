export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { canCreateOrEditStories, getSessionUser } from '@/utils/permissions';

export async function GET() {
  noStore();
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 });

  try {
    const whereClause = sessionUser.admin
      ? {}
      : {
          OR: [
            { createdById: sessionUser.id },
            { createdById: null }, // globale/Default Rule-Sets zulassen
            {
              createdBy: {
                admin: true,
              },
            },
          ],
        };

    const ruleSets = await MyPrismaClient().ruleSet.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        name: true,
        description: true,
        generalRules: true,
        successRules: true,
        helpRules: true,
        errorRules: true,
        createdById: true,
        createdBy: {
          select: {
            id: true,
            admin: true,
          },
        },
      },
    });
    return NextResponse.json(ruleSets ?? []);
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 });
  if (!canCreateOrEditStories(sessionUser)) return NextResponse.json({ error: 'Keine Berechtigung für Rule-Sets' }, { status: 403 });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description : undefined;
  const generalRules = typeof body?.generalRules === 'string' ? body.generalRules : '';
  const successRules = typeof body?.successRules === 'string' ? body.successRules : '';
  const helpRules = typeof body?.helpRules === 'string' ? body.helpRules : '';
  const errorRules = typeof body?.errorRules === 'string' ? body.errorRules : '';

  if (!name) return NextResponse.json({ error: 'name ist erforderlich' }, { status: 400 });
  if (!generalRules) return NextResponse.json({ error: 'generalRules ist erforderlich' }, { status: 400 });
  if (!successRules) return NextResponse.json({ error: 'successRules ist erforderlich' }, { status: 400 });
  if (!helpRules) return NextResponse.json({ error: 'helpRules ist erforderlich' }, { status: 400 });
  if (!errorRules) return NextResponse.json({ error: 'errorRules ist erforderlich' }, { status: 400 });

  try {
    const created = await MyPrismaClient().ruleSet.create({
      data: {
        name,
        ...(description ? { description } : {}),
        generalRules,
        successRules,
        helpRules,
        errorRules,
        createdById: sessionUser.id,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
