import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { v4 as uuidv4 } from 'uuid';
import { getConfig, validateConfig } from '../utils/config.js';
import { cache, type JobState } from '../utils/cache.js';
import { processVideo, type ProcessUpdate } from './processor.js';
import { validateYoutubeUrl, downloadAudio } from '../core/youtube.js';

const app = express();
const config = getConfig();

// Middleware
app.use(cors());
app.use(express.json());

// File upload configuration
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = path.join(config.cacheDir, 'uploads');
        await fs.mkdir(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${uuidv4()}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: {
        fileSize: 20 * 1024 * 1024 * 1024, // 20GB limit for large videos
    },
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.wmv', '.flv', '.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.wma'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedExtensions.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported file type: ${ext}`));
        }
    },
});

// Job tracking
const jobs = new Map<string, JobState>();
const wsClients = new Map<string, Set<WebSocket>>();

// Routes
app.post('/api/youtube', async (req, res) => {
    try {
        const { url } = req.body;
        if (!url || !validateYoutubeUrl(url)) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }

        const jobId = uuidv4();
        // Create upload dir if not exists
        const uploadDir = path.join(config.cacheDir, 'uploads');
        await fs.mkdir(uploadDir, { recursive: true });

        const jobState: JobState = {
            jobId,
            filePath: '',
            totalChunks: 0,
            completedChunks: [],
            status: 'pending',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        jobs.set(jobId, jobState);
        await cache.saveJobState(jobId, jobState);

        res.json({ jobId, status: 'pending' });

        // Start processing in background
        (async () => {
            try {
                // Update status to downloading
                if (jobs.has(jobId)) {
                    const job = jobs.get(jobId)!;
                    job.status = 'downloading';
                    job.updatedAt = Date.now();
                    await cache.saveJobState(jobId, job);
                    broadcastToJob(jobId, { type: 'status', ...job });
                }

                const filePath = await downloadAudio(url, uploadDir);

                // Update status to processing
                if (jobs.has(jobId)) {
                    const job = jobs.get(jobId)!;
                    job.filePath = filePath;
                    job.status = 'processing';
                    job.updatedAt = Date.now();
                    await cache.saveJobState(jobId, job);
                    broadcastToJob(jobId, { type: 'status', ...job });
                }

                await processVideo(jobId, filePath, (update: ProcessUpdate) => {
                    if (jobs.has(jobId)) {
                        const job = jobs.get(jobId)!;
                        Object.assign(job, update, { updatedAt: Date.now() });
                        cache.saveJobState(jobId, job);
                        broadcastToJob(jobId, { type: 'progress', ...job });
                    }
                });
            } catch (error: any) {
                console.error('YouTube processing error:', error);
                const job = jobs.get(jobId);
                if (job) {
                    job.status = 'failed';
                    job.error = error.message;
                    job.updatedAt = Date.now();
                    cache.saveJobState(jobId, job);
                    broadcastToJob(jobId, { type: 'error', error: error.message });
                }
            }
        })();

    } catch (error) {
        console.error('YouTube API error:', error);
        res.status(500).json({ error: 'Processing failed' });
    }
});
app.post('/api/upload', upload.single('video'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const jobId = uuidv4();
        const jobState: JobState = {
            jobId,
            filePath: req.file.path,
            totalChunks: 0,
            completedChunks: [],
            status: 'pending',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        jobs.set(jobId, jobState);
        await cache.saveJobState(jobId, jobState);

        // Start processing in background
        processVideo(jobId, req.file.path, (update: ProcessUpdate) => {
            if (jobs.has(jobId)) {
                const job = jobs.get(jobId)!;
                Object.assign(job, update, { updatedAt: Date.now() });
                cache.saveJobState(jobId, job);
                broadcastToJob(jobId, { type: 'progress', ...job });
            }
        }).catch((error: Error) => {
            const job = jobs.get(jobId);
            if (job) {
                job.status = 'failed';
                job.error = error.message;
                job.updatedAt = Date.now();
                cache.saveJobState(jobId, job);
                broadcastToJob(jobId, { type: 'error', error: error.message });
            }
        });

        res.json({ jobId, status: 'pending' });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});

app.get('/api/status/:jobId', async (req, res) => {
    const { jobId } = req.params;

    let job = jobs.get(jobId);
    if (!job) {
        const cachedJob = await cache.getJobState(jobId);
        if (cachedJob) {
            job = cachedJob;
            jobs.set(jobId, job);
        }
    }

    if (!job) {
        return res.status(404).json({ error: 'Job not found' });
    }

    res.json(job);
});

app.get('/api/download/:jobId/:format', async (req, res) => {
    const { jobId, format } = req.params;

    const job = jobs.get(jobId) || await cache.getJobState(jobId);
    if (!job || job.status !== 'completed') {
        return res.status(404).json({ error: 'Job not found or not completed' });
    }

    const outputDir = path.join(config.outputDir, jobId);
    const filename = `transcript.${format}`;
    const filePath = path.join(outputDir, filename);

    try {
        await fs.access(filePath);
        res.download(filePath);
    } catch {
        res.status(404).json({ error: `Format ${format} not available` });
    }
});

app.get('/api/download/:jobId/summary', async (req, res) => {
    const { jobId } = req.params;

    const job = jobs.get(jobId) || await cache.getJobState(jobId);
    if (!job || job.status !== 'completed') {
        return res.status(404).json({ error: 'Job not found or not completed' });
    }

    const outputDir = path.join(config.outputDir, jobId);
    const filePath = path.join(outputDir, 'summary.md');

    try {
        await fs.access(filePath);
        res.download(filePath);
    } catch {
        res.status(404).json({ error: 'Summary not available' });
    }
});

// Content endpoints for web display (returns text, not file download)
app.get('/api/content/:jobId/transcript', async (req, res) => {
    const { jobId } = req.params;

    const job = jobs.get(jobId) || await cache.getJobState(jobId);
    if (!job || job.status !== 'completed') {
        return res.status(404).json({ error: 'Job not found or not completed' });
    }

    const filePath = path.join(config.outputDir, jobId, 'transcript.txt');

    try {
        const content = await fs.readFile(filePath, 'utf-8');
        res.type('text/plain').send(content);
    } catch {
        res.status(404).json({ error: 'Transcript not available' });
    }
});

app.get('/api/content/:jobId/summary', async (req, res) => {
    const { jobId } = req.params;

    const job = jobs.get(jobId) || await cache.getJobState(jobId);
    if (!job || job.status !== 'completed') {
        return res.status(404).json({ error: 'Job not found or not completed' });
    }

    const filePath = path.join(config.outputDir, jobId, 'summary.md');

    try {
        const content = await fs.readFile(filePath, 'utf-8');
        res.type('text/markdown').send(content);
    } catch {
        res.status(404).json({ error: 'Summary not available' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// WebSocket broadcast helper
function broadcastToJob(jobId: string, message: object) {
    const clients = wsClients.get(jobId);
    if (clients) {
        const data = JSON.stringify(message);
        clients.forEach((ws) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(data);
            }
        });
    }
}

// Create HTTP server
const server = createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const jobId = url.searchParams.get('jobId');

    if (jobId) {
        if (!wsClients.has(jobId)) {
            wsClients.set(jobId, new Set());
        }
        wsClients.get(jobId)!.add(ws);

        ws.on('close', () => {
            const clients = wsClients.get(jobId);
            if (clients) {
                clients.delete(ws);
                if (clients.size === 0) {
                    wsClients.delete(jobId);
                }
            }
        });

        // Send current status if available
        const job = jobs.get(jobId);
        if (job) {
            ws.send(JSON.stringify({ type: 'status', ...job }));
        }
    }
});

// Start server
async function startServer() {
    try {
        validateConfig(config);
        await cache.init();
        await fs.mkdir(config.outputDir, { recursive: true });

        server.listen(config.port, config.host, () => {
            console.log(`🚀 Server running at http://${config.host}:${config.port}`);
            console.log(`📁 Output directory: ${config.outputDir}`);
            console.log(`💾 Cache directory: ${config.cacheDir}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
