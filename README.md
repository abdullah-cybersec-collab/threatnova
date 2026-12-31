<div align="center">

<h1>🛡️ THREAT<span style="color:#ef4444;">NOVA</span></h1>

<h3><strong>Real-Time Cybersecurity Threat Intelligence Console</strong></h3>

<p>
  Fusing <strong>19 live security research streams</strong> with the official <strong>CISA Known Exploited Vulnerabilities (KEV)</strong> catalog —<br/>
  supercharged with AI briefings, indicator triage, zero-plaintext encrypted cloud accounts, Urdu/English RTL, 6 themes, voice reading & an animated cursor.
</p>

<p>
  <a href="https://threatnova.ai.studio/"><img src="https://img.shields.io/badge/LIVE_DEMO-threatnova.ai.studio-ef4444?style=for-the-badge&logo=shield&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/FEEDS-19_LIVE_STREAMS-0f0c0e?style=for-the-badge&logo=rss&logoColor=ef4444" alt="19 Live Streams" />
  <img src="https://img.shields.io/badge/AUTO--SYNC-EVERY_10_MIN-0f0c0e?style=for-the-badge&logo=clockify&logoColor=ef4444" alt="Auto Sync 10m" />
  <img src="https://img.shields.io/badge/VAULT-AES--256--GCM-10b981?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="AES-256-GCM" />
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-171215?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5+-171215?style=flat-square&logo=typescript&logoColor=3178c6" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-171215?style=flat-square&logo=vite&logoColor=a855f7" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-171215?style=flat-square&logo=tailwindcss&logoColor=38bdf8" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Firebase-Auth_%26_Firestore-171215?style=flat-square&logo=firebase&logoColor=f59e0b" alt="Firebase" />
  <img src="https://img.shields.io/badge/Express-API_Server-171215?style=flat-square&logo=express&logoColor=ffffff" alt="Express" />
</p>

<p>
  <a href="#-why-threatnova"><strong>Overview</strong></a> ·
  <a href="#-core-capabilities"><strong>Features</strong></a> ·
  <a href="#-architecture"><strong>Architecture</strong></a> ·
  <a href="#-security-by-design"><strong>Security</strong></a> ·
  <a href="#-quick-start"><strong>Setup</strong></a> ·
  <a href="#-creator"><strong>Creator</strong></a>
</p>

</div>

---

## ⚡ Why ThreatNova?

Security teams, students, and defenders shouldn't have to bounce between 20 browser tabs just to understand what is actively being exploited today. **ThreatNova** aggregates breaking cybersecurity intelligence into one fast, visually striking defense console — with built-in AI triage, **English & Urdu (`RTL`)** accessibility, and **end-to-end encrypted cross-device sync**.

---

## 🔥 Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📡 Live Threat Intelligence</h3>
      <ul>
        <li><strong>19 Aggregated Research Streams</strong> — fetched, deduplicated, categorized, and scored in real time.</li>
        <li><strong>10-Minute Auto-Refresh</strong> — background sync + aligned server cache + one-click live force-refresh.</li>
        <li><strong>Official CISA KEV Matrix</strong> — searchable, sortable table with ransomware filter, CVE modal & CSV export.</li>
        <li><strong>Interactive Analytics</strong> — severity breakdown, aged windows, monthly trend & top vendor charts via Recharts.</li>
        <li><strong>Priority Board & Topic Cloud</strong> — ranks highest-risk stories cross-matched against active CISA KEV entries.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🤖 AI Analyst Suite (Server-Side)</h3>
      <ul>
        <li><strong>ThreatNova AI Assistant</strong> — slide-over analyst chat grounded in live headlines & recent CISA KEV entries.</li>
        <li><strong>Executive Daily Brief</strong> — generates a structured briefing with posture notes, priorities & defense actions.</li>
        <li><strong>Suspicious Indicator Triage</strong> — paste any URL, phishing email/SMS, IP, domain, hash, or CVE for instant risk scoring.</li>
        <li><strong>Bilingual Fluency</strong> — ask questions and receive structured briefings in <strong>English or Urdu (اردو)</strong>.</li>
        <li><strong>Deterministic IOC Extraction</strong> — pulls URLs, IPs, emails, CVEs, domains & hashes locally before scoring.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 Accounts & Zero-Plaintext Vault</h3>
      <ul>
        <li><strong>Cross-Device Sync</strong> — sign in on any device or browser via <strong>Email/Password</strong> or <strong>Google OAuth</strong>.</li>
        <li><strong>HKDF-SHA256 + AES-256-GCM Vault</strong> — watchlists & analyst notes are encrypted <em>in the browser</em> before saving to Firestore.</li>
        <li><strong>PII-Free Unique <code>@username</code> Index</strong> — atomic handle reservation with zero public emails & no directory listing.</li>
        <li><strong>Hardened Auth UX</strong> — live password strength meter, handle availability checker, email verification & password reset.</li>
        <li><strong>Rate-Limit Cooldown</strong> — exponential lockout timer after repeated failed login attempts.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Experience & Accessibility</h3>
      <ul>
        <li><strong>6 Themes × Light / Dark Mode</strong> — Crimson (default red/dark), Matrix, Cobalt, Solar, Violet & Steel.</li>
        <li><strong>Full English / Urdu (<code>RTL</code>)</strong> — instant script, font & layout direction switching.</li>
        <li><strong>Read Page Voice Reader</strong> — Web Speech API narrator with Play/Pause/Resume, Stop & speed control (<code>0.85x–1.5x</code>).</li>
        <li><strong>Animated Custom Cursor</strong> — canvas comet trail, spark particles, rotating reticle & click shockwaves.</li>
        <li><strong>Power-User Navigation</strong> — full keyboard shortcuts, collapsible Source Manager, Watchlist & CSV export.</li>
      </ul>
    </td>
  </tr>
</table>

<details>
<summary><strong>📰 View all 19 Integrated Cybersecurity Feeds</strong></summary>
<br/>

| # | Source | # | Source |
| :-: | :--- | :-: | :--- |
| 1 | The Hacker News | 11 | Unit 42 (Palo Alto Networks) |
| 2 | BleepingComputer | 12 | Cisco Talos |
| 3 | SecurityWeek | 13 | Graham Cluley |
| 4 | CISA Advisories & KEV | 14 | Help Net Security |
| 5 | Dark Reading | 15 | WeLiveSecurity (ESET) |
| 6 | The Record | 16 | SANS Internet Storm Center |
| 7 | Krebs on Security | 17 | Hackread |
| 8 | Schneier on Security | 18 | Infosecurity Magazine |
| 9 | Sophos News | 19 | Wired Security |
| 10 | Malwarebytes Labs | | |

</details>

<details>
<summary><strong>⌨️ Keyboard Shortcuts</strong></summary>
<br/>

| Key | Action |
| :---: | :--- |
| `/` | Focus live search bar |
| `A` | Toggle ThreatNova AI Assistant |
| `R` | Read / stop live page briefing |
| `T` | Cycle through the 6 color themes |
| `L` | Switch English ↔ Urdu (`RTL`) |
| `?` | Open shortcuts overlay |
| `Esc` | Close active modal or drawer |

</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser Client<br/>React 19 + Tailwind v4] -->|Live Polling / 10m| API[Express API Server<br/>server.ts]
    API -->|RSS / Atom| FEEDS[19 Cybersecurity Feeds]
    API -->|JSON Catalog| CISA[Official CISA KEV Feed]
    API -->|Server-Side Key| GEMINI[Gemini Interactions API]

    U -->|Email / Google OAuth| AUTH[Firebase Auth]
    U -->|HKDF + AES-256-GCM<br/>Encrypted Vault| DB[(Cloud Firestore<br/>Hardened Rules)]
```

---

## 🛡️ Security by Design

- **Zero API Key Exposure** — All AI requests are proxied server-side through Express; secrets never ship to the client bundle.
- **Zero-Plaintext Analyst Vault** — Saved watchlists and private notes are encrypted locally with **HKDF-SHA256 + AES-256-GCM** using a per-user random salt and fresh 96-bit IV on every write (with one-click salt rotation).
- **Hardened Firestore Rules** — Default-deny ruleset enforcing strict schema validation, owner-only `/users/{uid}` access, immutable `uid`/`role`/`createdAt`, server timestamps (`request.time`), and lint-verified with `@firebase/eslint-plugin-security-rules`.
- **Anti-Enumeration Handle Index** — `/handles/{handle}` stores only `{ uid, handle, createdAt }` with `list` disabled so attacker scraping cannot leak emails or enumerate accounts.

---

## 🚀 Quick Start

### 1️⃣ Clone & install dependencies
```bash
git clone https://github.com/abdullah-cybersec-collab/ThreatNova.git
cd ThreatNova
npm install
```

### 2️⃣ Configure environment variables
```bash
cp .env.example .env
```
```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

### 3️⃣ Connect Firebase
1. Point `firebase-applet-config.json` to your Firebase project and Firestore database ID.
2. In **Firebase Console → Build → Authentication → Sign-in method**, enable **Google** and **Email/Password**.
3. Under **Authentication → Settings → Authorized domains**, add your app hostnames (e.g., `localhost`, `threatnova.ai.studio`).
4. Deploy and review `firestore.rules` before sharing publicly.

### 4️⃣ Run locally
```bash
npm run dev
```
Visit **`http://localhost:3000`** 🚀

### 5️⃣ Build & verify for production
```bash
npm run lint
npm run build
npm start
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/news` | Aggregates 19 allowlisted RSS/Atom streams (`?refresh=1` bypasses 10m cache) |
| `GET` | `/api/cisa` | Live CISA KEV catalog, stats & charts (`?refresh=1` bypasses 10m cache) |
| `POST` | `/api/assistant` | Live-context AI analyst chat (English / Urdu) |
| `POST` | `/api/brief` | Structured JSON Executive Daily Threat Brief |
| `POST` | `/api/analyze` | Deterministic IOC extraction + AI risk verdict |

---

## 🎨 Theme Showcase

| Theme | Aesthetic | Default Mode |
| :--- | :--- | :---: |
| **Crimson** | Red & obsidian command deck *(default)* | Dark |
| **Matrix** | Emerald terminal precision | Dark |
| **Cobalt** | Deep navy SOC operations | Dark |
| **Solar** | High-contrast amber radar | Dark |
| **Violet** | Stealth pulse purple | Dark |
| **Steel** | Minimalist monochrome arctic | Dark / Light |

*Every theme supports both **Dark** and **Light** modes seamlessly.*

---

## 👨‍💻 Creator

<div align="center">

### **Abdullah Ansar**
*Cybersecurity Student & Aspiring SOC Analyst · Air University, Pakistan*

<p>
  <a href="https://abdullahansar-portfolio.ai.studio/"><img src="https://img.shields.io/badge/Portfolio-ef4444?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Portfolio" /></a>
  <a href="https://github.com/abdullah-cybersec-collab"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="https://www.linkedin.com/in/abdullah-ansar-91485037a/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="mailto:abdullahansar483@gmail.com"><img src="https://img.shields.io/badge/Personal_Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Personal Email" /></a>
  <a href="mailto:2603669@students.au.edu.pk"><img src="https://img.shields.io/badge/University_Email-0f172a?style=for-the-badge&logo=microsoftoutlook&logoColor=white" alt="University Email" /></a>
</p>

📞 **Phone:** `03475939769`

<br/>

> *"Every threat leaves a signal. We map it."*

<br/>

**If you find ThreatNova useful, consider giving this repository a ⭐!**

</div>
