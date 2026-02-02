export { formatAsText } from './txt-formatter.js';
export { formatAsSrt, parseSrt } from './srt-formatter.js';
export { formatAsVtt, formatAsVttWithLanguage } from './vtt-formatter.js';
export { formatAsMarkdown, formatAsCompactMarkdown, type MarkdownOptions } from './markdown-formatter.js';

import type { MergedTranscript } from '../core/transcript-merger.js';
import { formatAsText } from './txt-formatter.js';
import { formatAsSrt } from './srt-formatter.js';
import { formatAsVtt } from './vtt-formatter.js';
import { formatAsMarkdown } from './markdown-formatter.js';

export type OutputFormat = 'txt' | 'srt' | 'vtt' | 'md';

/**
 * Format transcript to the specified output format
 */
export function formatTranscript(
    transcript: MergedTranscript,
    format: OutputFormat
): string {
    switch (format) {
        case 'txt':
            return formatAsText(transcript, true);
        case 'srt':
            return formatAsSrt(transcript);
        case 'vtt':
            return formatAsVtt(transcript);
        case 'md':
            return formatAsMarkdown(transcript);
        default:
            throw new Error(`Unsupported format: ${format}`);
    }
}

/**
 * Get file extension for format
 */
export function getFileExtension(format: OutputFormat): string {
    return `.${format}`;
}

/**
 * Get MIME type for format
 */
export function getMimeType(format: OutputFormat): string {
    const mimeTypes: Record<OutputFormat, string> = {
        txt: 'text/plain',
        srt: 'application/x-subrip',
        vtt: 'text/vtt',
        md: 'text/markdown',
    };
    return mimeTypes[format];
}
