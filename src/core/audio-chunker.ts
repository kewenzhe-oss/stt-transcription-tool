import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs/promises';
import { getConfig } from '../utils/config.js';

export interface AudioChunk {
    index: number;
    path: string;
    startTime: number;
    endTime: number;
    duration: number;
}

export interface ChunkingResult {
    chunks: AudioChunk[];
    totalDuration: number;
}

/**
 * Split audio file into smaller chunks for processing
 */
export async function chunkAudio(
    audioPath: string,
    totalDuration: number,
    outputDir?: string
): Promise<ChunkingResult> {
    const config = getConfig();
    const chunkDuration = config.chunkDurationMinutes * 60; // Convert to seconds
    const outDir = outputDir || path.join(config.cacheDir, 'chunks');

    await fs.mkdir(outDir, { recursive: true });

    const numChunks = Math.ceil(totalDuration / chunkDuration);
    const chunks: AudioChunk[] = [];
    const baseName = path.basename(audioPath, path.extname(audioPath));

    const chunkPromises: Promise<AudioChunk>[] = [];

    for (let i = 0; i < numChunks; i++) {
        const startTime = i * chunkDuration;
        const endTime = Math.min((i + 1) * chunkDuration, totalDuration);
        const duration = endTime - startTime;
        const chunkPath = path.join(outDir, `${baseName}_chunk_${i.toString().padStart(4, '0')}.wav`);

        chunkPromises.push(
            createChunk(audioPath, chunkPath, startTime, duration, i, endTime)
        );
    }

    // Process chunks with concurrency limit
    const maxConcurrent = config.maxConcurrentChunks;
    for (let i = 0; i < chunkPromises.length; i += maxConcurrent) {
        const batch = chunkPromises.slice(i, i + maxConcurrent);
        const results = await Promise.all(batch);
        chunks.push(...results);
    }

    // Sort by index to maintain order
    chunks.sort((a, b) => a.index - b.index);

    return {
        chunks,
        totalDuration,
    };
}

/**
 * Create a single audio chunk
 */
function createChunk(
    inputPath: string,
    outputPath: string,
    startTime: number,
    duration: number,
    index: number,
    endTime: number
): Promise<AudioChunk> {
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .setStartTime(startTime)
            .setDuration(duration)
            .audioCodec('pcm_s16le')
            .audioFrequency(16000)
            .audioChannels(1)
            .format('wav')
            .on('error', (err) => {
                reject(new Error(`Failed to create chunk ${index}: ${err.message}`));
            })
            .on('end', () => {
                resolve({
                    index,
                    path: outputPath,
                    startTime,
                    endTime,
                    duration,
                });
            })
            .save(outputPath);
    });
}

/**
 * Clean up chunk files after processing
 */
export async function cleanupChunks(chunks: AudioChunk[]): Promise<void> {
    const deletePromises = chunks.map((chunk) =>
        fs.unlink(chunk.path).catch(() => {
            // Ignore errors if file doesn't exist
        })
    );
    await Promise.all(deletePromises);
}

/**
 * Calculate the number of chunks needed for a given duration
 */
export function calculateChunkCount(totalDuration: number): number {
    const config = getConfig();
    const chunkDuration = config.chunkDurationMinutes * 60;
    return Math.ceil(totalDuration / chunkDuration);
}
