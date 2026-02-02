import type { MergedTranscript } from '../core/transcript-merger.js';
import { formatTimestamp } from '../core/transcript-merger.js';

/**
 * Format transcript as plain text
 */
export function formatAsText(
    transcript: MergedTranscript,
    includeTimestamps: boolean = false
): string {
    if (!includeTimestamps) {
        return transcript.text;
    }

    const lines: string[] = [];

    for (const segment of transcript.segments) {
        const timestamp = formatTimestamp(segment.start);
        lines.push(`[${timestamp}] ${segment.text.trim()}`);
    }

    return lines.join('\n');
}
