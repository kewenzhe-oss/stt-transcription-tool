import path from 'path';
import fs from 'fs/promises';
import { extractAudio, getVideoDuration, getAudioInfo, isAudioFile } from '../core/audio-extractor.js';
import { chunkAudio, cleanupChunks } from '../core/audio-chunker.js';
import { transcriptionService } from '../core/transcription-service.js';
import { mergeTranscriptions } from '../core/transcript-merger.js';
import { formatTranscript } from '../formatters/index.js';
import { summarizer } from '../ai/summarizer.js';
import { getConfig } from '../utils/config.js';
import { cache, type JobState } from '../utils/cache.js';

export interface ProcessUpdate extends Partial<JobState> {
    phase?: string;
    progress?: number;
    eta?: number;
}

export type ProgressCallback = (update: ProcessUpdate) => void;

/**
 * Process a video file through the complete pipeline
 */
export async function processVideo(
    jobId: string,
    videoPath: string,
    onProgress: ProgressCallback
): Promise<void> {
    const config = getConfig();
    const outputDir = path.join(config.outputDir, jobId);
    await fs.mkdir(outputDir, { recursive: true });

    const startTime = Date.now();

    try {
        // Phase 1: Analyze file
        onProgress({ status: 'processing', phase: 'analysis', progress: 0 });
        console.log(`[${jobId}] Analyzing file...`);

        let audioPath: string;
        let audioDuration: number;

        // Check if input is already an audio file
        if (isAudioFile(videoPath)) {
            console.log(`[${jobId}] Input is audio file, skipping extraction...`);
            audioPath = videoPath;
            const audioInfo = await getAudioInfo(videoPath);
            audioDuration = audioInfo.duration;
            console.log(`[${jobId}] Audio duration: ${Math.round(audioDuration)} seconds`);
            onProgress({ phase: 'extraction', progress: 10 }); // Skip to next phase
        } else {
            // Video file - need to extract audio
            const duration = await getVideoDuration(videoPath);
            console.log(`[${jobId}] Video duration: ${Math.round(duration)} seconds`);

            // Phase 2: Extract audio
            onProgress({ phase: 'extraction', progress: 5 });
            console.log(`[${jobId}] Extracting audio...`);

            const { audioPath: extractedPath, info } = await extractAudio(videoPath);
            audioPath = extractedPath;
            audioDuration = info.duration;
            console.log(`[${jobId}] Audio extracted: ${info.duration}s, ${info.sampleRate}Hz`);
        }

        // Phase 3: Chunk audio
        onProgress({ phase: 'chunking', progress: 10 });
        console.log(`[${jobId}] Chunking audio...`);

        const { chunks, totalDuration } = await chunkAudio(audioPath, audioDuration);
        console.log(`[${jobId}] Created ${chunks.length} chunks`);

        onProgress({ totalChunks: chunks.length });

        // Phase 4: Transcribe chunks
        console.log(`[${jobId}] Starting transcription...`);
        const transcriptions = await transcriptionService.transcribeChunks(
            chunks,
            (completed, total) => {
                const progress = 10 + (completed / total) * 60; // 10-70% for transcription
                const elapsed = Date.now() - startTime;
                const eta = (elapsed / progress) * (100 - progress);

                onProgress({
                    phase: 'transcription',
                    progress: Math.round(progress),
                    completedChunks: Array.from({ length: completed }, (_, i) => i),
                    eta: Math.round(eta / 1000),
                });
            }
        );

        // Phase 5: Merge transcriptions
        onProgress({ phase: 'merging', progress: 70 });
        console.log(`[${jobId}] Merging transcriptions...`);

        const merged = mergeTranscriptions(transcriptions, chunks);
        console.log(`[${jobId}] Detected languages: ${merged.detectedLanguages.join(', ')}`);

        // Phase 6: Generate output formats
        onProgress({ phase: 'formatting', progress: 75 });
        console.log(`[${jobId}] Generating output formats...`);

        const formats: Array<'txt' | 'srt' | 'vtt' | 'md'> = ['txt', 'srt', 'vtt', 'md'];
        for (const format of formats) {
            const content = formatTranscript(merged, format);
            await fs.writeFile(path.join(outputDir, `transcript.${format}`), content);
        }

        // Phase 7: AI Summarization
        onProgress({ phase: 'summarization', progress: 80 });
        console.log(`[${jobId}] Generating AI summary...`);

        try {
            const summary = await summarizer.summarize(merged);
            await fs.writeFile(path.join(outputDir, 'summary.md'), summary.fullMarkdown);
            console.log(`[${jobId}] Summary generated successfully`);
        } catch (error) {
            console.error(`[${jobId}] Summary generation failed:`, error);
            // Continue without summary - not a fatal error
        }

        // Phase 8: Cleanup
        onProgress({ phase: 'cleanup', progress: 95 });
        console.log(`[${jobId}] Cleaning up temporary files...`);

        try {
            await cleanupChunks(chunks);
            await fs.unlink(audioPath);
        } catch {
            // Ignore cleanup errors
        }

        // Complete
        const totalTime = Math.round((Date.now() - startTime) / 1000);
        console.log(`[${jobId}] Processing complete in ${totalTime}s`);

        onProgress({
            status: 'completed',
            phase: 'complete',
            progress: 100,
        });

    } catch (error) {
        console.error(`[${jobId}] Processing failed:`, error);
        throw error;
    }
}
