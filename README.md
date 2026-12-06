# FarmGrid AI

**FarmGrid AI** is a standalone, streaming, voice-enabled conversational AI assistant built for the **FarmGrid** agricultural ecosystem ([farmgrid-wine.vercel.app](https://farmgrid-wine.vercel.app/)). It combines general-purpose AI reasoning (powered by the official `@google/genai` SDK) with specialized knowledge in agriculture, soil care, irrigation, machinery sharing, and smart scheduling.

---

## Features

- **Real-time Token Streaming**: SSE streaming over `POST /api/chat` (`fetch` + `ReadableStream`) with a **Stop generating** button that preserves partial responses.
- **Voice Input (Speech-to-Text)**:
  - Microphone button in both Welcome and chat input boxes (`Ctrl/Cmd + Shift + M` shortcut).
  - Live interim transcription via browser Web Speech API (`SpeechRecognition`) with automatic MediaRecorder + Gemini server fallback (`POST /api/voice/transcribe`) on unsupported browsers (e.g. Firefox) or when selected in Settings.
  - Quick language switcher chip (`EN`, `हिं`, `ಕ`) next to the mic, `Escape` to cancel, and optional **Auto-send after speaking**.
- **Voice Output (Text-to-Speech)**:
  - **Read aloud** button under every AI response with Play, Pause, Resume, and Stop controls (single utterance at a time; stops automatically on send, record, or chat switch).
  - Unicode script auto-detection (`detectLanguageByScript`) and Markdown-to-speech cleaning (strips code blocks, tables, URLs, emojis; chunks sentences to avoid browser 15s cutoff).
  - Automatic Gemini TTS WAV fallback (`POST /api/voice/speak`) when device voices (e.g. Kannada) are missing or **High-quality voice (server)** is selected, with in-memory client caching.
- **Hands-Free Voice Mode**: Full-screen overlay with animated FarmGrid orb (`Listening`, `Thinking`, `Speaking`), automatic spoken replies, and tap-to-interrupt barge-in.
- **Conversation Management**: Create, search, inline-rename, delete (with confirmation + `DELETE /api/chat/:id`), and persist multiple chats in `localStorage` (`farmgridai:*`), grouped by **Today / Yesterday / Previous 7 days / Older**.
- **Rich Chat Interactions**: Auto-titles, Regenerate, Edit-and-resend, GFM Markdown tables, syntax-highlighted code blocks with copy buttons, thumbs up/down feedback, smart auto-scroll, PNG/JPEG/WebP/PDF attachments, Light/Dark/System themes, and English/Hindi/Kannada UI localization.

---

## Voice Browser Support

| Browser | Native Voice Input (`SpeechRecognition`) | Server Voice Input Fallback (`MediaRecorder` -> Gemini STT) | Native Read-Aloud (`SpeechSynthesis`) | Server Read-Aloud Fallback (Gemini TTS WAV) |
| --- | --- | --- | --- | --- |
| **Google Chrome** (Desktop & Android) | Supported | Supported (`webm/opus`) | Supported | Supported |
| **Microsoft Edge** (Desktop) | Supported | Supported (`webm/opus`) | Supported (Natural voices) | Supported |
| **Mozilla Firefox** (Desktop) | Not supported | Automatic fallback | Supported (OS voices) | Supported |
| **Apple Safari** (macOS & iOS) | Supported (iOS 14.5+) | Supported (`mp4`) | Supported (OS voices) | Supported |

---

## Installing Hindi & Kannada Voices on Your Device

Device-native `SpeechSynthesis` uses voices installed on your operating system. If Kannada or Hindi voices are missing, FarmGrid AI displays an inline notice and automatically uses the Gemini server TTS fallback when `VOICE_FALLBACK_ENABLED=true`. To install native offline/system voices:

- **Windows 10 / 11**: Open **Settings → Time & language → Speech → Manage voices → Add voices**, then install **Hindi (India)** and **Kannada (India)**. Restart your browser afterward.
- **Android**: Open **Settings → Accessibility → Text-to-speech output** (or **System → Languages & input → Text-to-speech**) → **Preferred engine (Speech Services by Google) → Settings → Install voice data**, and download **Hindi (India)** and **Kannada (India)**.
- **macOS**: Open **System Settings → Accessibility → Spoken Content → System Voice → Manage Voices...**, search for **Hindi** / **Kannada** (e.g., *Lekha*), and click **Download**.
- **iOS / iPadOS**: Open **Settings → Accessibility → Spoken Content → Voices**, select **Hindi** or **Kannada**, and download a voice.

---

## Prerequisites & Installation

- **Node.js 18+** (LTS recommended; tested on v20.12.2)
- **npm 9+**
- A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

From the project root:

```bash
npm run install:all
```

---

## Environment Setup

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
VOICE_FALLBACK_ENABLED=true
GEMINI_STT_MODEL=gemini-3.5-flash-lite
GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173,https://farmgrid-wine.vercel.app
MAX_HISTORY_MESSAGES=24
MAX_MESSAGE_LENGTH=4000
```

- **Changing models**: Update `GEMINI_MODEL`, `GEMINI_STT_MODEL`, or `GEMINI_TTS_MODEL` in `backend/.env` and restart the backend.
- **Disabling server voice fallback**: Set `VOICE_FALLBACK_ENABLED=false`.
- **If `GEMINI_API_KEY` is missing**: Both servers start cleanly; `/api/health` reports `aiConfigured: false`, and the UI shows a clear **"API not configured"** banner.

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

---

## Running & Testing

```bash
# Start both backend (5000) and frontend (5173)
npm run dev

# Run backend + frontend voice utility tests
npm test

# Build frontend production bundle
npm run build
```

Open **http://localhost:5173** in your browser.

---

## Moving the Project to a Teammate's Laptop

1. **Via Git**: Push to a repository (`.gitignore` excludes `node_modules/`, `.env` files, `dist/`, and logs).
2. **Via ZIP**: Exclude `node_modules/`, `backend/node_modules/`, `frontend/node_modules/`, `frontend/dist/`, and `backend/.env` before zipping.
3. On the receiving laptop:
   ```bash
   npm run install:all
   ```
   Copy `backend/.env.example` → `backend/.env` (add `GEMINI_API_KEY`) and `frontend/.env.example` → `frontend/.env`, then run `npm run dev`.

---

## Troubleshooting

- **Microphone permission denied**: Click the lock/site-info icon in the browser address bar and set **Microphone** to **Allow**, then reload. Note that browsers require **HTTPS** (except `localhost`) for microphone access.
- **"No Kannada voice installed on this device"**: Install the OS voice (see steps above) or leave `VOICE_FALLBACK_ENABLED=true` with a valid `GEMINI_API_KEY` so server TTS plays automatically.
- **Header or Settings shows "Not configured"**: Verify `GEMINI_API_KEY` is set in `backend/.env` and restart `npm run dev`.
- **Header or Settings shows "Unreachable"**: Ensure the backend is running on port `5000` and `VITE_API_BASE_URL` in `frontend/.env` matches it.
- **Windows Application Control error on Rollup `.node` files**: `frontend/package.json` configures `@rollup/wasm-node` via `overrides` and pure-JS Tailwind v3. If reinstalling on Windows, remove `frontend/package-lock.json` before `npm install`.
