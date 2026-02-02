# STT Transcription Tool 🎬

A powerful, local-first video and audio transcription tool powered by **OpenAI Whisper** and **Google Gemini**. It automatically converts long video/audio files into text, generates multi-format transcripts (TXT, SRT, VTT, Markdown), and provides professional AI-generated summaries.

![STT Tool UI](https://via.placeholder.com/800x450?text=STT+Transcription+Tool+Preview)

## ✨ Features

- **Multi-Format Support**: Process MP4, MOV, AVI, MP3, WAV, M4A, and more.
- **AI-Powered Transcription**: High-accuracy transcription using OpenAI Whisper.
- **Smart Summarization**:
  - Executive Summaries
  - Key Insights & Takeaways
  - Thematic Analysis
  - Action Items
  - Powered by **Google Gemini 2.0 Flash** (or OpenAI fallback).
- **Long-Form Support**: Automatically handles files up to 4+ hours via smart audio chunking.
- **Multi-Language**: Detects and processes English, Chinese (Mandarin/Cantonese), and more.
- **Premium UI**: Modern, glassmorphism-inspired interface with dark mode.
- **Privacy Focused**: Processing runs locally (except for API calls), with no data stored on external servers permanently.

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18 or higher
- **FFmpeg**: Must be installed on your system.
  - Mac: `brew install ffmpeg`
  - Linux: `sudo apt install ffmpeg`
  - Windows: Download and add to PATH.

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/kewenzhe-oss/stt-transcription-tool.git
   cd stt-transcription-tool
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment**
   Duplicate `.env.example` to `.env` and add your API keys:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```env
   # Required for Transcription
   OPENAI_API_KEY=sk-your-openai-key
   
   # Required for Summarization (Recommended: High speed & low cost)
   GEMINI_API_KEY=your-gemini-key
   ```

### Usage

1. **Start the Development Server**
   ```bash
   npm run dev
   ```

2. **Open the App**
   Visit `http://localhost:5173` in your browser.

3. **Transcribe**
   - Drag & drop a video or audio file.
   - Watch the real-time progress.
   - View/Copy the transcript and AI summary directly in the UI.
   - Download results in your preferred format.

## 🛠️ Architecture

- **Frontend**: React, Vite, TypeScript
- **Backend**: Node.js, Express, WebSocket
- **Processing**:
  - **FFmpeg**: Audio extraction and processing.
  - **Chunking Engine**: Splits long audio for API limits.
  - **Merge Logic**: Recombines independent chunks into a seamless transcript.
- **AI Layer**:
  - **Whisper**: For converting speech to text.
  - **Gemini 2.0 Flash**: For high-speed, context-aware summarization.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
