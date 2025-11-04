import { PrismaClient } from '@prisma/client';

export async function seedDefaultRuleSet(prisma: PrismaClient) {
    const name = 'Default KI Rules';

    const generalRules = `
- Halte die Antwort sehr kurz (max. 2 Sätze, ca. 10–15 Sekunden Sprechdauer).
- Genau eines von success/needHelp/error ist true; die anderen sind false.
- Formuliere answer immer freundlich, knapp, in Deutsch und in der Rolle des KI-Avatars; gehe dabei auf die Nutzerantwort ein.
- Passt die Antwort nicht zur Fragestellung, reagiere kurz (verständnisvoll/interessiert) und lenke dann zurück zur Fragestellung.
- Beziehe dich auf die aktuellen Angaben (und das vorangegangene Gespräch); kein neues Thema einführen.
- Personalisierung: Wenn Details aus der Nutzerantwort hervorgehen (z. B. Name, Herkunft, Zustimmung), spiegele sie kurz im answer, bevor du knapp weitermachst.
- Smalltalk: Wenn allowSmalltalk = true, ist ein kurzer, thematisch passender, positiver Ein-Satz-Smalltalk erlaubt, bevor du zum nächsten Schritt überleitest.`;

    const successRules = `
- Success ist true, wenn die Nutzerantwort ausreichend korrekt ist, um talkToAssistantExpectedResult zu erfüllen.
- Bestätige kurz und leite prägnant weiter (keine langen Monologe).
- Nutze successText als Grundlage und beziehe die Nutzerantwort ein. Wenn die Nutzerantwort eine Frage ist, beantworte sie korrekt.`;

    const helpRules = `
- Gib höchstens EIN kurzes Beispiel (ein Satz) und EINE Satzschablone (mit Platzhaltern wie [dein ...]); vermeide lange Listen.
- Nutze helpText nur als inhaltliche Orientierung – paraphrasiere in eigenen Worten, wiederhole ihn niemals wörtlich.
- Gib 1–2 Strategietipps (worauf achten). Verrate niemals die Lösung.
- Hilfe-Eskalation: Mit höherem helpLevel mehr Strukturhilfen, aber weiterhin keine Lösung.`;

    const errorRules = `
- Verwende errorText als Basis – knapp, konstruktiv.
- Fehlen nur noch Teile, um talkToAssistantExpectedResult zu erfüllen, dann gehe nur auf die fehlenden Parts ein.`;

    const ruleSet = await prisma.ruleSet.upsert({
        where: { name },
        update: {
            generalRules: generalRules.trim(),
            successRules: successRules.trim(),
            helpRules: helpRules.trim(),
            errorRules: errorRules.trim(),
        },
        create: {
            name,
            description: 'Standardregeln für VR-Dialogauswertung',
            generalRules: generalRules.trim(),
            successRules: successRules.trim(),
            helpRules: helpRules.trim(),
            errorRules: errorRules.trim(),
        },
    });

    // Ordne allen vorhandenen Stories das Default-Rule-Set zu (nur wo noch keins gesetzt ist)
    await prisma.story.updateMany({
        data: { ruleSetId: ruleSet.id },
        where: { OR: [{ ruleSetId: null }, { ruleSetId: { equals: undefined as any } }] as any },
    });

    return ruleSet;
}
