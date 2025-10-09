import { PrismaClient } from '@prisma/client';

export async function seedStory(prisma: PrismaClient) {
    const stories = [
        // Hotelbewerbung (Vorstellungsgespräch an der Rezeption)
        {
            token: 'HOTEL',
            title: 'Hotelbewerbung',
            subtitle: 'Vorstellungsgespräch an der Rezeption',
            description:
                'An der Rezeption eines Hotels stellen Sie sich für eine Stelle vor. Sie melden sich freundlich an, nennen Ihr Anliegen, beantworten Fragen zu Erfahrung und Motivation, klären organisatorische Punkte und verabschieden sich höflich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag und herzlich willkommen im Hotel. Womit kann ich Ihnen helfen?', successText: 'Freut mich, Sie kennenzulernen. Ich trage Ihr Anliegen direkt ein.', errorText: 'Bitte nennen Sie Ihr Anliegen kurz und deutlich.', helpText: 'Zum Beispiel: „Ich habe einen Termin zum Vorstellungsgespräch.“', talkToAssistantExpectedResult: 'Der Nutzer nennt das Anliegen (Termin zum Vorstellungsgespräch).' },
                { orderNumber: 2, instructionText: 'Wie ist Ihr vollständiger Name, damit ich Sie im System finde?', successText: 'Vielen Dank, ich habe Ihren Namen gefunden.', errorText: 'Bitte nennen Sie Vor- und Nachnamen.', helpText: 'Zum Beispiel: „Ich heiße Alex Muster.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Vor- und Nachnamen.' },
                { orderNumber: 3, instructionText: 'Könnten Sie mir bitte kurz schildern, auf welche Stelle Sie sich bewerben?', successText: 'Alles klar, die Stelle habe ich zugeordnet.', errorText: 'Bitte nennen Sie die konkrete Position.', helpText: 'Zum Beispiel: „Rezeptionist:in in Vollzeit.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die konkrete Stelle.' },
                { orderNumber: 4, instructionText: 'Was motiviert Sie besonders an dieser Tätigkeit? Nennen Sie bitte ein bis zwei Gründe.', successText: 'Das klingt sehr überzeugend. Danke für die Einblicke.', errorText: 'Bitte nennen Sie kurz ein bis zwei Gründe.', helpText: 'Zum Beispiel: „Kontakt mit Gästen, abwechslungsreiche Aufgaben.“', talkToAssistantExpectedResult: 'Der Nutzer nennt 1–2 Motivationsgründe in ein bis zwei Sätzen.' },
                { orderNumber: 5, instructionText: 'Haben Sie bereits Erfahrung an der Rezeption oder im Kundenservice? Bitte kurz beschreiben.', successText: 'Verstanden, danke für die Zusammenfassung Ihrer Erfahrung.', errorText: 'Bitte geben Sie einen kurzen Überblick Ihrer Erfahrung.', helpText: 'Zum Beispiel: „Ein Jahr Rezeption, Reservierungen, Gästebetreuung.“', talkToAssistantExpectedResult: 'Der Nutzer beschreibt knapp seine Erfahrung (1–2 Sätze).' },
                { orderNumber: 6, instructionText: 'Welche Stärken bringen Sie mit, die für diese Stelle hilfreich sind?', successText: 'Sehr gut, diese Stärken passen prima ins Profil.', errorText: 'Bitte nennen Sie ein bis zwei passende Stärken.', helpText: 'Zum Beispiel: „Zuverlässigkeit, Freundlichkeit, Organisation.“', talkToAssistantExpectedResult: 'Der Nutzer nennt 1–2 Stärken in einem Satz.' },
                { orderNumber: 7, instructionText: 'Gibt es organisatorische Wünsche, die wir beachten sollten (z. B. Arbeitszeiten)?', successText: 'Danke für den Hinweis, ich notiere das entsprechend.', errorText: 'Ein kurzer Hinweis genügt – oder „nein, danke“.', helpText: 'Zum Beispiel: „Frühe Schichten sind ideal.“', talkToAssistantExpectedResult: 'Der Nutzer nennt ggf. eine organisatorische Präferenz.' },
                { orderNumber: 8, instructionText: 'Fassen Sie bitte in einem Satz zusammen, was Ihnen an der Stelle am wichtigsten ist.', successText: 'Verstanden, ich nehme das so auf.', errorText: 'Bitte eine kurze Zusammenfassung (1 Satz).', helpText: 'Ein Satz mit dem wichtigsten Punkt.', talkToAssistantExpectedResult: 'Der Nutzer fasst das Wichtigste in einem Satz zusammen.' },
                { orderNumber: 9, instructionText: 'Haben Sie noch eine Frage an uns, die wir vorab klären sollten?', successText: 'Gerne, ich beantworte Ihre Frage direkt.', errorText: 'Eine kurze Frage genügt – oder „nein, danke“.', helpText: 'Zum Beispiel: „Wie sieht die Einarbeitung aus?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Rückfrage oder verneint höflich.' },
                { orderNumber: 10, instructionText: 'Vielen Dank für das Gespräch. Möchten Sie sich noch kurz verabschieden?', successText: 'Freut mich sehr – wir melden uns zeitnah bei Ihnen.', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank und auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich in einem kurzen Satz.' },
            ],
        },
        // Arztbesuch (Termin beim Hausarzt)
        {
            token: 'ARZT',
            title: 'Arztbesuch',
            subtitle: 'Termin beim Hausarzt',
            description:
                'Beim Hausarzt schildern Sie Ihr Anliegen, beantworten Nachfragen zu Symptomen, nennen Vorerkrankungen und vereinbaren das weitere Vorgehen. Das Gespräch ist freundlich, strukturiert und endet mit einer kurzen Verabschiedung.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag. Womit kann ich Ihnen heute helfen?', successText: 'Danke, Ihr Anliegen ist notiert.', errorText: 'Bitte nennen Sie kurz Ihr Anliegen.', helpText: 'Zum Beispiel: „Ich habe seit gestern Halsschmerzen.“', talkToAssistantExpectedResult: 'Der Nutzer nennt das Anliegen in einem Satz.' },
                { orderNumber: 2, instructionText: 'Seit wann bestehen die Beschwerden und wie stark sind sie?', successText: 'Verstanden, danke für die Einordnung.', errorText: 'Bitte nennen Sie Dauer und Stärke.', helpText: 'Zum Beispiel: „Seit zwei Tagen, eher mittelstark.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Dauer und Stärke kurz.' },
                { orderNumber: 3, instructionText: 'Gab es besondere Auslöser oder Situationen, in denen es schlimmer wird?', successText: 'Danke, das hilft bei der Einschätzung.', errorText: 'Ein kurzer Hinweis genügt – oder „nein“.', helpText: 'Zum Beispiel: „Beim Schlucken, nach längerem Sprechen.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Auslöser oder verneint knapp.' },
                { orderNumber: 4, instructionText: 'Haben Sie Begleitsymptome bemerkt (z. B. Fieber, Husten)?', successText: 'Alles klar, ich habe es notiert.', errorText: 'Bitte nennen Sie kurz Begleitsymptome oder „keine“.', helpText: 'Ein bis zwei Stichworte genügen.', talkToAssistantExpectedResult: 'Der Nutzer nennt Begleitsymptome oder verneint.' },
                { orderNumber: 5, instructionText: 'Nehmen Sie aktuell Medikamente oder haben Sie Vorerkrankungen, die wir beachten sollten?', successText: 'Danke für die wichtige Information.', errorText: 'Bitte kurz Medikamente/Vorerkrankungen nennen oder verneinen.', helpText: 'Zum Beispiel: „Blutdruckmedikamente, sonst gesund.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Medikamente/Vorerkrankungen kurz.' },
                { orderNumber: 6, instructionText: 'Was erhoffen Sie sich heute – Untersuchung, Beratung oder ein Rezept?', successText: 'In Ordnung, das berücksichtigen wir.', errorText: 'Bitte nennen Sie kurz Ihr Ziel.', helpText: 'Zum Beispiel: „Eine Untersuchung und ggf. eine Empfehlung.“', talkToAssistantExpectedResult: 'Der Nutzer nennt das Ziel kurz.' },
                { orderNumber: 7, instructionText: 'Könnten Sie Ihren Hauptbeschwerdepunkt in einem Satz zusammenfassen?', successText: 'Danke, das ist sehr hilfreich.', errorText: 'Bitte in einem Satz zusammenfassen.', helpText: 'Ein Satz reicht.', talkToAssistantExpectedResult: 'Der Nutzer fasst die Hauptbeschwerde in einem Satz zusammen.' },
                { orderNumber: 8, instructionText: 'Haben Sie noch eine Frage an mich?', successText: 'Gern, ich beantworte Ihre Frage.', errorText: 'Eine kurze Frage genügt – oder „nein, danke“.', helpText: 'Zum Beispiel: „Wie lange sollte ich schonen?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine Frage oder verneint.' },
                { orderNumber: 9, instructionText: 'Ich empfehle eine kurze Untersuchung. Ist das für Sie in Ordnung?', successText: 'Sehr gut, dann machen wir weiter.', errorText: 'Bitte stimmen Sie zu oder fragen Sie nach.', helpText: 'Zum Beispiel: „Ja, in Ordnung.“', talkToAssistantExpectedResult: 'Der Nutzer stimmt zu oder stellt eine Rückfrage.' },
                { orderNumber: 10, instructionText: 'Vielen Dank. Möchten Sie sich noch kurz verabschieden?', successText: 'Danke ebenso – kommen Sie gut nach Hause.', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank und auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Restaurantbesuch (Reservieren und Bestellen)
        {
            token: 'RESTAURANT',
            title: 'Restaurantbesuch',
            subtitle: 'Tisch reservieren und bestellen',
            description:
                'Sie reservieren einen Tisch, werden platziert, bestellen Speisen und Getränke und klären kleine Rückfragen. Das Gespräch bleibt freundlich und endet mit einer kurzen Verabschiedung.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Abend, willkommen im Restaurant. Haben Sie eine Reservierung?', successText: 'Perfekt, ich sehe Ihre Reservierung.', errorText: 'Bitte sagen Sie „ja“ mit Namen oder „nein“.', helpText: 'Zum Beispiel: „Ja, auf den Namen Müller.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt Reservierung mit Namen oder verneint.' },
                { orderNumber: 2, instructionText: 'Wie viele Personen sind Sie und wann möchten Sie gern sitzen?', successText: 'Alles klar, ich finde einen passenden Tisch.', errorText: 'Bitte Personenzahl und Zeit nennen.', helpText: 'Zum Beispiel: „Zwei Personen, 19 Uhr.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Personenzahl und Zeit.' },
                { orderNumber: 3, instructionText: 'Darf ich Ihnen zuerst etwas zu trinken anbieten?', successText: 'Sehr schön, ich notiere die Getränke.', errorText: 'Bitte nennen Sie ein Getränk oder „noch nichts“.', helpText: 'Zum Beispiel: „Ein Wasser und eine Apfelschorle.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Getränke oder lehnt höflich ab.' },
                { orderNumber: 4, instructionText: 'Haben Sie schon eine Essenswahl getroffen? Ein Gericht reicht zunächst.', successText: 'Bestellung aufgenommen – das klingt gut.', errorText: 'Bitte nennen Sie ein Gericht.', helpText: 'Zum Beispiel: „Spaghetti Bolognese.“', talkToAssistantExpectedResult: 'Der Nutzer nennt ein Hauptgericht.' },
                { orderNumber: 5, instructionText: 'Möchten Sie Beilagen oder Besonderheiten hinzufügen (z. B. ohne Zwiebeln)?', successText: 'Danke, ich notiere den Wunsch.', errorText: 'Bitte nennen Sie eine Option oder „nein“.', helpText: 'Zum Beispiel: „Ohne Zwiebeln, extra Salat.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Zusatzwunsch oder verneint.' },
                { orderNumber: 6, instructionText: 'Soll ich Ihnen die Tagesempfehlung kurz beschreiben?', successText: 'Gern, ich erläutere sie sofort.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 7, instructionText: 'Haben Sie Unverträglichkeiten oder etwas, das wir beachten sollten?', successText: 'Vielen Dank, das berücksichtigen wir.', errorText: 'Ein kurzer Hinweis genügt – oder „keine“.', helpText: 'Zum Beispiel: „Glutenfrei, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Unverträglichkeiten oder verneint.' },
                { orderNumber: 8, instructionText: 'Darf es zum Schluss noch ein Dessert oder Kaffee sein?', successText: 'Sehr gern, ich nehme es auf.', errorText: 'Bitte nennen Sie eine Wahl oder „nein, danke“.', helpText: 'Zum Beispiel: „Ein Espresso, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Dessert/Kaffee oder verneint.' },
                { orderNumber: 9, instructionText: 'Ist alles zu Ihrer Zufriedenheit oder haben Sie eine Rückfrage?', successText: 'Freut mich sehr, dass alles passt.', errorText: 'Bitte nennen Sie kurz eine Rückfrage – oder verneinen.', helpText: 'Zum Beispiel: „Alles gut, danke.“', talkToAssistantExpectedResult: 'Der Nutzer äußert Zufriedenheit oder stellt eine kurze Frage.' },
                { orderNumber: 10, instructionText: 'Vielen Dank für Ihren Besuch. Möchten Sie sich noch kurz verabschieden?', successText: 'Vielen Dank – wir wünschen einen schönen Abend.', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank, auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Kinobesuch (Tickets und Snacks)
        {
            token: 'KINO',
            title: 'Kinobesuch',
            subtitle: 'Tickets und Snacks besorgen',
            description:
                'Am Kino-Schalter kaufen Sie Tickets, wählen Sitzplätze, entscheiden sich für Snacks und klären Rückfragen. Am Ende verabschieden Sie sich freundlich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag, für welchen Film und welche Uhrzeit wünschen Sie Tickets?', successText: 'Perfekt, ich habe die Vorstellung gefunden.', errorText: 'Bitte nennen Sie Film und Uhrzeit.', helpText: 'Zum Beispiel: „Film X um 20:00 Uhr.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Film und Uhrzeit.' },
                { orderNumber: 2, instructionText: 'Wie viele Personen sind Sie und haben Sie einen Platzwunsch?', successText: 'Sehr gut, ich reserviere die Plätze entsprechend.', errorText: 'Bitte nennen Sie Anzahl und ggf. Wunsch.', helpText: 'Zum Beispiel: „Zwei Personen, mittig.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Personenzahl und Platzwunsch.' },
                { orderNumber: 3, instructionText: 'Möchten Sie Snacks oder Getränke dazu?', successText: 'Alles klar, ich nehme das dazu.', errorText: 'Bitte nennen Sie etwas oder verneinen.', helpText: 'Zum Beispiel: „Popcorn klein, Cola.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Snack/Drink oder verneint höflich.' },
                { orderNumber: 4, instructionText: 'Darf ich Ihnen unsere Kombi-Angebote kurz erklären?', successText: 'Gern, ich erläutere sie Ihnen.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Nein, danke.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 5, instructionText: 'Bevor ich buche: Möchten Sie noch etwas anpassen?', successText: 'In Ordnung, ich passe es an.', errorText: 'Bitte nennen Sie eine kleine Änderung – oder verneinen.', helpText: 'Zum Beispiel: „Doch lieber ohne Eis.“', talkToAssistantExpectedResult: 'Der Nutzer nennt eine Anpassung oder verneint.' },
                { orderNumber: 6, instructionText: 'Wie möchten Sie bezahlen (EC, Kreditkarte oder bar)?', successText: 'Danke, ich bereite die Zahlung vor.', errorText: 'Bitte eine Zahlungsart nennen.', helpText: 'Zum Beispiel: „Mit EC-Karte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Zahlungsart.' },
                { orderNumber: 7, instructionText: 'Benötigen Sie eine Quittung oder digitaler Beleg?', successText: 'Alles klar, ich füge den Beleg hinzu.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte digital.“', talkToAssistantExpectedResult: 'Der Nutzer wünscht einen Beleg oder verneint.' },
                { orderNumber: 8, instructionText: 'Fassen Sie bitte in einem Satz zusammen, ob alles passt.', successText: 'Freut mich, dann ist alles vorbereitet.', errorText: 'Ein Satz genügt.', helpText: 'Zum Beispiel: „Alles passt, danke.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt in einem Satz.' },
                { orderNumber: 9, instructionText: 'Haben Sie noch eine letzte Frage?', successText: 'Gerne, ich beantworte sie.', errorText: 'Eine kurze Frage genügt – oder „nein, danke“.', helpText: 'Zum Beispiel: „Ab wann ist der Saal offen?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 10, instructionText: 'Vielen Dank und viel Spaß im Film. Möchten Sie sich kurz verabschieden?', successText: 'Danke ebenso – einen tollen Kinoabend!', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Dankeschön, auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Supermarkt (Einkaufen und Bezahlen)
        {
            token: 'SUPERMARKT',
            title: 'Einkaufen im Supermarkt',
            subtitle: 'Produkte finden und bezahlen',
            description:
                'Im Supermarkt fragen Sie nach Produkten, wiegen Obst, informieren sich über Angebote, klären Pfand und bezahlen an der Kasse. Abschließend verabschieden Sie sich freundlich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag! Suchen Sie etwas Bestimmtes? Ich helfe Ihnen gern.', successText: 'Sehr gut, ich zeige Ihnen gleich den Gang.', errorText: 'Bitte nennen Sie kurz, was Sie suchen.', helpText: 'Zum Beispiel: „Wo finde ich Reis?“', talkToAssistantExpectedResult: 'Der Nutzer nennt das gesuchte Produkt.' },
                { orderNumber: 2, instructionText: 'Möchten Sie Obst oder Gemüse wiegen? Ich erkläre Ihnen kurz die Waage.', successText: 'Perfekt, dann klappt es an der Waage.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 3, instructionText: 'Suchen Sie Angebote oder eine günstigere Marke?', successText: 'Alles klar, ich nenne Ihnen eine Alternative.', errorText: 'Bitte nennen Sie kurz Ihren Wunsch.', helpText: 'Zum Beispiel: „Günstige Milch, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer benennt eine Preis-/Markenpräferenz.' },
                { orderNumber: 4, instructionText: 'Benötigen Sie Hilfe bei Pfandflaschen (Rückgabe-Automat)?', successText: 'Gern, ich erkläre Ihnen den Ablauf.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, wo ist der Automat?“', talkToAssistantExpectedResult: 'Der Nutzer fragt nach Hilfe oder verneint.' },
                { orderNumber: 5, instructionText: 'An der Kasse: Möchten Sie bar oder mit Karte zahlen?', successText: 'In Ordnung, ich richte die Zahlung ein.', errorText: 'Bitte nennen Sie die Zahlungsart.', helpText: 'Zum Beispiel: „Mit Karte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Zahlungsart.' },
                { orderNumber: 6, instructionText: 'Brauchen Sie eine Quittung?', successText: 'Alles klar, ich drucke sie aus.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer wünscht eine Quittung oder verneint.' },
                { orderNumber: 7, instructionText: 'Möchten Sie einen Beutel oder haben Sie eine Tasche dabei?', successText: 'Alles klar, ich füge einen Beutel hinzu.', errorText: 'Bitte nennen Sie Ihre Wahl.', helpText: 'Zum Beispiel: „Einen Beutel, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt eine Wahl.' },
                { orderNumber: 8, instructionText: 'Ist der Betrag korrekt oder haben Sie noch eine Frage?', successText: 'Freut mich, dann stimmt alles.', errorText: 'Bitte kurz bestätigen oder nachfragen.', helpText: 'Zum Beispiel: „Alles gut, danke.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt oder stellt eine kurze Frage.' },
                { orderNumber: 9, instructionText: 'Benötigen Sie Hilfe beim Einpacken?', successText: 'Sehr gern, ich helfe Ihnen direkt.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Nein, danke.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 10, instructionText: 'Vielen Dank für Ihren Einkauf. Möchten Sie sich kurz verabschieden?', successText: 'Danke ebenso – einen schönen Tag!', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // ÖPNV (Ticketkauf und Wegbeschreibung)
        {
            token: 'OPNV',
            title: 'ÖPNV und Weg',
            subtitle: 'Ticket kaufen und Strecke klären',
            description:
                'An einem Automaten oder Schalter kaufen Sie ein Ticket, fragen nach der richtigen Linie, Umstiegen und Dauer. Sie erbitten eine kurze Wegbeschreibung und verabschieden sich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag! Wohin möchten Sie fahren?', successText: 'Alles klar, ich schaue die Verbindung nach.', errorText: 'Bitte nennen Sie Ihr Ziel.', helpText: 'Zum Beispiel: „Zum Hauptbahnhof.“', talkToAssistantExpectedResult: 'Der Nutzer nennt das Fahrziel.' },
                { orderNumber: 2, instructionText: 'Möchten Sie ein Einzelticket oder eine Tageskarte?', successText: 'In Ordnung, ich wähle das passende Ticket.', errorText: 'Bitte „Einzelticket“ oder „Tageskarte“ sagen.', helpText: 'Zum Beispiel: „Eine Tageskarte, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Ticketart.' },
                { orderNumber: 3, instructionText: 'Benötigen Sie eine ermäßigte Fahrkarte?', successText: 'Verstanden, ich berücksichtige das.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Nein, normale Karte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht/ verneint kurz.' },
                { orderNumber: 4, instructionText: 'Die Fahrt dauert etwa 20 Minuten mit einem Umstieg. Ist das in Ordnung?', successText: 'Prima, dann passt die Verbindung für Sie.', errorText: 'Bitte kurz zustimmen oder nachfragen.', helpText: 'Zum Beispiel: „Ja, das ist okay.“', talkToAssistantExpectedResult: 'Der Nutzer stimmt zu oder fragt nach.' },
                { orderNumber: 5, instructionText: 'Möchten Sie bar oder mit Karte zahlen?', successText: 'Alles klar, ich bereite die Zahlung vor.', errorText: 'Bitte Zahlungsart nennen.', helpText: 'Zum Beispiel: „Mit Karte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Zahlungsart.' },
                { orderNumber: 6, instructionText: 'Soll ich Ihnen kurz erklären, wo Sie umsteigen müssen?', successText: 'Gerne, ich erkläre es Ihnen auf einen Satz.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 7, instructionText: 'Könnten Sie mir in einem Satz wiederholen, wie Sie fahren?', successText: 'Sehr gut, Sie haben es verstanden.', errorText: 'Bitte in einem Satz wiederholen.', helpText: 'Ein Satz reicht.', talkToAssistantExpectedResult: 'Der Nutzer fasst die Route kurz zusammen.' },
                { orderNumber: 8, instructionText: 'Benötigen Sie noch eine Auskunft zu Abfahrtszeit oder Bahnsteig?', successText: 'Gern, ich sage Ihnen die Information.', errorText: 'Bitte nennen Sie Ihre Frage – oder „nein, danke“.', helpText: 'Zum Beispiel: „Welcher Bahnsteig?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Rückfrage oder verneint.' },
                { orderNumber: 9, instructionText: 'Darf ich das Ticket jetzt ausdrucken/anzeigen?', successText: 'Perfekt, hier ist Ihr Ticket.', errorText: 'Bitte kurz bestätigen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt kurz.' },
                { orderNumber: 10, instructionText: 'Vielen Dank und gute Fahrt! Möchten Sie sich kurz verabschieden?', successText: 'Danke – ich wünsche eine angenehme Reise.', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Bank (Konto eröffnen)
        {
            token: 'BANK',
            title: 'Banktermin',
            subtitle: 'Girokonto eröffnen',
            description:
                'In einer Filiale melden Sie sich an, nennen Ihr Anliegen, besprechen Unterlagen und Konditionen, klären Fragen zur Karte und zum Online-Banking und verabschieden sich freundlich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag, wie kann ich Ihnen helfen?', successText: 'Freut mich, dann schauen wir uns das an.', errorText: 'Bitte nennen Sie kurz Ihr Anliegen.', helpText: 'Zum Beispiel: „Ich möchte ein Konto eröffnen.“', talkToAssistantExpectedResult: 'Der Nutzer nennt das Anliegen Kontoeröffnung.' },
                { orderNumber: 2, instructionText: 'Haben Sie einen Ausweis dabei? Und einen Meldenachweis?', successText: 'Sehr gut, das reicht für den Antrag.', errorText: 'Bitte kurz bestätigen oder nachfragen.', helpText: 'Zum Beispiel: „Ja, ich habe meinen Ausweis dabei.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt Unterlagen oder fragt nach.' },
                { orderNumber: 3, instructionText: 'Bevorzugen Sie ein kostenloses Konto mit digitalen Auszügen?', successText: 'In Ordnung, ich vermerke Ihre Wahl.', errorText: 'Bitte nennen Sie Ihre Präferenz.', helpText: 'Zum Beispiel: „Ja, das passt.“', talkToAssistantExpectedResult: 'Der Nutzer nennt eine Kontopräferenz.' },
                { orderNumber: 4, instructionText: 'Möchten Sie eine EC-/Debitkarte gleich mit beantragen?', successText: 'Sehr gut, ich füge die Karte hinzu.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint höflich.' },
                { orderNumber: 5, instructionText: 'Wünschen Sie Online-Banking? Dann können Sie vieles mobil erledigen.', successText: 'Prima, ich aktiviere das mit.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, gern.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint.' },
                { orderNumber: 6, instructionText: 'Haben Sie Fragen zu Gebühren oder Abhebungen?', successText: 'Gern, ich beantworte die Frage.', errorText: 'Bitte eine kurze Frage nennen – oder verneinen.', helpText: 'Zum Beispiel: „Wie oft kostenlos abheben?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 7, instructionText: 'Bitte bestätigen Sie in einem Satz, dass die Angaben korrekt sind.', successText: 'Danke, ich reiche den Antrag ein.', errorText: 'Bitte in einem Satz bestätigen.', helpText: 'Zum Beispiel: „Die Angaben sind korrekt.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt die Korrektheit in einem Satz.' },
                { orderNumber: 8, instructionText: 'Möchten Sie die Zugangsdaten per Post oder digital erhalten?', successText: 'Alles klar, ich notiere die Option.', errorText: 'Bitte eine Option nennen.', helpText: 'Zum Beispiel: „Digital, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Zustellart.' },
                { orderNumber: 9, instructionText: 'Haben Sie noch eine letzte Frage zur Kontoführung?', successText: 'Sehr gern, ich kläre das.', errorText: 'Eine kurze Frage genügt – oder „nein, danke“.', helpText: 'Zum Beispiel: „Wie ändere ich die PIN?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 10, instructionText: 'Vielen Dank. Möchten Sie sich kurz verabschieden?', successText: 'Danke – wir melden uns mit den Unterlagen.', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank und auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Bürgeramt (Anmeldung/Wohnsitz)
        {
            token: 'AMT',
            title: 'Bürgeramt',
            subtitle: 'Anmeldung und Unterlagen',
            description:
                'Im Bürgeramt melden Sie sich an, nennen Ihr Anliegen, reichen Formulare ein und klären Fragen zu Fristen und Abholung. Das Gespräch endet mit einer freundlichen Verabschiedung.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag, haben Sie einen Termin? Worum geht es?', successText: 'Perfekt, ich habe den Termin gefunden.', errorText: 'Bitte nennen Sie Ihr Anliegen in einem Satz.', helpText: 'Zum Beispiel: „Ich möchte meinen Wohnsitz anmelden.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Anliegen/Termin.' },
                { orderNumber: 2, instructionText: 'Haben Sie Ausweis und Wohnungsgeberbestätigung dabei?', successText: 'Sehr gut, das genügt.', errorText: 'Bitte kurz bestätigen oder verneinen.', helpText: 'Zum Beispiel: „Ja, beides dabei.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt oder verneint.' },
                { orderNumber: 3, instructionText: 'Benötigen Sie Unterstützung beim Formular?', successText: 'Gern, ich helfe Ihnen gleich.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bei der Adresse.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint.' },
                { orderNumber: 4, instructionText: 'Wollen Sie die Meldebescheinigung später abholen oder per Post erhalten?', successText: 'In Ordnung, ich vermerke Ihre Wahl.', errorText: 'Bitte eine Option nennen.', helpText: 'Zum Beispiel: „Per Post.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Zustellung.' },
                { orderNumber: 5, instructionText: 'Könnten Sie in einem Satz bestätigen, dass die Angaben korrekt sind?', successText: 'Danke, ich reiche alles ein.', errorText: 'Bitte in einem Satz bestätigen.', helpText: 'Zum Beispiel: „Ja, die Angaben stimmen.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt Korrektheit (1 Satz).'},
                { orderNumber: 6, instructionText: 'Haben Sie Fragen zu Gebühren oder Bearbeitungszeit?', successText: 'Gern, ich beantworte das.', errorText: 'Bitte eine kurze Frage nennen – oder verneinen.', helpText: 'Zum Beispiel: „Wie lange dauert es?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 7, instructionText: 'Möchten Sie eine beglaubigte Kopie? Falls ja, von welchem Dokument?', successText: 'Alles klar, ich fertige die Kopie an.', errorText: 'Bitte „ja + Dokument“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, vom Ausweis.“', talkToAssistantExpectedResult: 'Der Nutzer wünscht Kopie oder verneint.' },
                { orderNumber: 8, instructionText: 'Fassen Sie bitte in einem Satz zusammen, ob alles vollständig ist.', successText: 'Sehr gut, dann sind wir fertig.', errorText: 'Bitte eine kurze Zusammenfassung geben.', helpText: 'Zum Beispiel: „Alles vollständig.“', talkToAssistantExpectedResult: 'Der Nutzer bestätigt Vollständigkeit (1 Satz).'},
                { orderNumber: 9, instructionText: 'Brauchen Sie noch einen weiteren Termin (z. B. Ausweisbeantragung)?', successText: 'Gern, ich notiere den Terminwunsch.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte für nächste Woche.“', talkToAssistantExpectedResult: 'Der Nutzer wünscht Termin oder verneint.' },
                { orderNumber: 10, instructionText: 'Vielen Dank. Möchten Sie sich kurz verabschieden?', successText: 'Danke – einen angenehmen Tag!', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Wohnung (Besichtigung)
        {
            token: 'WOHNUNG',
            title: 'Wohnungsbesichtigung',
            subtitle: 'Fragen an den Vermieter',
            description:
                'Bei einer Wohnungsbesichtigung melden Sie sich an, stellen Fragen zu Miete, Nebenkosten und Ausstattung, klären Unterlagen und nächste Schritte und verabschieden sich freundlich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag, sind Sie zur Besichtigung angemeldet? Wie ist Ihr Name?', successText: 'Willkommen, ich setze Sie auf die Liste.', errorText: 'Bitte nennen Sie Ihren Namen.', helpText: 'Zum Beispiel: „Ich bin Alex Muster.“', talkToAssistantExpectedResult: 'Der Nutzer nennt den Namen.' },
                { orderNumber: 2, instructionText: 'Haben Sie eine spezielle Frage zur Wohnung (Lage, Größe, Ausstattung)?', successText: 'Gern, ich gehe darauf ein.', errorText: 'Bitte eine kurze Frage nennen – oder „nein, danke“.', helpText: 'Zum Beispiel: „Wie hoch sind die Nebenkosten?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 3, instructionText: 'Interessiert Sie der Energieausweis oder Hausordnung – soll ich es kurz erklären?', successText: 'In Ordnung, ich erläutere es gern.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint.' },
                { orderNumber: 4, instructionText: 'Welche Unterlagen könnten Sie bereitstellen (Gehaltsnachweise, Schufa etc.)?', successText: 'Danke, das ist hilfreich für die Auswahl.', errorText: 'Bitte kurz Unterlagen nennen.', helpText: 'Ein bis zwei Stichworte genügen.', talkToAssistantExpectedResult: 'Der Nutzer nennt Unterlagen kurz.' },
                { orderNumber: 5, instructionText: 'Hätten Sie einen bevorzugten Einzugstermin?', successText: 'Alles klar, ich notiere den Terminwunsch.', errorText: 'Bitte ein Datum oder „flexibel“ nennen.', helpText: 'Zum Beispiel: „Ab 1. nächsten Monats.“', talkToAssistantExpectedResult: 'Der Nutzer nennt einen Terminwunsch.' },
                { orderNumber: 6, instructionText: 'Ist Ihnen ein Balkon, Keller oder Einbauküche wichtig?', successText: 'Verstanden, ich halte das fest.', errorText: 'Bitte eine kurze Priorität nennen.', helpText: 'Zum Beispiel: „Einbauküche wäre wichtig.“', talkToAssistantExpectedResult: 'Der Nutzer nennt eine Ausstattungspräferenz.' },
                { orderNumber: 7, instructionText: 'Fassen Sie bitte in einem Satz zusammen, warum die Wohnung zu Ihnen passt.', successText: 'Klingt plausibel, danke.', errorText: 'Bitte eine kurze Begründung (1 Satz).', helpText: 'Ein Satz – Lage, Größe oder Ausstattung nennen.', talkToAssistantExpectedResult: 'Der Nutzer begründet in einem Satz.' },
                { orderNumber: 8, instructionText: 'Haben Sie noch eine Frage zur Nachbarschaft oder zum Umfeld?', successText: 'Gern, ich beantworte das.', errorText: 'Eine kurze Frage genügt – oder verneinen.', helpText: 'Zum Beispiel: „Wie ist die Anbindung?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 9, instructionText: 'Soll ich Sie bei Interesse vormerken und wie erreiche ich Sie?', successText: 'Sehr gut, ich notiere Ihre Kontaktdaten.', errorText: 'Bitte Zustimmung/Kontakt nennen.', helpText: 'Zum Beispiel: „Ja, per E-Mail.“', talkToAssistantExpectedResult: 'Der Nutzer stimmt zu und nennt Kontakt.' },
                { orderNumber: 10, instructionText: 'Vielen Dank für Ihr Kommen. Möchten Sie sich kurz verabschieden?', successText: 'Danke, wir melden uns – einen schönen Tag!', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank und auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
        // Apotheke (Beratung)
        {
            token: 'APOTHEKE',
            title: 'Apotheke',
            subtitle: 'Beratung und Kauf',
            description:
                'In der Apotheke schildern Sie Beschwerden, fragen nach geeigneten Mitteln, klären Dosierung und Wechselwirkungen, entscheiden sich für ein Produkt und verabschieden sich.',
            items: [
                { orderNumber: 1, instructionText: 'Guten Tag. Womit kann ich Ihnen helfen – welche Beschwerden haben Sie?', successText: 'Danke, das schaue ich mir an.', errorText: 'Bitte nennen Sie kurz Ihre Beschwerden.', helpText: 'Zum Beispiel: „Husten seit zwei Tagen.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Beschwerden kurz.' },
                { orderNumber: 2, instructionText: 'Seit wann bestehen die Beschwerden und haben Sie Fieber?', successText: 'Verstanden, danke.', errorText: 'Bitte Dauer und ggf. Fieber nennen.', helpText: 'Zum Beispiel: „Seit drei Tagen, kein Fieber.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Dauer und Fieberstatus.' },
                { orderNumber: 3, instructionText: 'Nehmen Sie andere Medikamente, die wir beachten müssen?', successText: 'Gut, ich berücksichtige das.', errorText: 'Bitte „ja“/„nein“ oder Medikamente nennen.', helpText: 'Zum Beispiel: „Nein.“', talkToAssistantExpectedResult: 'Der Nutzer nennt Medikamente oder verneint.' },
                { orderNumber: 4, instructionText: 'Möchten Sie lieber Tabletten, Saft oder Lutschtabletten?', successText: 'Alles klar, ich empfehle Ihnen etwas Passendes.', errorText: 'Bitte eine Form wählen.', helpText: 'Zum Beispiel: „Lutschtabletten.“', talkToAssistantExpectedResult: 'Der Nutzer wählt eine Darreichungsform.' },
                { orderNumber: 5, instructionText: 'Soll ich Ihnen kurz die Dosierung erklären?', successText: 'Gern, ich erkläre sie Ihnen.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer bejaht oder verneint.' },
                { orderNumber: 6, instructionText: 'Könnten Sie in einem Satz wiederholen, wie Sie das Mittel einnehmen?', successText: 'Perfekt, so passt es.', errorText: 'Bitte Dosierung in einem Satz wiederholen.', helpText: 'Ein Satz reicht.', talkToAssistantExpectedResult: 'Der Nutzer wiederholt die Dosierung in einem Satz.' },
                { orderNumber: 7, instructionText: 'Haben Sie Fragen zu Nebenwirkungen oder Wechselwirkungen?', successText: 'Gern, ich beantworte die Frage.', errorText: 'Bitte eine Frage nennen – oder verneinen.', helpText: 'Zum Beispiel: „Gibt es Müdigkeit?“', talkToAssistantExpectedResult: 'Der Nutzer stellt eine kurze Frage oder verneint.' },
                { orderNumber: 8, instructionText: 'Möchten Sie das Produkt jetzt mitnehmen?', successText: 'Sehr gut, ich bereite den Kauf vor.', errorText: 'Bitte „ja“ oder „nein“ sagen.', helpText: 'Zum Beispiel: „Ja, bitte.“', talkToAssistantExpectedResult: 'Der Nutzer stimmt zu oder verneint.' },
                { orderNumber: 9, instructionText: 'Wie möchten Sie bezahlen (EC, Kreditkarte oder bar)?', successText: 'Danke, ich richte die Zahlung ein.', errorText: 'Bitte Zahlungsart nennen.', helpText: 'Zum Beispiel: „Mit Karte.“', talkToAssistantExpectedResult: 'Der Nutzer nennt die Zahlungsart.' },
                { orderNumber: 10, instructionText: 'Vielen Dank. Möchten Sie sich kurz verabschieden?', successText: 'Gute Besserung – einen angenehmen Tag!', errorText: 'Eine kurze Verabschiedung genügt.', helpText: 'Zum Beispiel: „Vielen Dank, auf Wiedersehen.“', talkToAssistantExpectedResult: 'Der Nutzer verabschiedet sich höflich.' },
            ],
        },
    ];

    for (const s of stories) {
        const existing = await prisma.story.findUnique({ where: { token: s.token }, include: { storyItems: true } });
        if (existing) {
            await prisma.story.update({
                where: { token: s.token },
                data: {
                    title: s.title,
                    subtitle: s.subtitle,
                    description: (s as any).description,
                    onboardingRequired: (s as any).onboardingRequired ?? false,
                    storyItems: { deleteMany: {}, create: s.items },
                },
            });
        } else {
            await prisma.story.create({
                data: {
                    token: s.token,
                    title: s.title,
                    subtitle: s.subtitle,
                    description: (s as any).description,
                    onboardingRequired: (s as any).onboardingRequired ?? false,
                    storyItems: { create: s.items },
                },
            });
        }
    }
}
