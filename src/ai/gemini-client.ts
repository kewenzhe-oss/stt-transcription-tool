import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { getConfig } from '../utils/config.js';

export interface AIClient {
    generateText(prompt: string): Promise<string>;
    name: string;
}

/**
 * Google Gemini API client
 */
export class GeminiClient implements AIClient {
    private client: GoogleGenerativeAI;
    private model: string = 'gemini-2.0-flash';
    name = 'Gemini';

    constructor(apiKey: string) {
        this.client = new GoogleGenerativeAI(apiKey);
    }

    async generateText(prompt: string): Promise<string> {
        const model = this.client.getGenerativeModel({ model: this.model });
        const result = await model.generateContent(prompt);
        const response = result.response;
        return response.text();
    }
}

/**
 * OpenAI API client
 */
export class OpenAIClient implements AIClient {
    private client: OpenAI;
    private model: string = 'gpt-4o-mini';
    name = 'OpenAI';

    constructor(apiKey: string) {
        this.client = new OpenAI({ apiKey });
    }

    async generateText(prompt: string): Promise<string> {
        const response = await this.client.chat.completions.create({
            model: this.model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
            max_tokens: 2000,
        });

        return response.choices[0]?.message?.content || '';
    }
}

/**
 * Fallback AI client that tries primary and falls back to secondary
 */
export class FallbackAIClient implements AIClient {
    private primary: AIClient | null;
    private fallback: AIClient | null;
    name = 'Fallback';

    constructor(primary: AIClient | null, fallback: AIClient | null) {
        this.primary = primary;
        this.fallback = fallback;
        this.name = primary?.name || fallback?.name || 'None';
    }

    async generateText(prompt: string): Promise<string> {
        // Try primary first
        if (this.primary) {
            try {
                return await this.primary.generateText(prompt);
            } catch (error) {
                console.log(`[AI] ${this.primary.name} failed, trying fallback...`, error);
                if (this.fallback) {
                    this.name = this.fallback.name;
                    return await this.fallback.generateText(prompt);
                }
                throw error;
            }
        }

        // No primary, try fallback directly
        if (this.fallback) {
            return await this.fallback.generateText(prompt);
        }

        throw new Error('No AI client available');
    }
}

/**
 * Create AI client based on available API keys with automatic fallback
 */
export function createAIClient(): AIClient {
    const config = getConfig();

    const geminiClient = config.geminiApiKey ? new GeminiClient(config.geminiApiKey) : null;
    const openaiClient = config.openaiApiKey ? new OpenAIClient(config.openaiApiKey) : null;

    if (!geminiClient && !openaiClient) {
        throw new Error('No AI API key configured. Please set GEMINI_API_KEY or OPENAI_API_KEY.');
    }

    // Return fallback client that tries Gemini first, then OpenAI
    return new FallbackAIClient(geminiClient, openaiClient);
}

