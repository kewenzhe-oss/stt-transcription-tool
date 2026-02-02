import type { MergedTranscript } from '../core/transcript-merger.js';
import { formatTimestamp, getLanguageIndicator } from '../core/transcript-merger.js';

export interface MarkdownOptions {
    includeTimestamps: boolean;
    includeLanguageIndicators: boolean;
    includeToc: boolean;
    videoTitle?: string;
    videoPath?: string;
}

const defaultOptions: MarkdownOptions = {
    includeTimestamps: true,
    includeLanguageIndicators: true,
    includeToc: true,
};

/**
 * Format transcript as rich Markdown
 */
export function formatAsMarkdown(
    transcript: MergedTranscript,
    options: Partial<MarkdownOptions> = {}
): string {
    const opts = { ...defaultOptions, ...options };
    const lines: string[] = [];

    // Header
    lines.push('# Transcript');
    lines.push('');

    if (opts.videoTitle) {
        lines.push(`**Source:** ${opts.videoTitle}`);
    }

    lines.push(`**Total Duration:** ${formatTimestamp(transcript.duration)}`);
    lines.push(`**Detected Languages:** ${transcript.detectedLanguages.join(', ')}`);
    lines.push(`**Generated:** ${new Date().toISOString()}`);
    lines.push('');

    // Table of Contents by language segments
    if (opts.includeToc && transcript.languageSegments.length > 1) {
        lines.push('## Table of Contents');
        lines.push('');
        for (let i = 0; i < transcript.languageSegments.length; i++) {
            const langSeg = transcript.languageSegments[i];
            const indicator = getLanguageIndicator(langSeg.language);
            const timestamp = formatTimestamp(langSeg.startTime);
            lines.push(`- [${timestamp}] ${indicator} - Section ${i + 1}`);
        }
        lines.push('');
        lines.push('---');
        lines.push('');
    }

    // Full transcript
    lines.push('## Full Transcript');
    lines.push('');

    let currentLanguage = '';
    for (const segment of transcript.segments) {
        // Add language indicator when language changes
        if (opts.includeLanguageIndicators && segment.language && segment.language !== currentLanguage) {
            currentLanguage = segment.language;
            lines.push(`### ${getLanguageIndicator(currentLanguage)}`);
            lines.push('');
        }

        let line = segment.text.trim();

        if (opts.includeTimestamps) {
            const timestamp = formatTimestamp(segment.start);
            line = `**[${timestamp}]** ${line}`;
        }

        lines.push(line);
        lines.push('');
    }

    return lines.join('\n');
}

/**
 * Format a compact markdown version for AI processing
 */
export function formatAsCompactMarkdown(transcript: MergedTranscript): string {
    const lines: string[] = [];

    lines.push('# Transcript');
    lines.push('');
    lines.push(`Duration: ${formatTimestamp(transcript.duration)}`);
    lines.push(`Languages: ${transcript.detectedLanguages.join(', ')}`);
    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push(transcript.text);

    return lines.join('\n');
}
