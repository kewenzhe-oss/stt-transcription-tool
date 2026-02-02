import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { getConfig } from './config.js';

export interface CacheEntry<T> {
    data: T;
    timestamp: number;
    hash: string;
}

export class TranscriptionCache {
    private cacheDir: string;

    constructor() {
        this.cacheDir = getConfig().cacheDir;
    }

    async init(): Promise<void> {
        await fs.mkdir(this.cacheDir, { recursive: true });
    }

    private generateHash(filePath: string, chunkIndex: number): string {
        return crypto
            .createHash('md5')
            .update(`${filePath}:${chunkIndex}`)
            .digest('hex');
    }

    private getCachePath(hash: string): string {
        return path.join(this.cacheDir, `${hash}.json`);
    }

    async get<T>(filePath: string, chunkIndex: number): Promise<T | null> {
        const hash = this.generateHash(filePath, chunkIndex);
        const cachePath = this.getCachePath(hash);

        try {
            const data = await fs.readFile(cachePath, 'utf-8');
            const entry: CacheEntry<T> = JSON.parse(data);
            return entry.data;
        } catch {
            return null;
        }
    }

    async set<T>(filePath: string, chunkIndex: number, data: T): Promise<void> {
        const hash = this.generateHash(filePath, chunkIndex);
        const cachePath = this.getCachePath(hash);

        const entry: CacheEntry<T> = {
            data,
            timestamp: Date.now(),
            hash,
        };

        await fs.writeFile(cachePath, JSON.stringify(entry, null, 2));
    }

    async getJobState(jobId: string): Promise<JobState | null> {
        const statePath = path.join(this.cacheDir, `job_${jobId}.json`);
        try {
            const data = await fs.readFile(statePath, 'utf-8');
            return JSON.parse(data);
        } catch {
            return null;
        }
    }

    async saveJobState(jobId: string, state: JobState): Promise<void> {
        const statePath = path.join(this.cacheDir, `job_${jobId}.json`);
        await fs.writeFile(statePath, JSON.stringify(state, null, 2));
    }

    async clearJob(jobId: string): Promise<void> {
        const statePath = path.join(this.cacheDir, `job_${jobId}.json`);
        try {
            await fs.unlink(statePath);
        } catch {
            // Ignore if file doesn't exist
        }
    }
}

export interface JobState {
    jobId: string;
    filePath: string;
    totalChunks: number;
    completedChunks: number[];
    status: 'pending' | 'downloading' | 'processing' | 'completed' | 'failed' | 'suspended';
    error?: string;
    createdAt: number;
    updatedAt: number;
}

export const cache = new TranscriptionCache();
