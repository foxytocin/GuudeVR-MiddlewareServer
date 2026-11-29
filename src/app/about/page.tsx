import Image from 'next/image';
import GuudeVRImage from '@/images/background.jpeg';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Über GuudeVR' };

export default function AboutPage() {
    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
            <PageHeader title="Über GuudeVR" description="VR-gestützte Lernszenarien zum Sprachtraining basierend auf generativer KI" />
            <div className="space-y-4 leading-relaxed text-slate-700">
                <p>GuudeVR ist eine Virtual-Reality-Anwendung für das Sprachenlernen, die modernste KI-Technologien nutzt, um immersive und realitätsnahe Lernsituationen zu schaffen. Ziel ist es, Sprachtraining interaktiver, flexibler und persönlicher zu gestalten.</p>
                <p>
                    In GuudeVR tauchen Lernende in virtuelle Szenarien wie ein Kochstudio, eine Bildergalerie, ein Café oder eine Gesprächssituation ein. Dort üben sie Hörverstehen, freies Sprechen, Nachsprechen und Beschreiben in authentischen Kontexten. KI-basierte Module für Spracherkennung,
                    Sprachgenerierung und Feedback sorgen für eine individuelle Anpassung an das Sprachniveau der Lernenden und ermöglichen sofortige Rückmeldungen.
                </p>
                <p>
                    Die Anwendung fördert nicht nur das Sprachverständnis, sondern auch Spontanität, Ausdrucksfähigkeit und Selbstvertrauen. Durch spielerische Elemente, visuelles Feedback und flexible Anpassung der Lerninhalte bietet GuudeVR eine motivierende Lernumgebung, die traditionelle
                    Methoden erweitert und neue Möglichkeiten für den Fremdspracherwerb eröffnet.
                </p>
            </div>
            <Image className="mt-8 h-auto w-full rounded-xl" src={GuudeVRImage} alt="Illustration einer Berglandschaft unter einem weiten Himmel" sizes="(min-width: 768px) 720px, 100vw" />
        </div>
    );
}
