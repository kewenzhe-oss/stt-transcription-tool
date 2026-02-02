import OpenAI from 'openai';
import fs from 'fs';
import { getConfig } from '../utils/config.js';
import type { AudioChunk } from './audio-chunker.js';

export interface TranscriptionSegment {
    id: number;
    start: number;
    end: number;
    text: string;
    language?: string;
    confidence?: number;
}

export interface ChunkTranscription {
    chunkIndex: number;
    segments: TranscriptionSegment[];
    language: string;
    text: string;
}

export interface TranscriptionResult {
    text: string;
    segments: TranscriptionSegment[];
    detectedLanguages: string[];
    duration: number;
}

// Language code mapping
const LANGUAGE_NAMES: Record<string, string> = {
    en: 'English',
    zh: 'Chinese (Mandarin)',
    yue: 'Cantonese',
    'zh-TW': 'Chinese (Traditional)',
    'zh-CN': 'Chinese (Simplified)',
};

export class TranscriptionService {
    private client: OpenAI;
    private maxRetries = 3;
    private retryDelay = 1000;

    constructor() {
        const config = getConfig();
        this.client = new OpenAI({
            apiKey: config.openaiApiKey,
        });
    }

    /**
     * Transcribe a single audio chunk
     */
    async transcribeChunk(chunk: AudioChunk): Promise<ChunkTranscription> {
        let lastError: Error | null = null;

        for (let attempt = 0; attempt < this.maxRetries; attempt++) {
            try {
                const audioFile = fs.createReadStream(chunk.path);

                const response = await this.client.audio.transcriptions.create({
                    file: audioFile,
                    model: 'whisper-1',
                    response_format: 'verbose_json',
                    timestamp_granularities: ['segment'],
                });

                const segments: TranscriptionSegment[] = (response.segments || []).map(
                    (seg, idx) => ({
                        id: idx,
                        start: chunk.startTime + seg.start,
                        end: chunk.startTime + seg.end,
                        text: seg.text,
                        confidence: seg.no_speech_prob ? 1 - seg.no_speech_prob : undefined,
                    })
                );

                return {
                    chunkIndex: chunk.index,
                    segments,
                    language: response.language || 'unknown',
                    text: response.text,
                };
            } catch (error) {
                lastError = error as Error;

                if (attempt < this.maxRetries - 1) {
                    await this.sleep(this.retryDelay * Math.pow(2, attempt));
                }
            }
        }

        throw new Error(
            `Failed to transcribe chunk ${chunk.index} after ${this.maxRetries} attempts: ${lastError?.message}`
        );
    }

    /**
     * Transcribe multiple chunks with progress callback
     */
    async transcribeChunks(
        chunks: AudioChunk[],
        onProgress?: (completed: number, total: number) => void
    ): Promise<ChunkTranscription[]> {
        const results: ChunkTranscription[] = [];
        const config = getConfig();
        const maxConcurrent = config.maxConcurrentChunks;

        for (let i = 0; i < chunks.length; i += maxConcurrent) {
            const batch = chunks.slice(i, i + maxConcurrent);
            const batchResults = await Promise.all(
                batch.map((chunk) => this.transcribeChunk(chunk))
            );
            results.push(...batchResults);

            if (onProgress) {
                onProgress(Math.min(i + maxConcurrent, chunks.length), chunks.length);
            }
        }

        // Sort by chunk index to maintain order
        results.sort((a, b) => a.chunkIndex - b.chunkIndex);
        return results;
    }

    /**
     * Detect language from a short audio sample
     */
    async detectLanguage(audioPath: string): Promise<string> {
        try {
            const audioFile = fs.createReadStream(audioPath);

            const response = await this.client.audio.transcriptions.create({
                file: audioFile,
                model: 'whisper-1',
                response_format: 'verbose_json',
            });

            return response.language || 'unknown';
        } catch {
            return 'unknown';
        }
    }

    /**
     * Get human-readable language name
     */
    getLanguageName(code: string): string {
        return LANGUAGE_NAMES[code] || code;
    }

    private sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

export const transcriptionService = new TranscriptionService();
