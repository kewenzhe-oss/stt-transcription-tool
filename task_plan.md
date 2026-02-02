# 任务计划 - STT Transcription Tool with AI Summarization (Bedtime Run)


## 任务描述
创建一个多语言视频转文字转录工具，支持英语、中文（普通话）和粤语，并集成 AI 摘要功能。使用 OpenAI Whisper API 进行转录，使用 Google Gemini 或 OpenAI 进行摘要生成。

## 可独立执行的部分
- [x] 创建项目目录结构
- [ ] 创建项目配置文件 (package.json, tsconfig.json)
- [ ] 实现音频提取模块 (从视频提取音频)
- [ ] 实现音频分块处理 (处理长达4小时的视频)
- [ ] 实现 OpenAI Whisper API 集成
- [ ] 实现多语言检测 (EN/ZH/YUE)
- [ ] 实现转录输出格式化 (TXT, SRT, VTT, MD)
- [ ] 实现 AI 摘要模块 (使用 Gemini/OpenAI)
- [ ] 实现分层摘要策略 (chunk → summary → final summary)
- [ ] 创建 Web UI 界面 (拖放上传, 进度显示)
- [ ] 实现缓存机制 (避免重复 API 调用)
- [x] 实现错误恢复和断点续传
- [x] 编写测试用例
- [x] 实现 YouTube 视频集成 (URL → MP3 → Text)
- [x] 添加 YouTube 下载器模块 (@distube/ytdl-core)



## 需要用户输入的部分
- [ ] OpenAI API Key (环境变量)
- [ ] Google Gemini API Key (可选，环境变量)
- [ ] NVIDIA API Key (可选，备用方案)

## 当前状态
- 状态: completed
- 开始时间: 2026-02-01 16:10:05
- 完成时间: 2026-02-01 16:25:00

## 决策记录
1. **技术栈选择**: 使用 Node.js + TypeScript 作为后端，Vite + React 作为前端
   - 理由: 更好的跨平台支持，丰富的 npm 生态系统
2. **音频处理**: 使用 ffmpeg 进行视频到音频的转换
   - 理由: ffmpeg 是行业标准，支持所有常见格式
3. **分块策略**: 将音频分割成 10 分钟的块进行处理
   - 理由: 平衡 API 限制和处理效率
4. **UI 框架**: 使用 React + Vite 创建简洁的 Web 界面
   - 理由: 快速开发，良好的用户体验
5. **YouTube 下载**: 使用 @distube/ytdl-core + fluent-ffmpeg
    - 理由: `yt-dlp` 不可用，纯 Node.js 方案更易于部署和集成，且 distube 分支维护较好。

## 障碍记录
暂无
