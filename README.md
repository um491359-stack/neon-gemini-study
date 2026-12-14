# NEON Gemini Study

A premium AI-powered study platform built with Next.js, React, and local Ollama integration. Features a beautiful dark interface inspired by Google Gemini, with comprehensive study tools including AI tutoring, homework solving, document analysis, smart notes, quiz generation, flashcards, exam preparation, and voice tutoring.

## Features

### 🎓 AI Study Assistant
- Conversational AI tutor with step-by-step explanations
- Multiple study modes: Tutor, Homework Solver, Document Analysis, Smart Notes, Quiz Generator, Flashcards, Exam Prep, Voice Tutor
- Streaming responses with markdown formatting
- Code blocks and mathematical notation support
- Copy response functionality

### 📚 Homework Solver
- Accept typed questions or uploaded images/documents
- Step-by-step solutions with formulas and reasoning
- Support for mathematics, science, languages, programming, and more

### 📄 PDF & Document Analysis
- Upload PDFs, Word documents, text files, and markdown
- Extract and read document text
- Summarize documents
- Ask questions about uploaded material
- Generate revision notes

### 📝 Smart Notes
- Create, edit, and delete notes
- Organize notes by subject with tags
- Generate notes from AI conversations
- Search saved notes
- Markdown support

### ❓ Quiz Generator
- Generate quizzes from topics or uploaded material
- Multiple-choice, true/false, and short-answer questions
- Show answers and explanations
- Track quiz results and progress

### 🃏 Flashcards
- Generate flashcards from notes or topics
- Front/back card views with flip animations
- Previous/next controls
- Mark cards as learned or needing review
- Spaced repetition support

### 📅 Exam Preparation
- Create study schedules and revision plans
- Subject organization
- Progress tracking
- Daily study goals
- AI-generated revision recommendations
- Study session timer

### 🎤 Voice Tutor
- Speech-to-text input (browser support)
- Text-to-speech responses
- Start/stop controls
- Microphone permission handling
- Configurable voice, rate, pitch, and volume

### 💾 Data Management
- Persistent SQLite storage for all data
- Export/import full backups (JSON)
- Clear all data option
- No cloud dependency - everything runs locally

## Technology Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui, Lucide icons
- **Database**: SQLite with Drizzle ORM
- **AI**: Ollama local API (primary provider)
- **PWA**: next-pwa with Workbox
- **Markdown**: react-markdown with syntax highlighting

## Prerequisites

- **Node.js** 18.17 or later
- **Ollama** installed and running locally
- **npm** or **yarn** or **pnpm**

### Installing Ollama

**Windows:**
```bash
# Download from https://ollama.ai/download
# Or use winget:
winget install Ollama.Ollama
```

**macOS:**
```bash
brew install ollama
```

**Linux:**
```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

After installation, start Ollama:
```bash
ollama serve
```

Pull a model (e.g., Llama 3):
```bash
ollama pull llama3
```

## Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd neon-gemini-study
```

2. **Install dependencies:**
```bash
npm install
```

3. **Initialize the database:**
```bash
npm run db:init
```

4. **Configure environment (optional):**
```bash
cp .env.example .env.local
```
Edit `.env.local` to customize:
- `OLLAMA_BASE_URL` - Ollama server URL (default: http://localhost:11434)
- `DATABASE_URL` - SQLite database path (default: file:./data/neon.db)

5. **Start development server:**
```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Production Build

```bash
npm run build
npm run start
```

## Using from Android/Other Devices

To access NEON from your Android phone or other devices on the same network:

### 1. Configure Ollama for Network Access

**Windows (PowerShell as Administrator):**
```powershell
# Allow Ollama through firewall
netsh advfirewall firewall add rule name="Ollama" dir=in action=allow protocol=TCP localport=11434

# Set Ollama to listen on all interfaces
$env:OLLAMA_HOST="0.0.0.0"
# Restart Ollama after setting this
```

**macOS/Linux:**
```bash
export OLLAMA_HOST=0.0.0.0
ollama serve
```

### 2. Find Your Computer's IP Address

**Windows:**
```cmd
ipconfig
```
Look for "IPv4 Address" (e.g., 192.168.1.100)

**macOS/Linux:**
```bash
ifconfig | grep "inet "
# or
ip addr show
```

### 3. Configure NEON on Android

1. Open NEON in Chrome on Android: `http://YOUR_PC_IP:3000`
2. Go to Settings → AI & Models
3. Change Ollama Server URL to: `http://YOUR_PC_IP:11434`
4. Select a model and test connection

### 4. Install as PWA on Android

1. Open NEON in Chrome on Android
2. Tap the menu (⋮) → "Install app" or "Add to Home screen"
3. NEON will be installed as a standalone app

## Project Structure

```
neon-gemini-study/
├── public/                 # Static assets
│   ├── manifest.json      # PWA manifest
│   └── icon.svg           # App icon
├── src/
│   ├── app/               # Next.js App Router pages
│   │   ├── api/           # API routes
│   │   │   ├── conversations/
│   │   │   ├── notes/
│   │   │   ├── flashcards/
│   │   │   ├── quizzes/
│   │   │   ├── study-plans/
│   │   │   ├── study-sessions/
│   │   │   ├── documents/
│   │   │   ├── models/
│   │   │   ├── settings/
│   │   │   └── data/
│   │   ├── chat/          # AI Chat page
│   │   ├── homework/      # Homework Solver
│   │   ├── pdf/           # Document Analysis
│   │   ├── notes/         # Smart Notes
│   │   ├── quiz/          # Quiz Generator
│   │   ├── flashcards/    # Flashcards
│   │   ├── exam/          # Exam Preparation
│   │   ├── voice/         # Voice Tutor
│   │   ├── settings/      # Settings
│   │   ├── layout.tsx     # Root layout
│   │   ├── page.tsx       # Dashboard
│   │   ├── globals.css    # Global styles
│   │   └── providers.tsx  # React providers
│   ├── components/
│   │   ├── ui/            # shadcn/ui components
│   │   └── layout/        # Layout components (Sidebar, Header, MainLayout)
│   ├── lib/
│   │   ├── ai/            # AI service (Ollama integration)
│   │   ├── db/            # Database (Drizzle + SQLite)
│   │   └── utils.ts       # Utility functions
│   └── hooks/
│       └── use-toast.ts   # Toast notifications
├── scripts/
│   └── init-db.ts         # Database initialization
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── postcss.config.js
├── .env.example
└── README.md
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` |
| `DATABASE_URL` | SQLite database path | `file:./data/neon.db` |
| `NEXT_PUBLIC_APP_NAME` | App name | `NEON Gemini Study` |
| `NEXT_PUBLIC_PWA_ENABLED` | Enable PWA | `true` |

### Ollama Models

NEON automatically discovers installed Ollama models. To add models:

```bash
# Pull popular models
ollama pull llama3
ollama pull mistral
ollama pull codellama
ollama pull phi3
ollama pull gemma2
```

Then select your preferred model in Settings → AI & Models.

## Troubleshooting

### Ollama Connection Failed

1. **Check Ollama is running:**
   ```bash
   curl http://localhost:11434/api/tags
   ```

2. **Verify URL in Settings** matches your Ollama server

3. **For network access**, ensure `OLLAMA_HOST=0.0.0.0` and firewall allows port 11434

### Database Issues

```bash
# Reinitialize database
rm -rf data/
npm run db:init
```

### Build Errors

```bash
# Clear Next.js cache
rm -rf .next/
npm run build
```

### PWA Not Installing

- Ensure HTTPS (or localhost) - PWA requires secure context
- Check manifest.json is accessible at `/manifest.json`
- Verify service worker registers (check DevTools → Application)

## Security & Privacy

- **No data leaves your machine** - All AI runs locally via Ollama
- **No accounts or tracking** - Completely private
- **Local SQLite database** - Your data stays on your device
- **Network access only for Ollama** - Configurable, no external APIs
- **Works offline** - After models are downloaded

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- [Ollama](https://ollama.ai/) for local AI inference
- [Next.js](https://nextjs.org/) for the React framework
- [shadcn/ui](https://ui.shadcn.com/) for beautiful components
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Drizzle ORM](https://orm.drizzle.team/) for database
- [Lucide](https://lucide.dev/) for icons

---

**NEON Gemini Study** - Your premium local AI study companion 🌟