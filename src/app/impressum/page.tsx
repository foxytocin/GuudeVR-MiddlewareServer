import Link from 'next/link';

export const metadata = {
    title: ` Impressum`,
    alternates: {
        canonical: '/impressum',
    },
    openGraph: {
        title: `Impressum`,
    },
};

export default function Impressum() {
    return (
        <div className="section-container subpage mt-8 mb-20 sm:px-20">
            <h1>Impressum</h1>
            <h2>Angaben gemäß § 5 DDG</h2>
            <p>
                Hochschule Darmstadt
                <br />
                University of Applied Sciences
                <br />
                Schöfferstraße 3
                <br />
                64295 Darmstadt
            </p>
            <p>
                Die Hochschule Darmstadt ist gemäß § 1 Abs. 1 Hessisches Hochschulgesetz (HessHG) eine rechtsfähige Körperschaft des öffentlichen Rechts und zugleich eine staatliche Einrichtung.
            </p>
            <p>Vertreten durch den Präsidenten: Prof. Dr. Arnd Steinmetz</p>
            <p>Umsatzsteuer-Identifikationsnummer: DE811763762</p>

            <h2>Verantwortlicher im Sinne des § 18 MStV</h2>
            <p>
                Prof. Dr. Arnd Steinmetz, Präsident
                <br />
                Hochschule Darmstadt
                <br />
                Schöfferstraße 3
                <br />
                64295 Darmstadt
                <br />
                E-Mail: <a href="mailto:praesident@h-da.de">praesident@h-da.de</a>
            </p>

            <h2>Kontakt</h2>
            <p>
                Telefon: +49 6151 533-5000
                <br />
                E-Mail: <a href="mailto:info@h-da.de">info@h-da.de</a>
            </p>
            <p>
                Technische Betreuung: Andreas Fuchs, <a href="mailto:info@anfuchs.de">info@anfuchs.de</a>
            </p>

            <h2>Haftung für Inhalte</h2>
            <p>
                Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach
                Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.
            </p>
            <p>
                Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden von entsprechenden
                Rechtsverletzungen werden wir diese Inhalte umgehend entfernen.
            </p>

            <h2>Haftung für Links</h2>
            <p>
                Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten
                verantwortlich. Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf mögliche Rechtsverstöße überprüft. Rechtswidrige Inhalte waren zum Zeitpunkt der Verlinkung nicht erkennbar.
            </p>
            <p>Eine permanente inhaltliche Kontrolle der verlinkten Seiten ist jedoch ohne konkrete Anhaltspunkte einer Rechtsverletzung nicht zumutbar. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend entfernen.</p>

            <h2>Urheberrecht</h2>
            <p>
                Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung des
                jeweiligen Autors bzw. Erstellers. Downloads und Kopien dieser Seite sind nur für den privaten, nicht kommerziellen Gebrauch gestattet.
            </p>
            <p>
                Soweit die Inhalte auf dieser Seite nicht vom Betreiber erstellt wurden, werden die Urheberrechte Dritter beachtet. Insbesondere werden Inhalte Dritter als solche gekennzeichnet. Sollten Sie trotzdem auf eine Urheberrechtsverletzung aufmerksam werden, bitten wir um einen
                entsprechenden Hinweis. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Inhalte umgehend entfernen.
            </p>

            <h2>EU-Streitschlichtung</h2>
            <p>
                Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit: <Link href="https://ec.europa.eu/consumers/odr/">https://ec.europa.eu/consumers/odr/</Link>. Unsere E-Mail-Adresse finden Sie oben im Impressum.
            </p>

            <h2>Verbraucherstreitbeilegung / Universalschlichtungsstelle</h2>
            <p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>

            <p>
                Quelle: <Link href="https://www.e-recht24.de">https://www.e-recht24.de</Link>
            </p>
        </div>
    );
}
