/**
 * Optimized prompts for AI summarization with token efficiency
 * Enhanced for professional formatting and multi-language support (EN/ZH/Cantonese)
 */

export const CHUNK_SUMMARY_PROMPT = `Act as a Senior Content Analyst. Analyze this transcript section and provide a concise summary.

TRANSCRIPT SECTION:
{content}

INSTRUCTIONS:
- Write exactly 2-3 sentences covering the main points
- Preserve any multi-language content (English, Chinese, Cantonese)
- Focus on facts, insights, and actionable information
- Note any speaker changes or important quotes

SUMMARY:`;

export const HIERARCHICAL_SUMMARY_PROMPT = `Act as a Senior Editor and Information Synthesizer. You are creating a final, cohesive report by integrating multiple provided section summaries.

INPUT CONTEXT:
The following text contains summaries from distinct sections:
"{summaries}"

OBJECTIVE:
Synthesize these inputs into a single unified narrative. Do not simply list the summaries sequentially; analyze them to identify cross-sectional patterns, resolve any redundancies, and smooth the transitions between topics.

OUTPUT REQUIREMENTS:
Provide the final summary in the following Markdown format:

### 1. Executive Summary
- **Constraint:** Write exactly 2-3 powerful sentences that capture the high-level conclusion and core value of the entire document.

### 2. Key Insights & Takeaways
- Provide a bulleted list of the most critical facts.
- Focus on outcomes and actionable information rather than just describing the content.

### 3. Thematic Analysis
- Identify and describe the 3-5 recurring themes or threads that connect the different sections.`;

export const FULL_ANALYSIS_PROMPT = `Act as a Senior Editor and Information Synthesizer. Analyze this transcript and create a professional, well-formatted summary report.

TRANSCRIPT:
{content}

OUTPUT REQUIREMENTS:
Create a comprehensive summary using the following Markdown structure. Use clear formatting with proper spacing for optimal readability.

---

## 📋 Executive Summary

Write exactly 2-3 powerful sentences that capture the core value and high-level conclusion. Be direct and impactful.

---

## 🎯 Key Insights & Takeaways

Provide a bulleted list of the most critical facts and actionable information:
- **Insight 1**: Brief explanation
- **Insight 2**: Brief explanation
- (continue as needed, max 5-7 points)

---

## 📌 Topics Covered

1. **Topic Title**: One-sentence description
2. **Topic Title**: One-sentence description
(continue as needed)

---

## 🗣️ Notable Moments

If applicable, include:
- Key quotes (preserve original language if non-English)
- Important statements or announcements
- Memorable phrases

---

## ✅ Action Items & Recommendations

If mentioned in the content:
- [ ] Action item 1
- [ ] Action item 2
(leave empty if not applicable)

---

## 🔄 Thematic Analysis

Identify 2-3 recurring themes or threads:
1. **Theme**: How it appears throughout the content
2. **Theme**: Cross-section patterns observed

---

FORMATTING RULES:
- Keep paragraphs short (2-3 sentences max)
- Use **bold** for important terms
- Preserve multi-language content (EN/ZH/Cantonese) where appropriate
- Ensure visual separation between sections
- Write in a professional, scannable format`;

export const KEY_POINTS_PROMPT = `Extract the key points from this transcript section in bullet point format. Be concise and focus on actionable insights.

TRANSCRIPT:
{content}

KEY POINTS:
- `;

export const TOPIC_EXTRACTION_PROMPT = `List the main topics discussed in this transcript. Format as a numbered list with brief descriptions.

TRANSCRIPT:
{content}

TOPICS:
1. `;

/**
 * Build a prompt with content substitution
 */
export function buildPrompt(template: string, variables: Record<string, string>): string {
    let prompt = template;
    for (const [key, value] of Object.entries(variables)) {
        prompt = prompt.replace(`{${key}}`, value);
    }
    return prompt;
}

/**
 * Estimate token count (rough approximation)
 * Optimized for multi-language content (English, Chinese, Cantonese)
 */
export function estimateTokens(text: string): number {
    // Rough estimate: 1 token ≈ 4 characters for English, 1-2 characters for Chinese
    const englishChars = (text.match(/[a-zA-Z\s]/g) || []).length;
    const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const otherChars = text.length - englishChars - chineseChars;

    return Math.ceil(englishChars / 4 + chineseChars / 1.5 + otherChars / 3);
}
