'use server';

import { SentimentAnalysis } from '@/utils/spacy';
import { AnalysesDataRequest, AnalysesDataResponse } from '@/types';
import { NextResponse, NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
    const data: AnalysesDataRequest = await request.json();
    const analysesData: AnalysesDataResponse = await SentimentAnalysis(data.spokenText, data.language);

    const result = {
        mood: analysesData.mood,
        perspective: analysesData.perspective,
        sentiment_assessments: analysesData.sentiment_assessments,
    };

    return NextResponse.json(result);
}
