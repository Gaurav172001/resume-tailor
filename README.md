# ResumeForge — AI LaTeX Resume Tailor

Paste a job description → Claude tailors your LaTeX resume → **download as PDF directly**.  
Your resume **auto-saves in your browser** — paste it once, use it forever.  
**100% free to deploy.** Uses Claude AI (you supply the API key).

---

## 🚀 Complete Setup Guide

### Prerequisites

- [Node.js 18+](https://nodejs.org/) installed
- [Git](https://git-scm.com/) installed
- An [Anthropic API key](https://console.anthropic.com/) (free to sign up, ~$5 free credits)
- A [GitHub account](https://github.com/) (free)
- A [Vercel account](https://vercel.com/) (free tier is enough)

---

## Step 1 — Run Locally First

### 1a. Install dependencies
```bash
cd resume-tailor
npm install
```

### 1b. Set up your API key
```bash
cp .env.example .env.local
```

Edit `.env.local` and replace `your_anthropic_api_key_here` with your real key:
```
ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxxx
```

Get your key at: https://console.anthropic.com/settings/keys

### 1c. Start the development server
```bash
npm run dev
```

Open http://localhost:3000 — the app is running!

---

## Step 2 — Push to GitHub

### 2a. Create a new GitHub repo
1. Go to https://github.com/new
2. Name it `resume-tailor` (or anything you like)
3. Set to **Private** (recommended — your resume code is personal)
4. **Don't** initialize with README
5. Click "Create repository"

### 2b. Push your code
```bash
git init
git add .
git commit -m "Initial commit: ResumeForge app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/resume-tailor.git
git push -u origin main
```

---

## Step 3 — Deploy to Vercel (Free)

### 3a. Connect your repo
1. Go to https://vercel.com/new
2. Click "Import Git Repository"
3. Select your `resume-tailor` repo
4. Vercel auto-detects it as a Next.js app — no config needed

### 3b. Add your environment variable
In the Vercel import screen, expand **"Environment Variables"** and add:

| Name | Value |
|------|-------|
| `ANTHROPIC_API_KEY` | `sk-ant-api03-xxxxxxxxxxxxx` |

### 3c. Deploy!
Click **"Deploy"** — Vercel builds and deploys in ~60 seconds.

Your app will be live at: `https://resume-tailor-yourname.vercel.app`

---

## Step 4 — Using the App

1. **Paste your LaTeX resume** in the left panel (or upload a `.tex` file)
   - It **auto-saves in your browser** — you only need to paste it once!
2. **Paste the job description** in the right panel
3. Click **"Tailor & Download PDF →"**
4. Watch the two-step progress: Claude tailors → LaTeX compiles
5. **Preview the PDF inline** and click **Download PDF**
6. If PDF compilation fails (complex templates), download the `.tex` and use [Overleaf](https://overleaf.com)

## How PDF Compilation Works

The app uses [latexonline.cc](https://latexonline.cc) — a free public LaTeX compiler API.

- Supports most standard resume templates and packages
- ~10–20 second compilation time
- If your template uses unusual packages, compilation may fail — you'll get the `.tex` file as fallback
- For guaranteed compilation: upload the `.tex` to Overleaf (free, no install)

---

## 💰 Cost Breakdown

| Item | Cost |
|------|------|
| Vercel hosting | **Free** (100GB bandwidth/month) |
| GitHub | **Free** |
| Anthropic API | ~$0.015 per resume generation (Claude Opus) |
| First 100 generations | **Free** with new Anthropic account credits |

---

## 🔒 Privacy Notes

- Your resume and JD are sent to Anthropic's API to generate the tailored output
- Nothing is stored on the server — no database, no logs
- Each session is stateless
- Your `.env.local` file is in `.gitignore` and will never be committed

---

## 🛠 Customizing the AI Prompt

The prompt lives in `pages/api/tailor.ts`. You can edit `systemPrompt` to:
- Change the tailoring style (e.g., more aggressive keyword matching)
- Add industry-specific instructions
- Change the output format

---

## 🧑‍💻 Local Development Commands

```bash
npm run dev      # Start dev server at localhost:3000
npm run build    # Build for production
npm run start    # Run production build locally
npm run lint     # Check for code issues
```

---

## Troubleshooting

**"ANTHROPIC_API_KEY is not configured"**  
→ Make sure `.env.local` exists and has your key. Restart `npm run dev` after editing it.

**Build fails on Vercel**  
→ Make sure the environment variable is set in Vercel's project settings, not just locally.

**LaTeX output has code fences (```latex...```)**  
→ This is handled automatically by the API route. If you see it, check the `tailor.ts` strip logic.

**Overleaf shows errors**  
→ Your original template might use packages — make sure to add the same packages list in Overleaf.

---

## What Claude Does (and Doesn't) Change

✅ **Will change:**
- Bullet point wording to mirror JD language
- Order of bullet points (most relevant first)
- Skills section to highlight relevant technologies
- Summary/objective section

❌ **Won't change:**
- Your name, email, LinkedIn, location
- Company names, job titles, dates
- LaTeX document class or formatting commands
- Add fake experience or skills you don't have
