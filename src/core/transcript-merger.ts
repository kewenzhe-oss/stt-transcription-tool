import type { ChunkTranscription, TranscriptionSegment, TranscriptionResult } from './transcription-service.js';
import type { AudioChunk } from './audio-chunker.js';

// Re-export for use by formatters
export type { TranscriptionSegment };

export interface MergedTranscript {
    text: string;
    segments: TranscriptionSegment[];
    languageSegments: LanguageSegment[];
    detectedLanguages: string[];
    duration: number;
}

export interface LanguageSegment {
    language: string;
    startTime: number;
    endTime: number;
    text: string;
}

/**
 * Merge chunk transcriptions into a single unified transcript
 */
export function mergeTranscriptions(
    chunkTranscriptions: ChunkTranscription[],
    chunks: AudioChunk[]
): MergedTranscript {
    // Sort by chunk index
    const sorted = [...chunkTranscriptions].sort((a, b) => a.chunkIndex - b.chunkIndex);

    // Collect all segments with adjusted timestamps
    const allSegments: TranscriptionSegment[] = [];
    const languageSegments: LanguageSegment[] = [];
    const detectedLanguages = new Set<string>();
    let currentLanguage = '';
    let languageStartTime = 0;
    let languageText: string[] = [];

    for (const chunkTrans of sorted) {
        detectedLanguages.add(chunkTrans.language);

        // Track language changes
        if (chunkTrans.language !== currentLanguage) {
            if (currentLanguage && languageText.length > 0) {
                const lastChunk = chunks.find(c => c.index === chunkTrans.chunkIndex - 1);
                languageSegments.push({
                    language: currentLanguage,
                    startTime: languageStartTime,
                    endTime: lastChunk?.endTime || 0,
                    text: languageText.join(' '),
                });
            }
            currentLanguage = chunkTrans.language;
            languageStartTime = chunks[chunkTrans.chunkIndex]?.startTime || 0;
            languageText = [];
        }

        languageText.push(chunkTrans.text);

        // Renumber segments sequentially
        for (const segment of chunkTrans.segments) {
            allSegments.push({
                ...segment,
                id: allSegments.length,
                language: chunkTrans.language,
            });
        }
    }

    // Add final language segment
    if (currentLanguage && languageText.length > 0) {
        const lastChunk = chunks[chunks.length - 1];
        languageSegments.push({
            language: currentLanguage,
            startTime: languageStartTime,
            endTime: lastChunk?.endTime || 0,
            text: languageText.join(' '),
        });
    }

    // Combine all text
    const fullText = sorted.map((ct) => ct.text).join('\n\n');
    const totalDuration = chunks.length > 0 ? chunks[chunks.length - 1].endTime : 0;

    return {
        text: fullText,
        segments: allSegments,
        languageSegments,
        detectedLanguages: Array.from(detectedLanguages),
        duration: totalDuration,
    };
}

/**
 * Format timestamp for display (HH:MM:SS.mmm)
 */
export function formatTimestamp(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms
            .toString()
            .padStart(3, '0')}`;
}

/**
 * Format timestamp for SRT format (HH:MM:SS,mmm)
 */
export function formatSrtTimestamp(seconds: number): string {
    return formatTimestamp(seconds).replace('.', ',');
}

/**
 * Get language indicator emoji/label
 */
export function getLanguageIndicator(language: string): string {
    const indicators: Record<string, string> = {
        en: '🇺🇸 EN',
        zh: '🇨🇳 ZH',
        yue: '🇭🇰 YUE',
        'zh-TW': '🇹🇼 ZH-TW',
        'zh-CN': '🇨🇳 ZH-CN',
    };
    return indicators[language] || `[${language.toUpperCase()}]`;
}
