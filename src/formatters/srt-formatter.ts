import type { MergedTranscript, TranscriptionSegment } from '../core/transcript-merger.js';
import { formatSrtTimestamp } from '../core/transcript-merger.js';

/**
 * Format transcript as SRT (SubRip) subtitle format
 */
export function formatAsSrt(transcript: MergedTranscript): string {
    const lines: string[] = [];

    for (let i = 0; i < transcript.segments.length; i++) {
        const segment = transcript.segments[i];
        const index = i + 1;
        const startTime = formatSrtTimestamp(segment.start);
        const endTime = formatSrtTimestamp(segment.end);

        lines.push(String(index));
        lines.push(`${startTime} --> ${endTime}`);
        lines.push(segment.text.trim());
        lines.push(''); // Empty line separator
    }

    return lines.join('\n');
}

/**
 * Parse SRT content back to segments
 */
export function parseSrt(content: string): TranscriptionSegment[] {
    const segments: TranscriptionSegment[] = [];
    const blocks = content.trim().split(/\n\n+/);

    for (const block of blocks) {
        const lines = block.split('\n');
        if (lines.length < 3) continue;

        const timeLine = lines[1];
        const match = timeLine.match(
            /(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})/
        );

        if (!match) continue;

        const start =
            parseInt(match[1]) * 3600 +
            parseInt(match[2]) * 60 +
            parseInt(match[3]) +
            parseInt(match[4]) / 1000;

        const end =
            parseInt(match[5]) * 3600 +
            parseInt(match[6]) * 60 +
            parseInt(match[7]) +
            parseInt(match[8]) / 1000;

        segments.push({
            id: segments.length,
            start,
            end,
            text: lines.slice(2).join('\n'),
        });
    }

    return segments;
}
