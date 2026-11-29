# NaapVoice — Hands-Free Voice Measurement Book for Indian Tailors

NaapVoice is a zero-API-key, browser-first voice measurement register built for Indian tailors (*Darzi / Masterji*). Speak measurements naturally in Hinglish with Indian fractions (*saade*, *sawa*, *paune*, *dedh*, *dhai*), catch out-of-range typos aloud, get prompted for skipped measurements, and send a formatted WhatsApp measurement slip in one tap.

## Quick Start (Single Command)

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Chrome, Edge, or any modern browser.

### Local Node.js Alternative

```bash
npm install
npm start
```

## Core Features

- **Garment Templates**: Switch between **Blouse**, **Kurta**, and **Salwar Suit** with realistic min/max inch ranges per field.
- **Hinglish & Indian Fraction Parser (`public/parser.js`)**:
  - Terms: `chhati`/`seena` -> Chest, `kamar` -> Waist, `baju`/`aasteen` -> Sleeve, `lambai` -> Length, `gala` -> Neck, `kandha`/`teera` -> Shoulder, `mudda` -> Armhole, `mohri`/`poncha` -> Mohri, `chak` -> Slit.
  - Fractions: `saade` (+0.5), `sawa` (+0.25), `paune` (-0.25), `dedh` (1.5), `dhai` (2.5).
- **Voice + No-Mic Demo Mode**:
  - Uses browser Web Speech API (`en-IN`), `speechSynthesis` voice replies, and Web Audio API confirmation chimes.
  - Clickable sample voice command chips at the top allow testing the full flow without a microphone.
- **Smart Error & Missing Field Handling**:
  - Out-of-range numbers (e.g., `"Chest 360"`) highlight in amber and ask *"Did you say Chest 36?"* with Yes/No voice or button confirmation.
  - After a 2.5-second pause, prompts aloud for up to 3 skipped required measurements.
  - Supports `"Hold on"` / `"Resume"` voice commands.
- **WhatsApp Receipt & Local Register**:
  - Live formatted measurement slip with `wa.me` deep link and `localStorage` saved order history.

## Environment Variables

No `.env` file or secret API keys are required. See `.env.example` for optional placeholders.
