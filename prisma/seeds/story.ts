import { PrismaClient } from '@prisma/client';

export async function seedStory(prisma: PrismaClient) {
    const stories = [
        {
            token: 'FOREST',
            title: 'Die verlorene Laterne',
            subtitle: 'Eine kleine VR-Abenteuerreise',
            items: [
                {
                    orderNumber: 1,
                    instructionText: 'Begrüßung: Sage freundlich "Hallo" zur Assistentin, damit die Reise beginnt.',
                    successText: 'Super! Deine Begrüßung ist angekommen. Die Reise kann losgehen.',
                    errorText: 'Ich habe keine Begrüßung verstanden. Versuche es mit "Hallo" oder "Guten Tag".',
                    helpText: 'Sprich klar und deutlich. Ein einfaches "Hallo" reicht aus.',
                    talkToAssistantExpectedResult: 'Der Nutzer sagt eine gängige Begrüßung (z. B. "Hallo", "Hi", "Guten Tag").',
                },
                {
                    orderNumber: 2,
                    instructionText: 'Sage den Satz: "Ich bin bereit". So öffnen wir das Tor zum Wald.',
                    successText: 'Perfekt, das Tor öffnet sich. Weiter geht’s in den Wald!',
                    errorText: 'Ich habe nicht gehört, dass du bereit bist. Sage bitte: "Ich bin bereit".',
                    helpText: 'Wiederhole wörtlich: "Ich bin bereit".',
                    talkToAssistantExpectedResult: 'Der Nutzer sagt sinngemäß, dass er bereit ist (idealerweise genau "Ich bin bereit").',
                },
                {
                    orderNumber: 3,
                    instructionText: 'Nenne deine Lieblingsfarbe. Damit finden wir die richtige Spur.',
                    successText: 'Schöne Wahl! Wir folgen nun der Spur in deiner Farbe.',
                    errorText: 'Ich habe keine Farbe verstanden. Nenne bitte eine Farbe wie Rot, Blau oder Grün.',
                    helpText: 'Sage eine einzelne Farbe, z. B. "Blau".',
                    talkToAssistantExpectedResult: 'Der Nutzer nennt eine gängige Farbe (z. B. Rot/Grün/Blau/Gelb/Lila/Orange/Schwarz/Weiß).',
                },
                {
                    orderNumber: 4,
                    instructionText: 'Zähle langsam bis drei: "Eins, zwei, drei". Das beruhigt die Waldgeister.',
                    successText: 'Gut gezählt! Die Waldgeister sind beruhigt.',
                    errorText: 'Ich habe kein vollständiges Zählen gehört. Versuche es mit "Eins, zwei, drei".',
                    helpText: 'Sage die Worte nacheinander und deutlich: "Eins, zwei, drei".',
                    talkToAssistantExpectedResult: 'Der Nutzer zählt verständlich bis drei (alle drei Zahlen in korrekter Reihenfolge).',
                },
                {
                    orderNumber: 5,
                    instructionText: 'Sage das Codewort: "Laterne". Dadurch leuchtet unser Weg heller.',
                    successText: 'Das Codewort hat gewirkt. Ein warmes Licht erscheint.',
                    errorText: 'Ich habe das Codewort nicht erkannt. Sage deutlich: "Laterne".',
                    helpText: 'Sprich nur ein Wort: "Laterne".',
                    talkToAssistantExpectedResult: 'Der Nutzer spricht das Wort "Laterne" klar und verständlich aus.',
                },
                {
                    orderNumber: 6,
                    instructionText: 'Bitte um Hilfe, indem du sagst: "Kannst du mir helfen?"',
                    successText: 'Gern, ich helfe dir. Ein Pfad tut sich auf.',
                    errorText: 'Ich habe keine Bitte um Hilfe gehört. Sage: "Kannst du mir helfen?"',
                    helpText: 'Formuliere eine klare Bitte um Hilfe. Der genaue Satz ist ideal.',
                    talkToAssistantExpectedResult: 'Der Nutzer bittet explizit um Hilfe (Frageform; enthält "helfen").',
                },
                {
                    orderNumber: 7,
                    instructionText: 'Beschreibe in einem kurzen Satz, was du vor dir siehst.',
                    successText: 'Danke, die Beschreibung hilft mir, dich zu führen.',
                    errorText: 'Ich habe keine Beschreibung verstanden. Erzähle in einem Satz, was du siehst.',
                    helpText: 'Ein kurzer, einfacher Satz genügt, z. B. "Ich sehe einen Baum".',
                    talkToAssistantExpectedResult: 'Der Nutzer gibt eine sinnvolle visuelle Beschreibung (Subjekt + Verb + Objekt genügt).',
                },
                {
                    orderNumber: 8,
                    instructionText: 'Wiederhole den Satz: "Ich folge dem Licht".',
                    successText: 'Prima, wir bleiben auf Kurs und folgen dem Licht.',
                    errorText: 'Ich habe den Satz nicht klar verstanden. Wiederhole: "Ich folge dem Licht".',
                    helpText: 'Sprich den Satz vollständig und deutlich nach.',
                    talkToAssistantExpectedResult: 'Der Nutzer wiederholt den Satz vollständig oder sinngemäß mit gleicher Intention.',
                },
                {
                    orderNumber: 9,
                    instructionText: 'Bedanke dich für die Unterstützung. Ein einfaches "Danke" reicht.',
                    successText: 'Gern geschehen! Dankbarkeit öffnet das letzte Tor.',
                    errorText: 'Ich habe keinen Dank gehört. Sage bitte "Danke" oder eine ähnliche Formulierung.',
                    helpText: 'Ein kurzes "Danke" ist vollkommen ausreichend.',
                    talkToAssistantExpectedResult: 'Der Nutzer äußert Dankbarkeit ("Danke", "Vielen Dank", o. ä.).',
                },
                {
                    orderNumber: 10,
                    instructionText: 'Beende die Reise mit den Worten: "Bis zum nächsten Mal".',
                    successText: 'Wunderbar! Die Reise ist abgeschlossen. Bis bald!',
                    errorText: 'Ich habe den Abschlusssatz nicht gehört. Sage bitte: "Bis zum nächsten Mal".',
                    helpText: 'Sprich den Abschlusssatz vollständig aus.',
                    talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich sinngemäß, idealerweise mit "Bis zum nächsten Mal".',
                },
            ],
        },
        {
            token: 'GALAXY',
            title: 'Sternenpfad: Mission im Weltall',
            subtitle: 'Eine kurze VR-Reise durch das All',
            items: [
                {
                    orderNumber: 1,
                    instructionText: 'Begrüße die Missions-KI mit "Guten Tag". Damit startet die Mission.',
                    successText: 'Mission gestartet. Willkommen an Bord!',
                    errorText: 'Keine Begrüßung erkannt. Sage "Guten Tag" oder "Hallo".',
                    helpText: 'Ein kurzes "Guten Tag" oder "Hallo" ist ausreichend.',
                    talkToAssistantExpectedResult: 'Der Nutzer sagt eine höfliche Begrüßung (z. B. "Guten Tag", "Hallo").',
                },
                {
                    orderNumber: 2,
                    instructionText: 'Sag laut: "Countdown starten". So aktivierst du den Startsequenz.',
                    successText: 'Startsequenz aktiviert. Bereit für den nächsten Schritt.',
                    errorText: 'Startbefehl nicht verstanden. Sage "Countdown starten".',
                    helpText: 'Sprich den kompletten Satz "Countdown starten".',
                    talkToAssistantExpectedResult: 'Der Nutzer gibt den Startbefehl klar und verständlich.',
                },
                {
                    orderNumber: 3,
                    instructionText: 'Nenne deinen Lieblingsplaneten.',
                    successText: 'Interessante Wahl! Wir richten die Kamera darauf aus.',
                    errorText: 'Kein Planet erkannt. Nenne z. B. "Mars", "Jupiter" oder "Venus".',
                    helpText: 'Sage nur den Namen des Planeten, z. B. "Mars".',
                    talkToAssistantExpectedResult: 'Der Nutzer nennt einen bekannten Planeten (z. B. Mars, Jupiter, Saturn).',
                },
                {
                    orderNumber: 4,
                    instructionText: 'Zähle langsam: "1, 2, 3" – das stabilisiert das Schiff.',
                    successText: 'Stabilisierung erfolgreich. Weiter geht die Reise.',
                    errorText: 'Zählung nicht vollständig. Versuche "1, 2, 3".',
                    helpText: 'Zähle deutlich und in aufsteigender Reihenfolge.',
                    talkToAssistantExpectedResult: 'Der Nutzer zählt verständlich in der richtigen Reihenfolge.',
                },
                {
                    orderNumber: 5,
                    instructionText: 'Sprich das Codewort: "Stern". Das aktiviert den Scanner.',
                    successText: 'Scanner aktiv. Wir können nun die Sterne analysieren.',
                    errorText: 'Codewort nicht erkannt. Sage deutlich: "Stern".',
                    helpText: 'Sprich nur ein Wort: "Stern".',
                    talkToAssistantExpectedResult: 'Der Nutzer spricht das Wort "Stern" klar und verständlich aus.',
                },
                {
                    orderNumber: 6,
                    instructionText: 'Bitte um Unterstützung mit: "Kannst du mir assistieren?"',
                    successText: 'Assistenz aktiviert. Ich helfe dir bei der Mission.',
                    errorText: 'Ich habe keine Assistenz-Anfrage gehört. Sage "Kannst du mir assistieren?"',
                    helpText: 'Nutze die Frageformulierung, so wird die Hilfsfunktion aktiviert.',
                    talkToAssistantExpectedResult: 'Der Nutzer bittet eindeutig um Assistenz (Frageformulierung mit "assistieren"/"helfen").',
                },
                {
                    orderNumber: 7,
                    instructionText: 'Beschreibe kurz, was du durch das Fenster siehst.',
                    successText: 'Danke, deine Beschreibung hilft bei der Orientierung.',
                    errorText: 'Keine Beschreibung erkannt. Erzähle kurz, was du siehst.',
                    helpText: 'Ein kurzer Satz wie "Ich sehe viele Sterne" genügt.',
                    talkToAssistantExpectedResult: 'Der Nutzer gibt eine kurze visuelle Beschreibung (Subjekt + Verb).',
                },
                {
                    orderNumber: 8,
                    instructionText: 'Wiederhole den Satz: "Ich folge dem Sternenpfad".',
                    successText: 'Bestätigt. Kurs auf Sternenpfad gesetzt.',
                    errorText: 'Satz nicht klar verstanden. Wiederhole: "Ich folge dem Sternenpfad".',
                    helpText: 'Sprich den Satz vollständig und deutlich.',
                    talkToAssistantExpectedResult: 'Der Nutzer wiederholt den Satz vollständig oder sinngemäß.',
                },
                {
                    orderNumber: 9,
                    instructionText: 'Bedanke dich bei der Crew mit einem kurzen "Danke".',
                    successText: 'Crew bedankt sich. Wir nähern uns dem Ziel.',
                    errorText: 'Kein Dank erkannt. Sage "Danke" oder "Vielen Dank".',
                    helpText: 'Ein kurzes "Danke" ist völlig ausreichend.',
                    talkToAssistantExpectedResult: 'Der Nutzer äußert Dankbarkeit ("Danke", "Vielen Dank").',
                },
                {
                    orderNumber: 10,
                    instructionText: 'Beende die Mission mit "Ende der Mission".',
                    successText: 'Mission beendet. Willkommen zurück auf der Erde.',
                    errorText: 'Abschluss nicht erkannt. Sage "Ende der Mission".',
                    helpText: 'Sprich den Abschlusssatz vollständig aus.',
                    talkToAssistantExpectedResult: 'Der Nutzer beendet die Mission ausdrücklich (z. B. "Ende der Mission").',
                },
            ],
        },
    ];

    for (const s of stories) {
        const existing = await prisma.story.findUnique({
            where: { token: s.token },
            include: { storyItems: true },
        });

        if (existing) {
            await prisma.story.update({
                where: { token: s.token },
                data: {
                    title: s.title,
                    subtitle: s.subtitle,
                    storyItems: {
                        deleteMany: {},
                        create: s.items,
                    },
                },
            });
        } else {
            await prisma.story.create({
                data: {
                    token: s.token,
                    title: s.title,
                    subtitle: s.subtitle,
                    storyItems: { create: s.items },
                },
            });
        }
    }
}
