import React, { useState, useCallback, useEffect, useRef } from 'react';

// Lucide-style SVG Icons (inline for simplicity)
const Icons = {
    upload: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
    ),
    file: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
        </svg>
    ),
    checkCircle: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    ),
    alertCircle: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    ),
    loader: (
        <svg className="icon spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
            <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="6" y2="12" />
            <line x1="18" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
            <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
        </svg>
    ),
    copy: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
    ),
    check: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    ),
    download: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
    ),
    refresh: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
    ),
    fileText: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
    ),
    sparkles: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.912 5.813a2 2 0 001.275 1.275L21 12l-5.813 1.912a2 2 0 00-1.275 1.275L12 21l-1.912-5.813a2 2 0 00-1.275-1.275L3 12l5.813-1.912a2 2 0 001.275-1.275L12 3z" />
        </svg>
    ),
    youtube: (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
            <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
        </svg>
    ),
};

interface JobStatus {
    jobId: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    phase?: string;
    progress?: number;
    eta?: number;
    error?: string;
    detectedLanguages?: string[];
}

interface ResultData {
    transcript: string;
    summary: string;
}

const SUPPORTED_FORMATS = [
    { label: 'MP4', type: 'video' },
    { label: 'MOV', type: 'video' },
    { label: 'AVI', type: 'video' },
    { label: 'MKV', type: 'video' },
    { label: 'MP3', type: 'audio' },
    { label: 'WAV', type: 'audio' },
    { label: 'M4A', type: 'audio' },
];

export default function App() {
    const [isDragging, setIsDragging] = useState(false);
    const [job, setJob] = useState<JobStatus | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [results, setResults] = useState<ResultData | null>(null);
    const [activeTab, setActiveTab] = useState<'summary' | 'transcript'>('summary');
    const [uploadMode, setUploadMode] = useState<'file' | 'youtube'>('file');
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const wsRef = useRef<WebSocket | null>(null);

    // Fetch results when job completes
    useEffect(() => {
        if (job?.status === 'completed' && job.jobId) {
            Promise.all([
                fetch(`/api/content/${job.jobId}/transcript`).then(r => r.ok ? r.text() : 'Transcript loading...'),
                fetch(`/api/content/${job.jobId}/summary`).then(r => r.ok ? r.text() : 'Summary generating...')
            ]).then(([transcript, summary]) => {
                setResults({ transcript, summary });
            });
        }
    }, [job?.status, job?.jobId]);

    // Connect to WebSocket for progress updates
    useEffect(() => {
        if (!job?.jobId || job.status === 'completed' || job.status === 'failed') {
            return;
        }

        const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws?jobId=${job.jobId}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setJob((prev) => (prev ? { ...prev, ...data } : prev));
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        return () => {
            ws.close();
        };
    }, [job?.jobId, job?.status]);

    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
    }, []);

    const uploadFile = async (file: File) => {
        setIsUploading(true);
        setJob(null);
        setResults(null);

        try {
            const formData = new FormData();
            formData.append('video', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Upload failed');
            }

            const { jobId } = await response.json();
            setJob({
                jobId,
                status: 'pending',
                progress: 0,
            });
        } catch (error) {
            setJob({
                jobId: '',
                status: 'failed',
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        } finally {
            setIsUploading(false);
        }
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            uploadFile(files[0]);
        }
    }, []);

    const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            uploadFile(files[0]);
        }
    }, []);

    const handleYoutubeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!youtubeUrl) return;

        setIsUploading(true);
        setJob(null);
        setResults(null);

        try {
            const response = await fetch('/api/youtube', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: youtubeUrl }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to process YouTube video');
            }

            const { jobId } = await response.json();
            setJob({
                jobId,
                status: 'pending',
                progress: 0,
            });
        } catch (error) {
            setJob({
                jobId: '',
                status: 'failed',
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        } finally {
            setIsUploading(false);
        }
    };

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    const copyToClipboard = async (text: string, type: 'summary' | 'transcript') => {
        try {
            await navigator.clipboard.writeText(text);
            setCopyFeedback(type);
            setTimeout(() => setCopyFeedback(null), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}m ${secs}s`;
    };

    const getPhaseLabel = (phase?: string) => {
        const labels: Record<string, string> = {
            analysis: 'Analyzing file...',
            extraction: 'Extracting audio...',
            chunking: 'Preparing audio chunks...',
            transcription: 'Transcribing with Whisper...',
            merging: 'Merging transcriptions...',
            formatting: 'Generating transcript...',
            summarization: 'Creating AI summary...',
            cleanup: 'Finalizing...',
            complete: 'Complete!',
        };
        return labels[phase || ''] || 'Processing...';
    };

    const resetJob = () => {
        setJob(null);
        setResults(null);
    };

    const renderMarkdown = (text: string) => {
        return text
            .replace(/^---$/gm, '<hr class="section-divider" />')
            .replace(/^# (.*)/gm, '<h1>$1</h1>')
            .replace(/^## (.*)/gm, '<h2>$1</h2>')
            .replace(/^### (.*)/gm, '<h3>$1</h3>')
            .replace(/^- \[ \] (.*)/gm, '<li class="checkbox unchecked">☐ $1</li>')
            .replace(/^- \[x\] (.*)/gm, '<li class="checkbox checked">☑ $1</li>')
            .replace(/^- (.*)/gm, '<li>$1</li>')
            .replace(/^\* (.*)/gm, '<li>$1</li>')
            .replace(/^(\d+)\. (.*)/gm, '<li class="numbered"><span class="num">$1.</span> $2</li>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^> (.*)/gm, '<blockquote>$1</blockquote>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/<p><\/p>/g, '');
    };

    return (
        <div className="app">
            <header className="header">
                <div className="header-content">
                    <div className="logo">
                        {Icons.sparkles}
                        <h1>STT Transcription</h1>
                    </div>
                    <p className="tagline">Multi-language transcription with AI summarization</p>
                </div>
            </header>

            <main className="main">
                {!job && (
                    <div className="mode-toggle">
                        <button
                            className={`mode-btn ${uploadMode === 'file' ? 'active' : ''}`}
                            onClick={() => setUploadMode('file')}
                        >
                            Upload File
                        </button>
                        <button
                            className={`mode-btn ${uploadMode === 'youtube' ? 'active' : ''}`}
                            onClick={() => setUploadMode('youtube')}
                        >
                            YouTube URL
                        </button>
                    </div>
                )}

                {!job && uploadMode === 'file' && (
                    <div
                        className={`upload-zone ${isDragging ? 'dragging' : ''}`}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={handleClick}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && handleClick()}
                        aria-label="Upload file"
                    >
                        <div className="upload-icon-wrapper">
                            {isUploading ? Icons.loader : Icons.upload}
                        </div>
                        <h3 className="upload-title">
                            {isUploading ? 'Uploading...' : 'Drop your file here'}
                        </h3>
                        <p className="upload-subtitle">or click to browse files</p>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*,audio/*,.mp4,.mov,.avi,.mkv,.webm,.mp3,.wav,.m4a"
                            onChange={handleFileSelect}
                            aria-hidden="true"
                        />
                        <div className="format-tags">
                            {SUPPORTED_FORMATS.map((format) => (
                                <span
                                    key={format.label}
                                    className={`format-tag ${format.type}`}
                                >
                                    {format.label}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {!job && uploadMode === 'youtube' && (
                    <div className="upload-zone">
                        <div className="upload-icon-wrapper">
                            {isUploading ? Icons.loader : Icons.youtube}
                        </div>
                        <h3 className="upload-title">
                            {isUploading ? 'Processing...' : 'Paste YouTube URL'}
                        </h3>
                        <p className="upload-subtitle">Enter a valid YouTube video URL to transmogrify</p>

                        <form onSubmit={handleYoutubeSubmit} className="input-group">
                            <input
                                type="text"
                                className="url-input"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={youtubeUrl}
                                onChange={(e) => setYoutubeUrl(e.target.value)}
                                disabled={isUploading}
                            />
                            <button type="submit" className="btn btn-secondary" disabled={!youtubeUrl || isUploading}>
                                {Icons.sparkles} Import
                            </button>
                        </form>
                    </div>
                )}

                {job && job.status !== 'completed' && (
                    <div className="progress-card">
                        <div className="progress-header">
                            <div className="progress-title">
                                {job.status === 'failed' ? Icons.alertCircle : Icons.loader}
                                <h3>
                                    {job.status === 'failed'
                                        ? 'Processing Failed'
                                        : 'Processing...'}
                                </h3>
                            </div>
                            <span className={`status-pill ${job.status}`}>{job.status}</span>
                        </div>

                        {job.status !== 'failed' && (
                            <>
                                <div className="progress-track">
                                    <div
                                        className="progress-fill"
                                        style={{ width: `${job.progress || 0}%` }}
                                    />
                                </div>

                                <div className="progress-meta">
                                    <span className="phase-text">{getPhaseLabel(job.phase)}</span>
                                    <span className="progress-stats">
                                        {job.progress}%
                                        {job.eta && job.eta > 0 && ` · ${formatTime(job.eta)} remaining`}
                                    </span>
                                </div>
                            </>
                        )}

                        {job.status === 'failed' && job.error && (
                            <div className="error-box">{job.error}</div>
                        )}
                    </div>
                )}

                {job?.status === 'completed' && results && (
                    <div className="results-panel">
                        <div className="results-header">
                            <div className="results-title">
                                {Icons.checkCircle}
                                <h3>Processing Complete</h3>
                            </div>
                            <button
                                className="btn btn-secondary"
                                onClick={resetJob}
                                type="button"
                            >
                                {Icons.refresh}
                                <span>New File</span>
                            </button>
                        </div>

                        <div className="tab-bar">
                            <button
                                className={`tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
                                onClick={() => setActiveTab('summary')}
                                type="button"
                            >
                                {Icons.sparkles}
                                <span>AI Summary</span>
                            </button>
                            <button
                                className={`tab-btn ${activeTab === 'transcript' ? 'active' : ''}`}
                                onClick={() => setActiveTab('transcript')}
                                type="button"
                            >
                                {Icons.fileText}
                                <span>Transcript</span>
                            </button>
                        </div>

                        <div className="content-area">
                            <button
                                className={`copy-btn ${copyFeedback === activeTab ? 'copied' : ''}`}
                                onClick={() => copyToClipboard(
                                    activeTab === 'summary' ? results.summary : results.transcript,
                                    activeTab
                                )}
                                type="button"
                            >
                                {copyFeedback === activeTab ? Icons.check : Icons.copy}
                                <span>{copyFeedback === activeTab ? 'Copied!' : `Copy ${activeTab === 'summary' ? 'Summary' : 'Transcript'}`}</span>
                            </button>

                            {activeTab === 'summary' && (
                                <div
                                    className="markdown-content"
                                    dangerouslySetInnerHTML={{ __html: renderMarkdown(results.summary) }}
                                />
                            )}
                            {activeTab === 'transcript' && (
                                <div className="transcript-content">
                                    <pre>{results.transcript}</pre>
                                </div>
                            )}
                        </div>

                        <div className="download-bar">
                            <a
                                href={`/api/download/${job.jobId}/summary`}
                                className="download-btn"
                                download
                            >
                                {Icons.download}
                                <span>Download Summary</span>
                            </a>
                            <a
                                href={`/api/download/${job.jobId}/txt`}
                                className="download-btn"
                                download
                            >
                                {Icons.download}
                                <span>Download Transcript</span>
                            </a>
                        </div>
                    </div>
                )}
            </main>

            <footer className="footer">
                <p>Powered by OpenAI Whisper & Gemini 2.0 Flash</p>
            </footer>
        </div>
    );
}
