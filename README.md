## What is WealthMind?

WealthMind is an AI portfolio tracker that watches your investments, pulls live prices, grades your portfolio health, and gives you personalized advice through a conversational AI coach — all in one place, with no backend required.

---

## Features

- 🔐 **Login & Signup** — per-user accounts with portfolios saved locally in the browser
- 📡 **Live Stock Prices** — real-time prices via Finnhub API, auto-fetched on demand
- 📊 **Portfolio Health Score** — animated ring score (0-100) grading diversification, performance, concentration, and stock count
- 📋 **AI Report Card** — letter grades from A+ to F- across diversification, performance, risk, and momentum
- 🤖 **AI Portfolio Coach** — conversational chat powered by Groq (Llama 3) that knows your full portfolio and gives specific advice
- 📰 **Live News Feed** — click any ticker to see the latest headlines for that stock
- 📂 **CSV Import** — import holdings from Robinhood, Fidelity, Schwab, or any brokerage CSV export
- ⚠️ **Smart Alerts** — auto-generated warnings for down positions, over-concentration, and single-sector risk
- 📈 **Charts** — doughnut chart for holdings distribution, bar chart for gain/loss by stock
- 🔄 **Compare Stocks** — head-to-head comparison with AI verdict

---

## Tech Stack

- **Frontend** — HTML, CSS, JavaScript (three-file architecture)
- **Charts** — Chart.js 4.4.1
- **Live Prices** — Finnhub API
- **AI Coach & Report Card** — Groq API (Llama 3)
- **Storage** — Browser localStorage (no backend needed)
- **Fonts** — DM Sans + DM Serif Display

---

## Setup

1. Clone the repo
```
git clone https://github.com/vihaanchinta/wealth-mind.git
```

2. Open `operate.js` and add your API keys:
```js
const GEMINI_KEY = 'your_groq_api_key';
const FINNHUB_KEY = 'your_finnhub_api_key';
```

3. Get your free keys:
   - Groq (AI): [console.groq.com](https://console.groq.com)
   - Finnhub (prices): [finnhub.io](https://finnhub.io)

4. Open `index.html` in your browser — no server needed.

---

## The Invisible Infrastructure Angle

The stock market is invisible infrastructure — it silently powers retirement accounts, college funds, and everyday wealth for millions of people who never see how it works. WealthMind makes the invisible visible by surfacing real-time data, AI-driven insights, and portfolio health grades that most people never get access to.

---

## Built By

**The Vihaans** — HackTJ 13.0, March 2026
