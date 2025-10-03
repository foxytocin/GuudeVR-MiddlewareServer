import Image from 'next/image';
import GuudeVRImage from '@/images/background.jpeg';

export default function AboutPage() {
    return (
        <>
            <div className="w-full max-w-3xl mx-auto mb-20">
                <h1>GuudeVR</h1>
                <h2 className="mt-6 mb-4">VR-gestützte Lernszenarien zum Sprachtraining basierend auf generativer KI</h2>
                <p className="mt-2 font-light">GuudeVR ist eine Virtual-Reality-Anwendung für das Sprachenlernen, die modernste KI-Technologien nutzt, um immersive und realitätsnahe Lernsituationen zu schaffen. Ziel ist es, Sprachtraining interaktiver, flexibler und persönlicher zu gestalten.</p>
                <p className="mt-2 font-light">
                    In GuudeVR tauchen Lernende in virtuelle Szenarien wie ein Kochstudio, eine Bildergalerie, ein Café oder eine Gesprächssituation ein. Dort üben sie Hörverstehen, freies Sprechen, Nachsprechen und Beschreiben in authentischen Kontexten. KI-basierte Module für Spracherkennung,
                    Sprachgenerierung und Feedback sorgen für eine individuelle Anpassung an das Sprachniveau der Lernenden und ermöglichen sofortige Rückmeldungen.
                </p>
                <p className="mt-2 font-light">
                    Die Anwendung fördert nicht nur das Sprachverständnis, sondern auch Spontanität, Ausdrucksfähigkeit und Selbstvertrauen. Durch spielerische Elemente, visuelles Feedback und flexible Anpassung der Lerninhalte bietet GuudeVR eine motivierende Lernumgebung, die traditionelle
                    Methoden erweitert und neue Möglichkeiten für den Fremdspracherwerb eröffnet.
                </p>
                <Image className="mt-6 object-cover min-w-full min-h-full" src={GuudeVRImage} alt="fuelsME - Immersive Spaces for Creativity: Smart Working Environments" />
            </div>
        </>
    );
}
