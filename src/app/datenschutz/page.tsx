import Link from 'next/link';

export const metadata = {
    title: `Datenschutz`,
    alternates: {
        canonical: '/datenschutz',
    },
    openGraph: {
        title: `Datenschutz`,
    },
};

export default function Datenschutz() {
    return (
        <div className="section-container subpage mt-8 mb-20 sm:px-20">
            <h1>Datenschutzerklärung / PRIVACY POLICY</h1>

            <nav className="mb-8">
                <p className="font-semibold mb-2">Inhaltsverzeichnis</p>
                <ul className="pl-4 space-y-1">
                    <li><a href="#sec-1" className="hover:underline">1 Allgemeine Hinweise zur Verarbeitung Ihrer Daten</a></li>
                    <li><a href="#sec-2" className="hover:underline">2 Personenbezogene Daten</a></li>
                    <li><a href="#sec-3" className="hover:underline">3 Name und Anschrift des für die Verarbeitung Verantwortlichen</a></li>
                    <li><a href="#sec-4" className="hover:underline">4 Hosting und Add Ons</a></li>
                    <li>
                        <a href="#sec-5" className="hover:underline">5 Erhebung und Verarbeitung personenbezogener Daten</a>
                        <ul className="pl-6 mt-1 space-y-1">
                            <li><a href="#sec-5-1" className="hover:underline">5.1 Datenerhebung bei Nutzung des Internetauftritts</a></li>
                            <li><a href="#sec-5-3" className="hover:underline">5.3 Daten für die technische Auslieferung des Internetauftritts</a></li>
                            <li><a href="#sec-5-4" className="hover:underline">5.4 Ort der Verarbeitung und Speicherung</a></li>
                            <li><a href="#sec-5-5" className="hover:underline">5.5 SSL and/or TLS encryption</a></li>
                        </ul>
                    </li>
                    <li><a href="#sec-6" className="hover:underline">6 Nutzung und Weitergabe personenbezogener Daten</a></li>
                    <li><a href="#sec-7" className="hover:underline">7 Speicherdauer der Daten</a></li>
                    <li>
                        <a href="#sec-8" className="hover:underline">8 Cookies</a>
                        <ul className="pl-6 mt-1 space-y-1">
                            <li><a href="#sec-8-1" className="hover:underline">8.1 Sitzungs-Cookies/Session-Cookies</a></li>
                        </ul>
                    </li>
                    <li><a href="#sec-9" className="hover:underline">9 Server log files</a></li>
                    <li><a href="#sec-10" className="hover:underline">10 Externe Links</a></li>
                    <li>
                        <a href="#sec-11" className="hover:underline">11 Empfänger Ihrer Daten bei gesetzlicher oder gerichtlicher Verpflichtung</a>
                        <ul className="pl-6 mt-1 space-y-1">
                            <li><a href="#sec-11-1" className="hover:underline">11.1 Ihre Rechte</a></li>
                            <li><a href="#sec-11-2" className="hover:underline">11.2 Auskunftsrecht</a></li>
                            <li><a href="#sec-11-3" className="hover:underline">11.3 Berichtigungsrecht</a></li>
                            <li><a href="#sec-11-4" className="hover:underline">11.4 Löschungsrecht</a></li>
                            <li><a href="#sec-11-5" className="hover:underline">11.5 Recht auf Einschränkung der Verarbeitung</a></li>
                            <li><a href="#sec-11-6" className="hover:underline">11.6 Datenübertragbarkeitsrecht</a></li>
                            <li><a href="#sec-11-7" className="hover:underline">11.7 Widerspruchsrecht</a></li>
                            <li><a href="#sec-11-8" className="hover:underline">11.8 Beschwerderecht</a></li>
                        </ul>
                    </li>
                    <li><a href="#sec-12" className="hover:underline">12 Möglichkeiten zur Kontaktaufnahme</a></li>
                    <li><a href="#sec-13" className="hover:underline">13 Name und Anschrift der Datenschutzbeauftragten</a></li>
                    <li>
                        <a href="#sec-14" className="hover:underline">14 Ihre Widerspruchsrechte</a>
                        <ul className="pl-6 mt-1 space-y-1">
                            <li><a href="#sec-14-1" className="hover:underline">14.1 Einzelfallbezogenes Widerspruchsrecht</a></li>
                            <li><a href="#sec-14-2" className="hover:underline">14.2 An wen richten Sie den Widerspruch?</a></li>
                        </ul>
                    </li>
                    <li><a href="#sec-15" className="hover:underline">15 Aufsichtsbehörde</a></li>
                    <li><a href="#sec-16" className="hover:underline">16 Gültigkeit</a></li>
                </ul>
            </nav>

            <h2 id="sec-1">1 Allgemeine Hinweise zur Verarbeitung Ihrer Daten</h2>
            <p>
                Die Verarbeitung der Daten durch die Hochschule Darmstadt (im Folgenden: Hochschulen oder Betreiber / Provider) erfolgt gemäß den datenschutzrechtlichen Bestimmungen, insbesondere der Verordnung (EU) 2016/679 des Europäischen Parlaments und des Rates vom 27. April 2016 zum Schutz natürlicher Personen bei der Verarbeitung personenbezogener Daten, zum freien Datenverkehr und zur Aufhebung der Richtlinie 95/46/EG (Datenschutz-Grundverordnung, kurz: DSGVO) und des Hessischen Datenschutz- und Informationsfreiheitsgesetzes vom 03.05.2018 in der aktuell gültigen Fassung (kurz: HDSIG).
            </p>
            <p>Nach Artikel 13 DSGVO hat die Hochschule eine Informationspflicht bei der Erhebung von personenbezogenen Daten.</p>
            <p>
                Die Hochschule nimmt den Schutz Ihrer Daten ernst. Wir möchten Sie in präziser, transparenter, verständlicher und leicht zugänglicher Form informieren, wann wir welche Daten bei Ihrem Zugriff auf den Internetauftritt „guudevr.de" erheben und wie wir diese verwenden.
            </p>
            <p className="font-semibold">Zweckänderungen der Verarbeitung und Datennutzung</p>
            <p>
                Durch die Weiterentwicklung des Internetauftritts und die Umsetzung neuer Technologien können Änderungen am Inhalt dieser Datenschutzerklärung notwendig werden. Wir bitten Sie daher, sich diese Datenschutzerklärung von Zeit zu Zeit erneut durchzulesen.
            </p>

            <h2 id="sec-2">2 Personenbezogene Daten</h2>
            <p>
                Nach Artikel 4 DSGVO sind „personenbezogene Daten alle Informationen, die sich auf eine identifizierte oder identifizierbare natürliche Person […] beziehen; als identifizierbar wird eine natürliche Person angesehen, die direkt oder indirekt, insbesondere mittels Zuordnung zu einer Kennung wie einem Namen, zu einer Kennnummer, zu Standortdaten, zu einer Online-Kennung oder zu einem oder mehreren besonderen Merkmalen, die Ausdruck der physischen, physiologischen, genetischen, psychischen, wirtschaftlichen, kulturellen oder sozialen Identität dieser natürlichen Person sind, identifiziert werden kann."
            </p>

            <h2 id="sec-3">3 Name und Anschrift des für die Verarbeitung Verantwortlichen</h2>
            <p>Verantwortliche Stellen im Sinne der geltenden Datenschutzgesetze und anderer Bestimmungen mit datenschutzrechtlichem Charakter sind:</p>
            <p>
                Hochschule Darmstadt<br />
                University of Applied Sciences<br />
                Schöfferstraße 3<br />
                64295 Darmstadt
            </p>
            <p>
                Telefon: +49.6151.533-5551<br />
                E-Mail: <Link href="mailto:helpdesk@h-da.de">helpdesk@h-da.de</Link><br />
                Internet: <Link href="https://www.h-da.de">https://www.h-da.de</Link>
            </p>

            <h2 id="sec-4">4 Hosting und Add Ons</h2>
            <p>Diese Webseite wird im Openstack der Hochschule gehostet. Es werden keine Daten an andere Dienste oder Services weitergeleitet.</p>
            <p>
                Als Add On wird Google Fonts für Schriftarten lokal auf den Servern der Hochschule verwendet.<br />
                Es werden keine Daten an Google weitergeleitet.
            </p>

            <h2 id="sec-5">5 Erhebung und Verarbeitung personenbezogener Daten</h2>
            <p>Personenbezogene Daten werden nur im Rahmen der Nutzung des Internetauftritts erhoben. Die verantwortliche Stelle hält sich dabei an die Vorgaben der Art. 5 und 6 EU-DS-GVO.</p>
            <p>Die Verarbeitung und Nutzung Ihrer personenbezogenen Daten erfolgt nach den Vorgaben der DSGVO und dem BDSG.</p>

            <h3 id="sec-5-1">5.1 Datenerhebung bei Nutzung des Internetauftritts</h3>
            <p>Die verantwortliche Stelle erhebt folgende personenbezogene Daten vollständig anonymisiert vom Nutzer bei der Nutzung des Internetauftritts:</p>
            <ul className="pl-6 list-disc space-y-1">
                <li>anonymisierte IP Adressen,</li>
                <li>Seitenaufrufe,</li>
                <li>Link Klicks und</li>
            </ul>
            <p className="font-semibold mt-4">Datenerhebung bei Anmeldung</p>
            <p>Eine Registrierung ist nicht möglich. Anmelden können sich nur interne Personen der Hochschule oder langjährige Projektpartner. Dabei werden folgende Daten von der verantwortlichen Stelle erhoben:</p>
            <ul className="pl-6 list-disc space-y-1">
                <li>E-Mailadresse</li>
                <li>Passwort</li>
            </ul>
            <p className="mt-2">Für die Dauer der Anmeldung werden diese Informationen im Session Cookie gespeichert.</p>

            <h3 id="sec-5-3">5.3 Daten für die technische Auslieferung des Internetauftritts</h3>
            <p>
                Zur Funktionalität des Internetauftritts an den Endgeräten der nutzenden Person beziehungsweise an den Webbrowser der nutzenden Person ist aus technischen Gründen eine vorübergehende Verarbeitung der vollständigen IP-Adresse durch die verantwortliche Stelle notwendig. Die IP wird nicht dauerhaft gespeichert sondern automatisch nach dem Ende der Session gelöscht.
            </p>

            <h3 id="sec-5-4">5.4 Ort der Verarbeitung und Speicherung</h3>
            <p>Die im Internetauftritt verarbeiteten Daten werden in der Bundesrepublik Deutschland und nicht in Staaten außerhalb des Anwendungsbereichs der DSGVO verarbeitet und gespeichert.</p>

            <h3 id="sec-5-5">5.5 SSL and/or TLS encryption</h3>
            <p>
                Aus Sicherheitsgründen und zum Schutz der Übertragung vertraulicher Inhalte, wie beispielsweise Bestellungen oder Anfragen, die Sie an uns als Websitebetreiber senden, verwendet diese Website eine SSL- oder TLS-Verschlüsselung. Sie erkennen eine verschlüsselte Verbindung daran, dass die Adresszeile des Browsers von „http://" auf „https://" wechselt und dass in der Browserzeile das Schloss-Symbol angezeigt wird.
            </p>
            <p>Wenn die SSL- oder TLS-Verschlüsselung aktiviert ist, können die Daten, die Sie an uns übermitteln, nicht von Dritten mitgelesen werden.</p>

            <h2 id="sec-6">6 Nutzung und Weitergabe personenbezogener Daten</h2>
            <p>
                Die im Rahmen des Internetauftritts der verantwortlichen Stelle erhobenen personenbezogenen Daten werden nur für die Nutzung des Internetauftritts erhoben. Darüber hinaus erfolgt keine Nutzung Ihrer Daten.
            </p>

            <h2 id="sec-7">7 Speicherdauer der Daten</h2>
            <p>Die konkrete Speicherdauer ist auf die Länge der Benutzung des Internetauftritts beschränkt, sobald die Session beendet ist, wird die IP-Adresse verworfen.</p>
            <p>Die Speicherdauer der Daten in der Statistik von Matomo beträgt 2 Jahre.</p>

            <h2 id="sec-8">8 Cookies</h2>
            <p>
                Ihre bei Nutzung unseres Internetauftritts verarbeiteten Daten werden gelöscht oder gesperrt, sobald der Zweck der Speicherung entfällt, der Löschung der Daten keine gesetzlichen Aufbewahrungspflichten entgegenstehen und nachfolgend keine anderslautenden Angaben zu einzelnen Verarbeitungsverfahren gemacht werden.
            </p>

            <h3 id="sec-8-1">8.1 Sitzungs-Cookies/Session-Cookies</h3>
            <p>
                Wir verwenden mit unserem Internetauftritt sog. Cookies. Cookies sind kleine Textdateien oder andere Speichertechnologien, die durch den von Ihnen eingesetzten Internet-Browser auf Ihrem Endgerät ablegt und gespeichert werden. Durch diese Cookies werden im individuellen Umfang bestimmte Informationen von Ihnen, wie beispielsweise Ihre IP-Adresse, verarbeitet.
            </p>
            <p>
                Durch diese Verarbeitung wird unser Internetauftritt benutzerfreundlicher, effektiver und sicherer, da die Verarbeitung bspw. die Wiedergabe unseres Internetauftritts in unterschiedlichen Sprachen oder das Angebot einer Warenkorbfunktion ermöglicht.
            </p>
            <p>Folgende Session-Cookies werden gesetzt:</p>
            <ul className="pl-6 list-disc space-y-1">
                <li>CookieConsent (vom Cookiebot): Speicherung des Zustimmungsstatus des Benutzers für Cookies auf der aktuellen Domäne / Zustimmung oder Verweigerung des Cookiebanners</li>
                <li>PHPSESSID: Behält die hervorgerufenen Zustände der durch die o.g. anderen Session-Cookies bei allen Seitenanfragen des Benutzers bei.</li>
                <li>Ein Sicherheitsfeature wird z.B. beim Absenden von Formularen verwendet: Es wird geprüft ob das Formular vom gleichen Benutzer abgesendet wird von dem es auch angefragt wurde.</li>
            </ul>
            <p className="mt-2">Rechtsgrundlage dieser Verarbeitung ist Art. 6 Abs. 1 lit b.) DSGVO, sofern diese Cookies Daten zur Vertragsanbahnung oder Vertragsabwicklung verarbeitet werden.</p>
            <p>
                Falls die Verarbeitung nicht der Vertragsanbahnung oder Vertragsabwicklung dient, liegt unser berechtigtes Interesse in der Verbesserung der Funktionalität unseres Internetauftritts. Die Rechtsgrundlage ist dann Art. 6 Abs. 1 lit. f) DSGVO.
            </p>
            <p>Mit Schließen Ihres Internet-Browsers werden diese Session-Cookies gelöscht.</p>

            <h2 id="sec-9">9 Server log files</h2>
            <p>Der Betreiber dieser Website und ihrer Seiten erfasst und speichert automatisch Informationen in sogenannten Server-Logfiles, die Ihr Browser automatisch an uns übermittelt. Zu diesen Informationen gehören:</p>
            <ul className="pl-6 list-disc space-y-1">
                <li>Art und Version des verwendeten Browsers</li>
                <li>das verwendete Betriebssystem</li>
                <li>die Referrer-URL</li>
                <li>der Hostname des zugreifenden Rechners</li>
                <li>die Uhrzeit der Serveranfrage</li>
                <li>die IP-Adresse</li>
            </ul>
            <p className="mt-2">Diese Daten werden nicht mit anderen Datenquellen zusammengeführt.</p>
            <p>
                Die Erfassung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Der Betreiber der Website hat ein berechtigtes Interesse an der fehlerfreien Darstellung und der Optimierung seiner Website. Dazu ist die Erfassung von Server-Logfiles erforderlich.
            </p>

            <h2 id="sec-10">10 Externe Links</h2>
            <p>
                Die Webseiten enthalten gegebenenfalls Verweise („Links") zu Webseiten anderer Rechtspersonen. Die Hochschule hat keinen Einfluss darauf, ob die verantwortlichen Personen für diese externen Webseiten ebenfalls die gesetzlichen Datenschutzbestimmungen erfüllen. Bitte prüfen Sie stets dann die Datenschutzerklärungen der externen Webseiten.
            </p>

            <h2 id="sec-11">11 Empfänger Ihrer Daten bei gesetzlicher oder gerichtlicher Verpflichtung</h2>
            <p>
                Die Daten, die bei Ihrem Zugriff auf den Internetauftritt gespeichert wurden, werden nur an Dritte weitergegeben, soweit wir gesetzlich oder durch eine Gerichtsentscheidung dazu verpflichtet sind oder dies im Falle eines Angriffs auf die Webseite zur Rechts- oder Strafverfolgung notwendig ist.
            </p>

            <h3 id="sec-11-1">11.1 Ihre Rechte</h3>
            <p>
                Als nutzende Person der Webseite haben Sie nach den Art. 15 bis 18, 20 und 21 DSGVO und dem HDSIG verschiedene Rechte: Recht auf Auskunft, Recht auf Berichtigung, Recht auf Löschung, Recht auf Einschränkung der Verarbeitung, Recht auf Widerspruch, Recht auf Datenübertragbarkeit und Recht auf Beschwerde.
            </p>

            <h3 id="sec-11-2">11.2 Auskunftsrecht</h3>
            <p>
                Nach Artikel 15 DSGVO können Sie über Ihre personenbezogenen Daten Auskunft verlangen, die wir verarbeiten. In Ihrem Auskunftsantrag sollten Sie Ihr Anliegen präzisieren, um uns das Zusammenstellen der erforderlichen Daten zu erleichtern. Bitte beachten Sie, dass Ihr Auskunftsrecht durch Vorschriften des HDSIG eingeschränkt wird.
            </p>

            <h3 id="sec-11-3">11.3 Berichtigungsrecht</h3>
            <p>
                Nach Artikel 16 DSGVO und § 53 HDSIG haben Sie das Recht, von uns unverzüglich die Berichtigung Sie betreffender unrichtiger personenbezogener Daten zu verlangen. Wenn die Richtigkeit oder Unrichtigkeit der Daten nicht festgestellt werden kann, tritt gemäß § 53 HDSIG an die Stelle der Berichtigung eine Einschränkung der Verarbeitung. In diesem Fall unterrichten wir Sie, bevor wir die Einschränkung wieder aufheben. Unter Berücksichtigung der Zwecke der Verarbeitung haben Sie das Recht, die Vervollständigung unvollständiger personenbezogener Daten – auch mittels einer ergänzenden Erklärung – zu verlangen.
            </p>

            <h3 id="sec-11-4">11.4 Löschungsrecht</h3>
            <p>
                Entsprechend Artikel 17 DSGVO und § 34 HDSIG können Sie die Löschung Ihrer personenbezogenen Daten verlangen. Ihr Anspruch auf Löschung hängt von einigen Bedingungen ab, beispielsweise ob wir Ihre Daten noch zur Erfüllung unserer gesetzlichen Aufgaben benötigen.
            </p>

            <h3 id="sec-11-5">11.5 Recht auf Einschränkung der Verarbeitung</h3>
            <p>
                Nach Artikel 18 DSGVO haben Sie das Recht, unter bestimmten Voraussetzungen von uns die Einschränkung der Verarbeitung zu verlangen, beispielsweise wenn die Richtigkeit Ihrer personenbezogenen Daten von Ihnen bestritten wird, und zwar für eine Dauer, die es uns ermöglicht, die Richtigkeit der personenbezogenen Daten zu überprüfen. Weitere Voraussetzungen werden in Artikel 18 DSGVO Absatz 1 genannt. Wurde die Verarbeitung demgemäß eingeschränkt, so dürfen diese personenbezogenen Daten – von ihrer Speicherung abgesehen – nur mit Ihrer Einwilligung oder zu den in Artikel 18 DSGVO Absatz 2 definierten Zwecken verarbeitet werden. Haben Sie von uns eine Einschränkung der Verarbeitung Ihrer personenbezogenen Daten erwirkt, werden Sie von uns unterrichtet, bevor die Einschränkung aufgehoben wird.
            </p>

            <h3 id="sec-11-6">11.6 Datenübertragbarkeitsrecht</h3>
            <p>
                Nach Artikel 20 DSGVO haben Sie das Recht, die Herausgabe Ihrer personenbezogenen Daten in einem strukturierten, gängigen und maschinenlesbaren Format von uns zu verlangen und diese Daten einem anderen Verantwortlichen ohne Behinderung durch uns zu übermitteln.
            </p>

            <h3 id="sec-11-7">11.7 Widerspruchsrecht</h3>
            <p>
                Nach Artikel 21 DSGVO haben Sie das Recht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit der Verarbeitung von Daten zu widersprechen, die Sie betreffen. Ihrem Widerspruch können wir allerdings nicht immer entsprechen, beispielsweise wenn uns nach § 35 HDSIG eine Rechtsvorschrift zur Verarbeitung verpflichtet. Bitte beachten Sie auch, dass wir zwingend die IP-Adresse Ihres Clients verarbeiten müssen, damit Sie die Webseite nutzen können.
            </p>

            <h3 id="sec-11-8">11.8 Beschwerderecht</h3>
            <p>
                Wenn Sie der Auffassung sind, dass die Hochschule bei der Verarbeitung Ihrer Daten datenschutzrechtliche Vorschriften nicht beachtet hat, können Sie sich mit einer Beschwerde an die/den behördliche/-n Datenschutzbeauftragte/-n der Hochschule oder an die Aufsichtsbehörde für die Daten verarbeitenden öffentlichen Stellen des Landes Hessen wenden, um diese prüfen zu lassen.
            </p>

            <h2 id="sec-12">12 Möglichkeiten zur Kontaktaufnahme</h2>
            <p>
                Wenn Sie über die bereitgestellte E-Mail-Adresse Kontakt mit uns aufnehmen, werden die von Ihnen übermittelten personenbezogenen Daten automatisch gespeichert. Die Speicherung dient allein zu Zwecken der Bearbeitung oder der Kontaktaufnahme zur betroffenen Person. Eine Weitergabe der Daten an Dritte findet nicht statt.
            </p>

            <h2 id="sec-13">13 Name und Anschrift der Datenschutzbeauftragten</h2>
            <p>
                Die Kontaktdaten der oder des Behördlichen Datenschutzbeauftragten der servicenehmenden Hochschule befinden sich unter{' '}
                <Link href="https://www.h-da.de/datenschutz">https://www.h-da.de/datenschutz</Link>.
            </p>

            <h2 id="sec-14">14 Ihre Widerspruchsrechte</h2>

            <h3 id="sec-14-1">14.1 Einzelfallbezogenes Widerspruchsrecht</h3>
            <p>
                Wir haben Sie über das Widerspruchsrecht gem. Art. 21 DS-GVO bereits informiert. Konkret bedeutet das für Sie, dass Sie jederzeit das Recht haben, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, der Verarbeitung Ihrer personenbezogenen Daten zu widersprechen. Voraussetzung hierfür ist, dass die Datenverarbeitung auf Grundlage einer Interessenabwägung stattfindet (Art. 6 Absatz 1 Buchstabe f DS-GVO).
            </p>
            <p>
                Wenn Sie gegen die Verarbeitung Ihrer personenbezogenen Daten Widerspruch einlegen, werden wir sie nicht mehr verarbeiten. Es sei denn, wir können zwingende schutzwürdige Gründe für die Verarbeitung nachweisen, die Ihre Interessen, Rechte und Freiheiten überwiegen, oder die Verarbeitung dient der Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen.
            </p>

            <h3 id="sec-14-2">14.2 An wen richten Sie den Widerspruch?</h3>
            <p>Der Widerspruch bedarf keiner bestimmten Form und sollte möglichst gerichtet werden an:</p>
            <p>
                Hochschule Darmstadt<br />
                University of Applied Sciences<br />
                Schöfferstraße 3<br />
                64295 Darmstadt
            </p>
            <p>
                Telefon: +49.6151.533-5551<br />
                E-Mail: <Link href="mailto:helpdesk@h-da.de">helpdesk@h-da.de</Link><br />
                Internet: <Link href="https://www.h-da.de">https://www.h-da.de</Link>
            </p>

            <h2 id="sec-15">15 Aufsichtsbehörde</h2>
            <p>
                Die Kontaktdaten der oder des Hessischen Beauftragten für Datenschutz und Informationsfreiheit befinden sich unter{' '}
                <Link href="https://www.datenschutz.hessen.de">https://www.datenschutz.hessen.de</Link>.
            </p>

            <h2 id="sec-16">16 Gültigkeit</h2>
            <p>Die Datenschutzerklärung ist aktuell gültig und zuletzt am 27.03.2026 geändert worden.</p>
        </div>
    );
}
