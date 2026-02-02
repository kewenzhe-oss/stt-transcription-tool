import { createAIClient, type AIClient } from './gemini-client.js';
import {
    buildPrompt,
    estimateTokens,
    CHUNK_SUMMARY_PROMPT,
    HIERARCHICAL_SUMMARY_PROMPT,
    FULL_ANALYSIS_PROMPT,
} from './prompts.js';
import type { MergedTranscript } from '../core/transcript-merger.js';

export interface Summary {
    executiveSummary: string;
    keyPoints: string[];
    topics: string[];
    timeline?: string[];
    actionItems?: string[];
    notableQuotes?: string[];
    fullMarkdown: string;
}

export interface SummarizerOptions {
    chunkSize?: number; // Max tokens per chunk
    maxConcurrentChunks?: number;
}

const DEFAULT_OPTIONS: SummarizerOptions = {
    chunkSize: 4000, // ~4000 tokens per chunk
    maxConcurrentChunks: 2,
};

export class Summarizer {
    private client: AIClient;
    private options: SummarizerOptions;

    constructor(options: Partial<SummarizerOptions> = {}) {
        this.client = createAIClient();
        this.options = { ...DEFAULT_OPTIONS, ...options };
    }

    /**
     * Generate a comprehensive summary using hierarchical summarization
     */
    async summarize(transcript: MergedTranscript): Promise<Summary> {
        const text = transcript.text;
        const totalTokens = estimateTokens(text);
        const chunkSize = this.options.chunkSize!;

        console.log(`[Summarizer] Processing ${totalTokens} estimated tokens with ${this.client.name}`);

        // If text is small enough, process directly
        if (totalTokens <= chunkSize * 1.5) {
            return this.directSummarize(text);
        }

        // Otherwise, use hierarchical summarization
        return this.hierarchicalSummarize(text, totalTokens, chunkSize);
    }

    /**
     * Direct summarization for shorter content
     */
    private async directSummarize(text: string): Promise<Summary> {
        const prompt = buildPrompt(FULL_ANALYSIS_PROMPT, { content: text });
        const response = await this.client.generateText(prompt);

        // Use the raw AI response directly as fullMarkdown
        // This ensures we never lose content due to parsing issues
        const parsed = this.parseAnalysisResponse(response);

        // If parsing found content, use it; otherwise use raw response
        const hasContent = parsed.executiveSummary || parsed.keyPoints.length > 0 || parsed.topics.length > 0;

        if (hasContent) {
            return parsed;
        }

        // Fallback: use raw response with header
        const fullMarkdown = `# AI Summary\n\n*Generated: ${new Date().toISOString()}*\n\n${response}`;

        return {
            executiveSummary: '',
            keyPoints: [],
            topics: [],
            timeline: [],
            actionItems: [],
            notableQuotes: [],
            fullMarkdown,
        };
    }

    /**
     * Hierarchical summarization for longer content
     */
    private async hierarchicalSummarize(
        text: string,
        totalTokens: number,
        chunkSize: number
    ): Promise<Summary> {
        // Step 1: Split text into chunks
        const chunks = this.splitIntoChunks(text, chunkSize);
        console.log(`[Summarizer] Split into ${chunks.length} chunks`);

        // Step 2: Summarize each chunk
        const chunkSummaries: string[] = [];
        for (let i = 0; i < chunks.length; i++) {
            console.log(`[Summarizer] Processing chunk ${i + 1}/${chunks.length}`);
            const prompt = buildPrompt(CHUNK_SUMMARY_PROMPT, { content: chunks[i] });
            const summary = await this.client.generateText(prompt);
            chunkSummaries.push(`Section ${i + 1}: ${summary.trim()}`);
        }

        // Step 3: Generate final summary from chunk summaries
        const combinedSummaries = chunkSummaries.join('\n\n');

        // If combined summaries are still too long, recurse
        if (estimateTokens(combinedSummaries) > chunkSize * 1.5) {
            return this.hierarchicalSummarize(combinedSummaries, estimateTokens(combinedSummaries), chunkSize);
        }

        // Generate final analysis
        const hierarchicalPrompt = buildPrompt(HIERARCHICAL_SUMMARY_PROMPT, {
            summaries: combinedSummaries,
        });
        const hierarchicalResult = await this.client.generateText(hierarchicalPrompt);

        // Also generate detailed analysis on the combined summaries
        const detailedPrompt = buildPrompt(FULL_ANALYSIS_PROMPT, {
            content: combinedSummaries,
        });
        const detailedResult = await this.client.generateText(detailedPrompt);

        return this.parseAnalysisResponse(detailedResult, hierarchicalResult);
    }

    /**
     * Split text into chunks of approximately equal token count
     */
    private splitIntoChunks(text: string, maxTokens: number): string[] {
        const paragraphs = text.split(/\n\n+/);
        const chunks: string[] = [];
        let currentChunk: string[] = [];
        let currentTokens = 0;

        for (const para of paragraphs) {
            const paraTokens = estimateTokens(para);

            if (currentTokens + paraTokens > maxTokens && currentChunk.length > 0) {
                chunks.push(currentChunk.join('\n\n'));
                currentChunk = [para];
                currentTokens = paraTokens;
            } else {
                currentChunk.push(para);
                currentTokens += paraTokens;
            }
        }

        if (currentChunk.length > 0) {
            chunks.push(currentChunk.join('\n\n'));
        }

        return chunks;
    }

    /**
     * Parse the AI response into structured summary
     */
    private parseAnalysisResponse(response: string, hierarchicalResult?: string): Summary {
        const sections = {
            executiveSummary: '',
            keyPoints: [] as string[],
            topics: [] as string[],
            timeline: [] as string[],
            actionItems: [] as string[],
            notableQuotes: [] as string[],
        };

        // Extract Executive Summary
        const execMatch = response.match(/## Executive Summary\n([\s\S]*?)(?=\n##|$)/);
        if (execMatch) {
            sections.executiveSummary = execMatch[1].trim();
        } else if (hierarchicalResult) {
            // Use hierarchical result for executive summary
            const hierExec = hierarchicalResult.match(/1\. Executive Summary[:\s]*([\s\S]*?)(?=\n2\.|$)/);
            if (hierExec) {
                sections.executiveSummary = hierExec[1].trim();
            }
        }

        // Extract Key Points
        const keyPointsMatch = response.match(/## Key Points\n([\s\S]*?)(?=\n##|$)/);
        if (keyPointsMatch) {
            sections.keyPoints = keyPointsMatch[1]
                .split('\n')
                .filter((line) => line.startsWith('-') || line.startsWith('•'))
                .map((line) => line.replace(/^[-•]\s*/, '').trim());
        }

        // Extract Topics
        const topicsMatch = response.match(/## Topics Covered\n([\s\S]*?)(?=\n##|$)/);
        if (topicsMatch) {
            sections.topics = topicsMatch[1]
                .split('\n')
                .filter((line) => /^\d+\./.test(line))
                .map((line) => line.replace(/^\d+\.\s*/, '').trim());
        }

        // Extract Timeline
        const timelineMatch = response.match(/## Timeline of Important Events\n([\s\S]*?)(?=\n##|$)/);
        if (timelineMatch) {
            sections.timeline = timelineMatch[1]
                .split('\n')
                .filter((line) => line.startsWith('-'))
                .map((line) => line.replace(/^-\s*/, '').trim());
        }

        // Extract Action Items
        const actionMatch = response.match(/## Action Items\n([\s\S]*?)(?=\n##|$)/);
        if (actionMatch) {
            sections.actionItems = actionMatch[1]
                .split('\n')
                .filter((line) => line.startsWith('-'))
                .map((line) => line.replace(/^-\s*/, '').trim());
        }

        // Extract Notable Quotes
        const quotesMatch = response.match(/## Notable Quotes\n([\s\S]*?)(?=\n##|$)/);
        if (quotesMatch) {
            sections.notableQuotes = quotesMatch[1]
                .split('\n')
                .filter((line) => line.startsWith('-'))
                .map((line) => line.replace(/^-\s*/, '').trim());
        }

        // Build full markdown
        const fullMarkdown = this.buildSummaryMarkdown(sections);

        return {
            ...sections,
            fullMarkdown,
        };
    }

    /**
     * Build formatted markdown from summary sections
     */
    private buildSummaryMarkdown(sections: Omit<Summary, 'fullMarkdown'>): string {
        const lines: string[] = [];

        lines.push('# AI Summary');
        lines.push('');
        lines.push(`*Generated: ${new Date().toISOString()}*`);
        lines.push('');

        if (sections.executiveSummary) {
            lines.push('## Executive Summary');
            lines.push('');
            lines.push(sections.executiveSummary);
            lines.push('');
        }

        if (sections.keyPoints.length > 0) {
            lines.push('## Key Points');
            lines.push('');
            for (const point of sections.keyPoints) {
                lines.push(`- ${point}`);
            }
            lines.push('');
        }

        if (sections.topics.length > 0) {
            lines.push('## Topics Covered');
            lines.push('');
            for (let i = 0; i < sections.topics.length; i++) {
                lines.push(`${i + 1}. ${sections.topics[i]}`);
            }
            lines.push('');
        }

        if (sections.timeline && sections.timeline.length > 0) {
            lines.push('## Timeline');
            lines.push('');
            for (const event of sections.timeline) {
                lines.push(`- ${event}`);
            }
            lines.push('');
        }

        if (sections.actionItems && sections.actionItems.length > 0) {
            lines.push('## Action Items');
            lines.push('');
            for (const item of sections.actionItems) {
                lines.push(`- [ ] ${item}`);
            }
            lines.push('');
        }

        if (sections.notableQuotes && sections.notableQuotes.length > 0) {
            lines.push('## Notable Quotes');
            lines.push('');
            for (const quote of sections.notableQuotes) {
                lines.push(`> ${quote}`);
                lines.push('');
            }
        }

        return lines.join('\n');
    }
}

export const summarizer = new Summarizer();
