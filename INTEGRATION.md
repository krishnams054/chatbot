# FarmGrid AI — Integration Guide

This guide explains how to integrate **FarmGrid AI** (including full voice input/output and server fallback) into the main FarmGrid React application ([farmgrid-wine.vercel.app](https://farmgrid-wine.vercel.app/)) cleanly.

---

## 1. Frontend Integration Options

The chatbot UI is self-contained inside `frontend/src/` and exports two ready-to-use components from `frontend/src/index.js`:

- **`<FarmGridAIChat />`** — Full chat & voice experience (`enableVoice` defaults to `true`, `embedded` for embedding in a route/container).
- **`<FarmGridAIWidget />`** — Floating bottom-right launcher button expanding into a compact or wide chat overlay (`enableVoice` defaults to `true`).

### Step 1: Copy the Chatbot Module
Copy `frontend/src/` contents (excluding `main.jsx` and `App.jsx`) into your main FarmGrid React project (e.g. `src/farmgrid-ai/`), including `config/voiceLanguages.js`, `utils/`, `services/`, `hooks/`, `context/`, `components/`, `pages/`, `index.css`, and `index.js`.

### Step 2: Install Required Frontend Dependencies
```bash
npm install lucide-react react-markdown remark-gfm rehype-highlight highlight.js
```

### Step 3: Tailwind Configuration & Style Isolation
- All custom variables, markdown rules, dark-mode tokens, and animations in `index.css` are scoped under `.farmgrid-ai-root`.
- Ensure your host `tailwind.config.js` includes the chatbot files in `content` and uses `darkMode: 'class'`:

```js
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './src/farmgrid-ai/**/*.{js,jsx}',
  ],
};
```

### Step 4: Configure Frontend Environment Variable
```env
VITE_API_BASE_URL=https://your-farmgrid-ai-backend.onrender.com
```

### Step 5: Render in Your Routes or Layout

**Dedicated Page Route (`/assistant`):**

```jsx
import { FarmGridAIChat } from './farmgrid-ai';

export default function AssistantPage() {
  return (
    <FarmGridAIChat
      apiBaseUrl={import.meta.env.VITE_API_BASE_URL}
      enableVoice={true}
      embedded={true}
    />
  );
}
```

**Global Floating Widget:**

```jsx
import { FarmGridAIWidget } from './farmgrid-ai';

export default function App() {
  return (
    <>
      {/* Existing FarmGrid routes */}
      <FarmGridAIWidget
        apiBaseUrl={import.meta.env.VITE_API_BASE_URL}
        enableVoice={true}
      />
    </>
  );
}
```

Set `enableVoice={false}` on either component if you want to embed text-only mode in a constrained view.

---

## 2. Production Microphone, HTTPS & Permissions-Policy Requirements

For voice input (`SpeechRecognition` and `MediaRecorder` / `getUserMedia`) to work in production:

1. **HTTPS is mandatory**: Modern browsers block microphone access on plain `http://` origins (only `http://localhost` / `http://127.0.0.1` are exempt during local development). Vercel (`https://farmgrid-wine.vercel.app`) already serves over HTTPS.
2. **Permissions-Policy header**: If your hosting platform or reverse proxy sends a `Permissions-Policy` HTTP header, ensure microphone access is allowed for the app origin (do **not** set `microphone=()`):
   ```text
   Permissions-Policy: microphone=(self)
   ```
   If embedding FarmGrid AI inside an `<iframe>`, add `allow="microphone"` on the `<iframe>` element.
3. **Browser permission prompt**: Microphone access is requested only when the user clicks the mic button or opens Voice Mode (never on page load).

---

## 3. LocalStorage Namespacing

All browser storage keys are namespaced under `farmgridai:*` by default, including voice preferences:
- `farmgridai:conversations`, `farmgridai:activeConversationId`, `farmgridai:language`, `farmgridai:theme`
- `farmgridai:voice:language`, `farmgridai:voice:autoSend`, `farmgridai:voice:autoRead`, `farmgridai:voice:rate`, `farmgridai:voice:pitch`, `farmgridai:voice:engine`, `farmgridai:voice:voicesByLang`

Pass `storagePrefix="your_prefix"` to isolate per-user state if needed.

---

## 4. Backend Deployment & Mounting Options

### Option A: Deploy Chatbot Backend Separately (Recommended)
Set these environment variables on your backend host (Render, Railway, Cloud Run, etc.):
- `AI_PROVIDER=gemini`
- `GEMINI_API_KEY=...`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- `VOICE_FALLBACK_ENABLED=true`
- `GEMINI_STT_MODEL=gemini-3.5-flash-lite`
- `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`
- `CLIENT_ORIGIN=https://farmgrid-wine.vercel.app,http://localhost:5173`

### Option B: Mount into an Existing Express Server
Copy `backend/routes/`, `backend/services/`, `backend/middleware/`, and `backend/utils/`, then mount `/api/health`, `/api/chat`, and `/api/voice`:

```js
import { createAIProvider } from './ai-chatbot/services/ai/index.js';
import { createHealthRouter } from './ai-chatbot/routes/health.routes.js';
import { createChatRouter } from './ai-chatbot/routes/chat.routes.js';
import { createVoiceRouter } from './ai-chatbot/routes/voice.routes.js';
import { chatRateLimiter, voiceRateLimiter } from './ai-chatbot/middleware/rateLimit.js';

const aiProvider = createAIProvider(process.env);
app.use('/api/health', createHealthRouter({ provider: aiProvider }));
app.use('/api/chat', createChatRouter({ provider: aiProvider, rateLimiter: chatRateLimiter }));
app.use('/api/voice', createVoiceRouter({ provider: aiProvider, rateLimiter: voiceRateLimiter }));
```

---

## 5. Adding More Regional Languages

Edit one file — `frontend/src/config/voiceLanguages.js` — and flip `enabled: true` on any pre-configured language (`ta-IN`, `te-IN`, `ml-IN`, `mr-IN`, `bn-IN`, `gu-IN`, `pa-IN`) or add new entries. Script detection in `frontend/src/utils/detectLanguage.js` already supports all of them.
