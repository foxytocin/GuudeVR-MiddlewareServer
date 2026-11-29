import Link from 'next/link';

export const metadata = {
    title: `GuudeVR App Privacy Policy`,
    alternates: {
        canonical: '/app-privacy-policy',
    },
    openGraph: {
        title: `GuudeVR App Privacy Policy`,
    },
};

const sections = [
    ['controller', 'Controller and contact'],
    ['summary', 'Summary'],
    ['microphone', 'Microphone and voice data'],
    ['other-data', 'Other data we process'],
    ['permissions', 'App permissions'],
    ['purposes', 'Purposes and limits of use'],
    ['providers', 'Service providers and recipients'],
    ['legal-basis', 'Legal basis'],
    ['storage', 'Storage and retention'],
    ['deletion', 'How to request deletion of your data'],
    ['rights', 'Your rights'],
    ['children', 'Children’s privacy'],
    ['security', 'Security'],
    ['changes', 'Changes to this privacy policy'],
];

function Section({ id, children }: { id: string; children: React.ReactNode }) {
    const index = sections.findIndex(([key]) => key === id);

    return (
        <section id={id} className="mb-6 space-y-3 scroll-mt-24">
            <h2>
                {index + 1}. {sections[index][1]}
            </h2>
            {children}
        </section>
    );
}

function List({ children }: { children: React.ReactNode }) {
    return <ul className="list-disc space-y-1 pl-6">{children}</ul>;
}

const PrivacyContact = () => <a href="mailto:datenschutz@h-da.de">datenschutz@h-da.de</a>;
const TechnicalContact = () => <a href="mailto:info@anfuchs.de">info@anfuchs.de</a>;

export default function AppPrivacyPolicy() {
    return (
        <div lang="en" className="section-container subpage mt-8 mb-20 sm:px-20">
            <h1>GuudeVR – App Privacy Policy</h1>
            <p>Last updated: 29 November 2026</p>
            <p className="mb-6">
                This privacy policy applies to the virtual reality app <strong>GuudeVR</strong> for Meta Quest headsets and to the services on guudevr.de that the app uses. GuudeVR is a language learning app in which you practise by speaking with virtual characters. The privacy policy for the
                website and the story editor is available separately under <Link href="/datenschutz">Datenschutz</Link>.
            </p>

            <nav className="mb-8">
                <p className="mb-2 font-semibold">Contents</p>
                <ol className="list-decimal pl-6">
                    {sections.map(([id, title]) => (
                        <li key={id}>
                            <a href={`#${id}`}>{title}</a>
                        </li>
                    ))}
                </ol>
            </nav>

            <Section id="controller">
                <p>The controller within the meaning of the General Data Protection Regulation (GDPR) is:</p>
                <p>
                    Hochschule Darmstadt – University of Applied Sciences
                    <br />
                    Schöfferstraße 3, 64295 Darmstadt, Germany
                    <br />
                    Phone: +49 6151 533-5551
                    <br />
                    E-mail: <a href="mailto:helpdesk@h-da.de">helpdesk@h-da.de</a>
                </p>
                <p>The data protection officer of the university can be reached at:</p>
                <p>
                    Data Protection Officer, Hochschule Darmstadt
                    <br />
                    Schöfferstraße 3, 64295 Darmstadt, Germany
                    <br />
                    E-mail: <PrivacyContact />
                    <br />
                    Further information: <a href="https://www.h-da.de/datenschutz">www.h-da.de/datenschutz</a>
                </p>
                <p>
                    Technical contact for the app: Andreas Fuchs, <TechnicalContact />
                </p>
            </Section>

            <Section id="summary">
                <List>
                    <li>GuudeVR records your voice only for speaking exercises, after you press the record button.</li>
                    <li>Your recording is sent to our server and processed by speech and AI services so that a virtual character can respond.</li>
                    <li>We do not store your recordings, transcripts or conversations on our server.</li>
                    <li>You do not need to create an account, and the app does not send your Meta account name or user ID to our server.</li>
                    <li>We do not sell your data and do not use it for advertising or marketing.</li>
                </List>
            </Section>

            <Section id="microphone">
                <h3>Permission</h3>
                <p>
                    GuudeVR requests access to the microphone of your headset (Android permission <code>RECORD_AUDIO</code>). The system asks you for this permission when you first use the app. You decide whether to allow it.
                </p>
                <h3>When the app records</h3>
                <List>
                    <li>A recording starts when you press the record button. A progress bar is shown while the app is recording.</li>
                    <li>The recording ends when you press the send button, or automatically when the maximum recording time is reached. In both cases it is then sent for processing.</li>
                    <li>If you cancel a recording, it is discarded and not sent.</li>
                    <li>The recording function of the app does not listen continuously or in the background.</li>
                </List>
                <h3>What happens to your voice</h3>
                <List>
                    <li>The audio recording is transmitted over an encrypted connection to guudevr.de and forwarded to a speech-to-text service, which converts it into text.</li>
                    <li>The text is sent to an AI language model, which evaluates your answer or generates the reply of the virtual character.</li>
                    <li>The reply is converted into speech by a text-to-speech service and played back to you.</li>
                </List>
                <p>We do not use your voice to identify you and we do not create voice profiles or other biometric data. Please do not mention personal or sensitive information about yourself or others while recording.</p>
                <h3>Declining or withdrawing access</h3>
                <p>
                    You can deny microphone access, or withdraw it at any time in the app permission settings of your headset. Without microphone access you cannot answer by voice, so the parts of the app that require speaking will not work.
                </p>
            </Section>

            <Section id="other-data">
                <h3>Conversation content</h3>
                <p>The transcribed text, the replies of the AI and the course of the current conversation are processed to continue the dialogue. The app keeps this history in memory and sends it to the language model together with new requests.</p>
                <h3>Technical connection data</h3>
                <p>
                    When the app contacts our server, for example to load stories and images or to process speech, the server processes technical data such as your IP address, date and time of the request, the requested address and information about the requesting software. This data may appear
                    in server log files. When requests are forwarded to the AI services listed below, technical connection data including your IP address may be forwarded with them. If a request fails, technical error messages, which may include parts of the request or response, can be written to
                    the server logs.
                </p>
                <h3>Data on your device</h3>
                <p>The app temporarily saves the most recently generated speech output as an audio file on your headset. Technical log messages on the headset may contain transcribed text and AI replies. This data on your device is not collected by us.</p>
                <h3>Movement and tracking data</h3>
                <p>The position of your headset, controllers and hands is used on your device so that you can look around and interact. The app does not send this movement data to our server. GuudeVR does not use eye tracking, face tracking or body tracking.</p>
            </Section>

            <Section id="permissions">
                <List>
                    <li>
                        <strong>Microphone</strong> (<code>RECORD_AUDIO</code>): recording your spoken answers, as described above.
                    </li>
                    <li>
                        <strong>Internet and network state</strong>: loading stories and processing your answers.
                    </li>
                    <li>
                        <strong>Hand tracking and controller models</strong>: controlling the app and displaying your hands or controllers.
                    </li>
                    <li>
                        <strong>Audio settings</strong>: playing and recording sound.
                    </li>
                    <li>
                        <strong>Bluetooth</strong>: declared in the app package. The features of GuudeVR do not collect data via Bluetooth.
                    </li>
                </List>
            </Section>

            <Section id="purposes">
                <p>We process the data described above only for the following purposes:</p>
                <List>
                    <li>providing the language exercises: transcription, feedback, replies of virtual characters and speech output,</li>
                    <li>delivering stories and images to the app,</li>
                    <li>operating, securing and troubleshooting the service,</li>
                    <li>complying with legal obligations.</li>
                </List>
                <p>We do not sell your data. We do not use it for advertising, marketing or profiling, we do not try to identify you from it, and we do not use your recordings or conversations to train AI models of our own.</p>
            </Section>

            <Section id="providers">
                <p>Our server is operated on infrastructure of Hochschule Darmstadt. To provide the exercises, data is forwarded to the following services:</p>
                <List>
                    <li>
                        <strong>Speech-to-text</strong> (audio recording): Chat AI service of Academic Cloud, operated by GWDG, Germany (<a href="https://academiccloud.de">academiccloud.de</a>).
                    </li>
                    <li>
                        <strong>Language model</strong> (text of the conversation): AI platform of Hochschule Darmstadt (Open WebUI). The platform passes requests on to the model provider OpenAI (<a href="https://openai.com/policies/privacy-policy">privacy policy</a>).
                    </li>
                    <li>
                        <strong>Text-to-speech</strong> (text of the reply): OpenAI (<a href="https://openai.com/policies/privacy-policy">privacy policy</a>).
                    </li>
                </List>
                <p>
                    OpenAI may process data outside the European Union and the European Economic Area, in particular in the United States. You can ask the controller for information about the safeguards that apply to such transfers.
                </p>
                <p>
                    The app runs on the Meta Horizon platform and uses software components from Meta (including Meta XR and avatar components) and the Unity engine. Meta and Unity may process technical data under their own responsibility. See the{' '}
                    <a href="https://www.meta.com/legal/privacy-policy/">Meta privacy policy</a> and the <a href="https://unity3d.com/legal/privacy-policy">Unity privacy policy</a>.
                </p>
                <p>Otherwise we disclose data only where we are legally obliged to do so.</p>
            </Section>

            <Section id="legal-basis">
                <List>
                    <li>
                        <strong>Voice recordings and conversation content</strong>: your consent (Art. 6(1)(a) GDPR), which you give by allowing microphone access and starting a recording. You can withdraw it at any time with effect for the future by revoking microphone access.
                    </li>
                    <li>
                        <strong>Technical connection data</strong>: performance of the university’s public tasks in teaching and research, including secure operation of the service (Art. 6(1)(e) GDPR in conjunction with the Hessian Data Protection and Freedom of Information Act, HDSIG).
                    </li>
                </List>
            </Section>

            <Section id="storage">
                <p>We do not store audio recordings, transcripts or conversations in a database on our server. They are processed to answer your request.</p>
                <p>Server log files are kept only as long as needed for operation, troubleshooting and security. The services listed above process and retain data according to their own terms and privacy policies.</p>
                <p>Files stored by the app on your headset are removed when you uninstall the app. System log messages are managed by the operating system of your headset.</p>
            </Section>

            <Section id="deletion">
                <p>
                    You can request the deletion of data relating to you at any time, no matter where you live and free of charge. Send an e-mail with the subject “GuudeVR data deletion” to the data protection officer of Hochschule Darmstadt at <PrivacyContact />.
                </p>
                <p>
                    Because the app has no user accounts, please tell us approximately when you used the app so that we can look for related data, for example in log files. We delete the data we can attribute to you and, where necessary, pass your request on to our service providers. If we cannot
                    fulfil a request, for example because no data can be attributed to you or because we are legally required to keep it, we will explain why.
                </p>
            </Section>

            <Section id="rights">
                <p>Under the GDPR and the HDSIG you have, subject to the legal requirements, the right to:</p>
                <List>
                    <li>access your data (Art. 15 GDPR),</li>
                    <li>have inaccurate data corrected (Art. 16),</li>
                    <li>have your data deleted (Art. 17),</li>
                    <li>restrict processing (Art. 18),</li>
                    <li>receive your data in a portable format (Art. 20),</li>
                    <li>object to processing (Art. 21),</li>
                    <li>withdraw consent (Art. 7(3)).</li>
                </List>
                <p>
                    You also have the right to lodge a complaint with a supervisory authority, for example the <a href="https://datenschutz.hessen.de">Hessian Commissioner for Data Protection and Freedom of Information</a>.
                </p>
            </Section>

            <Section id="children">
                <p>
                    GuudeVR is not directed at children under the age of 13, and we do not knowingly collect personal data from them. If you are a parent or guardian and believe that your child has provided personal data, please contact <PrivacyContact />. We will delete such data.
                </p>
            </Section>

            <Section id="security">
                <p>Data is transmitted between the app and guudevr.de over an encrypted connection. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.</p>
                <p>
                    If you discover a security vulnerability, please report it to <TechnicalContact />.
                </p>
            </Section>

            <Section id="changes">
                <p>We may update this privacy policy when the app, the services used or legal requirements change. The current version is always available on this page, with the date of the last update shown at the top.</p>
                <p>
                    Questions about this privacy policy can be sent to <PrivacyContact />.
                </p>
            </Section>
        </div>
    );
}
