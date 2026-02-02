import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Assuming yt-dlp is in the project root, relative to this file: ../../yt-dlp
const YTDLP_PATH = path.resolve(__dirname, '../../yt-dlp');

export function validateYoutubeUrl(url: string): boolean {
    // Simple regex or trust yt-dlp to validate
    return /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/.test(url);
}

export async function getVideoInfo(url: string) {
    return new Promise((resolve, reject) => {
        const process = spawn(YTDLP_PATH, ['--dump-json', url]);
        let data = '';

        process.stdout.on('data', (chunk) => data += chunk);
        process.stderr.on('data', (chunk) => console.error(`yt-dlp stderr: ${chunk}`));

        process.on('close', (code) => {
            if (code === 0) {
                try {
                    const info = JSON.parse(data);
                    resolve({
                        title: info.title,
                        duration: info.duration,
                        videoId: info.id
                    });
                } catch (e) {
                    reject(new Error('Failed to parse video info'));
                }
            } else {
                reject(new Error(`yt-dlp exited with code ${code}`));
            }
        });
    });
}

export function downloadAudio(url: string, outputDir: string): Promise<string> {
    return new Promise((resolve, reject) => {
        try {
            if (!validateYoutubeUrl(url)) {
                return reject(new Error('Invalid YouTube URL'));
            }

            // Extract video ID first to check cache
            const videoIdMatch = url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})(?:&|\?|\/|$)/);
            const videoId = videoIdMatch ? videoIdMatch[1] : Date.now().toString();
            const outputPath = path.join(outputDir, `${videoId}.mp3`);

            if (fs.existsSync(outputPath)) {
                console.log('Audio already exists:', outputPath);
                return resolve(outputPath);
            }

            console.log('Starting download with yt-dlp for:', url);

            // Command: yt-dlp -x --audio-format mp3 --audio-quality 128k -o "output.mp3" URL
            const args = [
                '-x',
                '--audio-format', 'mp3',
                '--audio-quality', '128k',
                '-o', outputPath,
                url
            ];

            // Add cookies if available
            if (process.env.YOUTUBE_COOKIES_PATH) {
                args.push('--cookies', process.env.YOUTUBE_COOKIES_PATH);
            }

            const processRef = spawn(YTDLP_PATH, args);

            processRef.stdout.on('data', (data) => console.log(`yt-dlp: ${data}`));
            processRef.stderr.on('data', (data) => console.error(`yt-dlp stderr: ${data}`));

            processRef.on('close', (code) => {
                if (code === 0) {
                    console.log('Download finished');
                    resolve(outputPath);
                } else {
                    reject(new Error(`yt-dlp exited with code ${code}`));
                }
            });

        } catch (error) {
            reject(error);
        }
    });
}
