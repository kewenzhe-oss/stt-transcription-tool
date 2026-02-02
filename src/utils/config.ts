import { config } from 'dotenv';
config();

export interface AppConfig {
    openaiApiKey: string;
    geminiApiKey?: string;
    nvidiaApiKey?: string;
    port: number;
    host: string;
    chunkDurationMinutes: number;
    maxConcurrentChunks: number;
    cacheDir: string;
    outputDir: string;
}

export function getConfig(): AppConfig {
    return {
        openaiApiKey: process.env.OPENAI_API_KEY || '',
        geminiApiKey: process.env.GEMINI_API_KEY,
        nvidiaApiKey: process.env.NVIDIA_API_KEY,
        port: parseInt(process.env.PORT || '3001', 10),
        host: process.env.HOST || 'localhost',
        chunkDurationMinutes: parseInt(process.env.CHUNK_DURATION_MINUTES || '10', 10),
        maxConcurrentChunks: parseInt(process.env.MAX_CONCURRENT_CHUNKS || '3', 10),
        cacheDir: process.env.CACHE_DIR || '.cache',
        outputDir: process.env.OUTPUT_DIR || 'output',
    };
}

export function validateConfig(config: AppConfig): void {
    if (!config.openaiApiKey) {
        throw new Error('OPENAI_API_KEY is required. Please set it in your .env file.');
    }
}
