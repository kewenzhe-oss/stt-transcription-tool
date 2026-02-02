import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs/promises';
import { getConfig } from '../utils/config.js';

export interface AudioInfo {
    duration: number;
    format: string;
    channels: number;
    sampleRate: number;
}

export interface ExtractionResult {
    audioPath: string;
    info: AudioInfo;
}

/**
 * Extract audio from a video file using FFmpeg
 */
export async function extractAudio(
    videoPath: string,
    outputDir?: string
): Promise<ExtractionResult> {
    const config = getConfig();
    const outDir = outputDir || config.cacheDir;

    await fs.mkdir(outDir, { recursive: true });

    const baseName = path.basename(videoPath, path.extname(videoPath));
    const audioPath = path.join(outDir, `${baseName}.wav`);

    return new Promise((resolve, reject) => {
        ffmpeg(videoPath)
            .noVideo()
            .audioCodec('pcm_s16le')
            .audioFrequency(16000)
            .audioChannels(1)
            .format('wav')
            .on('error', (err) => {
                reject(new Error(`Failed to extract audio: ${err.message}`));
            })
            .on('end', async () => {
                try {
                    const info = await getAudioInfo(audioPath);
                    resolve({ audioPath, info });
                } catch (err) {
                    reject(err);
                }
            })
            .save(audioPath);
    });
}

/**
 * Get audio file information
 */
export function getAudioInfo(audioPath: string): Promise<AudioInfo> {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(audioPath, (err, metadata) => {
            if (err) {
                reject(new Error(`Failed to probe audio: ${err.message}`));
                return;
            }

            const audioStream = metadata.streams.find((s) => s.codec_type === 'audio');
            if (!audioStream) {
                reject(new Error('No audio stream found'));
                return;
            }

            resolve({
                duration: metadata.format.duration || 0,
                format: metadata.format.format_name || 'unknown',
                channels: audioStream.channels || 1,
                sampleRate: audioStream.sample_rate ? parseInt(String(audioStream.sample_rate), 10) : 16000,
            });
        });
    });
}

/**
 * Get video file duration in seconds
 */
export function getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(videoPath, (err, metadata) => {
            if (err) {
                reject(new Error(`Failed to probe video: ${err.message}`));
                return;
            }
            resolve(metadata.format.duration || 0);
        });
    });
}

/**
 * Check if file is a supported video format
 */
export function isSupportedVideoFormat(filePath: string): boolean {
    const supportedExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.wmv', '.flv'];
    const ext = path.extname(filePath).toLowerCase();
    return supportedExtensions.includes(ext);
}

/**
 * Check if file is an audio-only format (doesn't need video extraction)
 */
export function isAudioFile(filePath: string): boolean {
    const audioExtensions = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.wma'];
    const ext = path.extname(filePath).toLowerCase();
    return audioExtensions.includes(ext);
}
