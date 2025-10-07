import { PrismaClient } from '@prisma/client';

export async function seedStory(prisma: PrismaClient) {
  const token = 'demo-forest-quest';

  const title = 'Die verlorene Laterne';
  const subtitle = 'Eine kleine VR-Abenteuerreise';

  const items = [
    {
      orderNumber: 1,
      instructionText:
        'Begrüßung: Sage freundlich "Hallo" zur Assistentin, damit die Reise beginnt.',
      successText:
        'Super! Deine Begrüßung ist angekommen. Die Reise kann losgehen.',
      errorText:
        'Ich habe keine Begrüßung verstanden. Versuche es mit "Hallo" oder "Guten Tag".',
      helpText:
        'Sprich klar und deutlich. Ein einfaches "Hallo" reicht aus.',
      talkToAssistantExpectedResult:
        'Der Nutzer sagt eine gängige Begrüßung (z. B. "Hallo", "Hi", "Guten Tag").',
    },
    {
      orderNumber: 2,
      instructionText:
        'Sage den Satz: "Ich bin bereit". So öffnen wir das Tor zum Wald.',
      successText:
        'Perfekt, das Tor öffnet sich. Weiter geht’s in den Wald!',
      errorText:
        'Ich habe nicht gehört, dass du bereit bist. Sage bitte: "Ich bin bereit".',
      helpText:
        'Wiederhole wörtlich: "Ich bin bereit".',
      talkToAssistantExpectedResult:
        'Der Nutzer sagt sinngemäß, dass er bereit ist (idealerweise genau "Ich bin bereit").',
    },
    {
      orderNumber: 3,
      instructionText:
        'Nenne deine Lieblingsfarbe. Damit finden wir die richtige Spur.',
      successText:
        'Schöne Wahl! Wir folgen nun der Spur in deiner Farbe.',
      errorText:
        'Ich habe keine Farbe verstanden. Nenne bitte eine Farbe wie Rot, Blau oder Grün.',
      helpText:
        'Sage eine einzelne Farbe, z. B. "Blau".',
      talkToAssistantExpectedResult:
        'Der Nutzer nennt eine gängige Farbe (z. B. Rot/Grün/Blau/Gelb/Lila/Orange/Schwarz/Weiß).',
    },
    {
      orderNumber: 4,
      instructionText:
        'Zähle langsam bis drei: "Eins, zwei, drei". Das beruhigt die Waldgeister.',
      successText:
        'Gut gezählt! Die Waldgeister sind beruhigt.',
      errorText:
        'Ich habe kein vollständiges Zählen gehört. Versuche es mit "Eins, zwei, drei".',
      helpText:
        'Sage die Worte nacheinander und deutlich: "Eins, zwei, drei".',
      talkToAssistantExpectedResult:
        'Der Nutzer zählt verständlich bis drei (alle drei Zahlen in korrekter Reihenfolge).',
    },
    {
      orderNumber: 5,
      instructionText:
        'Sage das Codewort: "Laterne". Dadurch leuchtet unser Weg heller.',
      successText:
        'Das Codewort hat gewirkt. Ein warmes Licht erscheint.',
      errorText:
        'Ich habe das Codewort nicht erkannt. Sage deutlich: "Laterne".',
      helpText:
        'Sprich nur ein Wort: "Laterne".',
      talkToAssistantExpectedResult:
        'Der Nutzer spricht das Wort "Laterne" klar und verständlich aus.',
    },
    {
      orderNumber: 6,
      instructionText:
        'Bitte um Hilfe, indem du sagst: "Kannst du mir helfen?"',
      successText:
        'Gern, ich helfe dir. Ein Pfad tut sich auf.',
      errorText:
        'Ich habe keine Bitte um Hilfe gehört. Sage: "Kannst du mir helfen?"',
      helpText:
        'Formuliere eine klare Bitte um Hilfe. Der genaue Satz ist ideal.',
      talkToAssistantExpectedResult:
        'Der Nutzer bittet explizit um Hilfe (Frageform; enthält "helfen").',
    },
    {
      orderNumber: 7,
      instructionText:
        'Beschreibe in einem kurzen Satz, was du vor dir siehst.',
      successText:
        'Danke, die Beschreibung hilft mir, dich zu führen.',
      errorText:
        'Ich habe keine Beschreibung verstanden. Erzähle in einem Satz, was du siehst.',
      helpText:
        'Ein kurzer, einfacher Satz genügt, z. B. "Ich sehe einen Baum".',
      talkToAssistantExpectedResult:
        'Der Nutzer gibt eine sinnvolle visuelle Beschreibung (Subjekt + Verb + Objekt genügt).',
    },
    {
      orderNumber: 8,
      instructionText:
        'Wiederhole den Satz: "Ich folge dem Licht".',
      successText:
        'Prima, wir bleiben auf Kurs und folgen dem Licht.',
      errorText:
        'Ich habe den Satz nicht klar verstanden. Wiederhole: "Ich folge dem Licht".',
      helpText:
        'Sprich den Satz vollständig und deutlich nach.',
      talkToAssistantExpectedResult:
        'Der Nutzer wiederholt den Satz vollständig oder sinngemäß mit gleicher Intention.',
    },
    {
      orderNumber: 9,
      instructionText:
        'Bedanke dich für die Unterstützung. Ein einfaches "Danke" reicht.',
      successText:
        'Gern geschehen! Dankbarkeit öffnet das letzte Tor.',
      errorText:
        'Ich habe keinen Dank gehört. Sage bitte "Danke" oder eine ähnliche Formulierung.',
      helpText:
        'Ein kurzes "Danke" ist vollkommen ausreichend.',
      talkToAssistantExpectedResult:
        'Der Nutzer äußert Dankbarkeit ("Danke", "Vielen Dank", o. ä.).',
    },
    {
      orderNumber: 10,
      instructionText:
        'Beende die Reise mit den Worten: "Bis zum nächsten Mal".',
      successText:
        'Wunderbar! Die Reise ist abgeschlossen. Bis bald!',
      errorText:
        'Ich habe den Abschlusssatz nicht gehört. Sage bitte: "Bis zum nächsten Mal".',
      helpText:
        'Sprich den Abschlusssatz vollständig aus.',
      talkToAssistantExpectedResult:
        'Der Nutzer verabschiedet sich sinngemäß, idealerweise mit "Bis zum nächsten Mal".',
    },
  ];

  const existing = await prisma.story.findUnique({
    where: { token },
    include: { storyItems: true },
  });

  if (existing) {
    await prisma.story.update({
      where: { token },
      data: {
        title,
        subtitle,
        storyItems: {
          deleteMany: {},
          create: items,
        },
      },
    });
  } else {
    await prisma.story.create({
      data: {
        token,
        title,
        subtitle,
        storyItems: { create: items },
      },
    });
  }
}

