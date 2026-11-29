'use client';

import 'regenerator-runtime/runtime';

import { useEffect, useState } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import ImageFullscreen from '@/components/image-fullscreen';
import { MiddlewareServerRequest, ImageData } from '@/types';
import requestOnlyImage from '@/actions/request-only-image';
import { getAnswerFromChatGPT } from '@/actions/chatgpt-connection';

const Dictaphone = () => {
    const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
    const [imageDataOne, setImageOneData] = useState<ImageData>();
    const [imageDataTwo, setImageTwoData] = useState<ImageData>();
    const [allImagesArray, setAllImagesArray] = useState([]);
    const [imageOne, setImageOneAsTarget] = useState(true);
    const [requestImage, setRequestImage] = useState(false);
    const [imageOneLoaded, setImageOneLoaded] = useState(false);
    const [imageTwoLoaded, setImageTwoLoaded] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [showFullscreen, setShowFullscreen] = useState(false);
    const [wordCount, setWordCount] = useState(10);
    const [styleInputWords, setStyleInputWords] = useState('');
    const [imageOneOnFront, setImageOneOnFront] = useState(true);
    const [transcriptedWords, setTranscriptedWords] = useState('');
    const [analyzeMode, setAnalyzeMode] = useState(true);
    const [historyMode, setHistoryMode] = useState(true);
    const [wordBuffer, setWordBuffer] = useState([]);
    const [language, setLanguage] = useState('en-US');
    const [delayMode, setDelayMode] = useState(false);
    // Speech recognition only exists in the browser, so the server render must not depend on it.
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    useEffect(() => {
        if (listening) {
            setTranscriptedWords(transcript);
        }

        if (transcriptedWords.split(' ').length > wordCount && wordCount > 9 && requestImage) {
            setDelayMode(true);
            return;
        }

        if (transcriptedWords.split(' ').length > wordCount && wordCount > 9 && !requestImage) {
            resetTranscript();

            // Add transcriptedWords to the wordBuffer
            const newWords = transcriptedWords.split(' ');

            // Combine current buffer and new words
            const combinedWords = [...wordBuffer, ...newWords];

            // Ensure the buffer contains only 3x the word count (FIFO principle)
            const maxBufferLength = wordCount * (historyMode ? 3 : 1) + (delayMode ? newWords.length - wordCount : 0);
            const updatedBufferWords = combinedWords.slice(-maxBufferLength);

            // Update the wordBuffer state
            setWordBuffer(updatedBufferWords);

            GenerateNewImage(updatedBufferWords.join(' '));
            setTranscriptedWords('');

            setDelayMode(false);
        }
    }, [transcript]);

    const handleChange = async (event: any) => {
        setWordCount(event.target.value);
    };

    const handleLanguageChange = async (event: any) => {
        setLanguage(event.target.value);
        toggleTranscriptonLanguage(event.target.value);
    };

    const toggleTranscriptonLanguage = async (language: string) => {
        const wasListening = listening;

        if (wasListening) await SpeechRecognition.stopListening();
        if (wasListening) SpeechRecognition.startListening({ continuous: true, language: language });
    };

    const handleChangeStyleInput = async (event: any) => {
        setStyleInputWords(event.target.value);
    };

    const ToggleFullscreenMode = async () => {
        setShowFullscreen(!showFullscreen);

        if (!listening) SpeechRecognition.startListening({ continuous: true, language: language });
    };

    const ToggleAnalyzeMode = async () => {
        setAnalyzeMode(!analyzeMode);
    };

    const ToggleHistoryMode = async () => {
        setHistoryMode(!historyMode);
    };

    const GenerateNewImage = async (prompt: any) => {
        try {
            if (requestImage) {
                console.log('request in progress...');
                return;
            }

            setRequestImage(true);

            let textAnswer = prompt;

            if (analyzeMode) {
                const gptRequest = {
                    prompt: prompt,
                    content:
                        'Bitte analysiere den folgenden Text, extrahiere die zentrale Kernaussage und formuliere basierend darauf einen detaillierten Prompt, der die Kernaussage des Textes bildhaft darstellt. Gib ausschließlich den Prompt aus, ohne den Text zu kopieren oder den Text direkt zu beschreiben.',
                };

                const responseData = await getAnswerFromChatGPT(gptRequest);
                textAnswer = responseData?.choices[0].message.content || 'Answer was empty';
            }

            const data: MiddlewareServerRequest = {
                creator: 'Live',
                fuelsId: 'ONLINE',
                canvasId: 'undefined',
                playerNetId: 'undefined',
                language: 'German',
                prompt: textAnswer,
                spokenText: prompt,
                negativePrompt: '',
                stylePrompt: styleInputWords != '' ? `{prompt} [[${styleInputWords}]]` : 'breathtaking {prompt}. photoreal, award-winning, professional, highly detailed',
                negativeStylePrompt: '',
                finalPrompt: '',
                finalNegativePrompt: '',
            };

            await requestOnlyImage(data)
                .then((result) => {
                    if (result) {
                        if (imageOne) {
                            setImageOneData(result);
                            setImageOneLoaded(true);
                            setImageOneOnFront(true);
                        } else {
                            setImageTwoData(result);
                            setImageTwoLoaded(true);
                            setImageOneOnFront(false);
                        }

                        setAllImagesArray([result, ...allImagesArray]);
                        setImageOneAsTarget(!imageOne);
                    } else {
                        if (imageOne) {
                            setImageOneLoaded(false);
                            setImageOneOnFront(false);
                        } else {
                            setImageTwoLoaded(false);
                            setImageOneOnFront(true);
                        }
                    }

                    setRequestImage(false);
                })
                .catch((err) => {
                    console.log('error on response');
                });
        } catch (error) {
            console.log('error on request');
            console.log(error);
        }
    };

    const OnStoppButtonClicked = async () => {
        SpeechRecognition.stopListening();
        resetTranscript();
        setTranscriptedWords('');
        setAllImagesArray([]);
        setImageOneData(null);
        setImageTwoData(null);
        setImageOneLoaded(false);
        setImageTwoLoaded(false);
        setRequestImage(false);
    };

    if (!mounted) return null;

    if (!browserSupportsSpeechRecognition) {
        return <p className="page-narrow notice notice-error mt-6">Dieser Browser unterstützt keine Spracherkennung. Bitte verwende zum Beispiel Chrome oder Edge.</p>;
    }

    return (
        <>
            <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
                {showFullscreen ? (
                    <div className="absolute w-screen h-screen top-0 left-0 z-40 overflow-hidden pointer-events-none">
                        <div className={`${requestImage ? 'opacity-100' : 'opacity-0'} duration-500 flex w-7 h-7 items-center justify-center z-30 top-2 left-2 animate-spin absolute text-white text-xl p-2 py-1 bg-black/70 rounded-full`}>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6 w-5 absolute text-white">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                            </svg>
                        </div>
                        <div className="flex items-center justify-center z-30 top-2 right-2 absolute text-white text-xl p-2 py-1 bg-black/70 rounded-md">{wordCount - transcript.split(' ').length >= 0 ? wordCount - transcript.split(' ').length + 1 : ''}</div>
                        <div className="w-full absolute bottom-2">
                            <p id="transcript-view-field" className="relative text-center text-xl mx-4 text-white bg-black/70 rounded-md">
                                {transcriptedWords}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div>
                        <h1 className="page-title">Live-Visualisierung</h1>
                        <p className="mb-4 mt-1 text-sm text-slate-600">Erzeugt während eines Vortrags fortlaufend Bilder zum Gesprochenen.</p>
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            {!listening ? (
                                <button type="button" className="btn btn-primary" onClick={() => SpeechRecognition.startListening({ continuous: true, language: language })}>
                                    Starten
                                </button>
                            ) : (
                                <button type="button" className="btn btn-danger" onClick={() => OnStoppButtonClicked()}>
                                    Stoppen
                                </button>
                            )}
                            <button type="button" className="btn btn-secondary" onClick={() => ToggleFullscreenMode()}>
                                Vollbild
                            </button>
                            {imageOneLoaded || imageTwoLoaded ? (
                                <button type="button" className="btn btn-secondary" aria-pressed={showDetails} onClick={() => setShowDetails(!showDetails)}>
                                    Details
                                </button>
                            ) : (
                                ''
                            )}
                        </div>
                        <div className="mb-3 flex flex-wrap items-end gap-4">
                            <label className="label">
                                Wörter je Bild
                                <input className="input w-28" id="number-input" type="number" min={10} max={999} value={wordCount} onChange={handleChange} />
                            </label>
                            <label className="label">
                                Sprache
                                <select className="input w-28" value={language} onChange={(e) => handleLanguageChange(e)}>
                                    <option value={'de-DE'}>Deutsch</option>
                                    <option value={'en-US'}>Englisch</option>
                                    <option value={'ro-RO'}>Rumänisch</option>
                                </select>
                            </label>
                            <label className="flex items-center gap-2 py-2 text-sm">
                                <input type="checkbox" className="h-4 w-4" checked={analyzeMode} onChange={() => ToggleAnalyzeMode()} />
                                Kernaussage analysieren
                            </label>
                            <label className="flex items-center gap-2 py-2 text-sm">
                                <input type="checkbox" className="h-4 w-4" checked={historyMode} onChange={() => ToggleHistoryMode()} />
                                Verlauf einbeziehen
                            </label>
                        </div>
                        <label className="label mb-2">
                            Zusätzliche Bildvorgaben (optional)
                            <input className="input" id="text-input" type="text" value={styleInputWords} onChange={handleChangeStyleInput} />
                        </label>
                        <p id="transcript-view-field" className="text-sm mt-2 mb-2" aria-live="polite">
                            {transcriptedWords}
                        </p>
                    </div>
                )}

                <div className={showFullscreen ? '' : 'relative mb-8 heiht-screen-width'}>
                    <div className={showFullscreen ? 'absolute top-0 left-0 bg-black w-screen min-h-screen z-10' : ''} onClick={() => ToggleFullscreenMode()}></div>
                    <ImageFullscreen item={imageDataOne} showDetails={showDetails} showFullscreen={showFullscreen} toggleFullscreenMode={ToggleFullscreenMode} imageOnFront={imageOneOnFront}></ImageFullscreen>
                    <ImageFullscreen item={imageDataTwo} showDetails={showDetails} showFullscreen={showFullscreen} toggleFullscreenMode={ToggleFullscreenMode} imageOnFront={!imageOneOnFront}></ImageFullscreen>
                </div>

                {!showFullscreen && (
                    <div className="overflow-y-scroll">
                        {allImagesArray.map((image: ImageData, index: number) => {
                            if (index != 0) {
                                return (
                                    <div key={`image-${index}`} className="relative object-cover w-full mb-1 rounded-lg overflow-hidden">
                                        <img src={`data:image/png;base64, ${image?.imageBase64 ?? 'R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}`} alt={image?.prompt} loading="lazy" />
                                    </div>
                                );
                            }
                        })}
                    </div>
                )}
            </div>
        </>
    );
};

export default Dictaphone;
