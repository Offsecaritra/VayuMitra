# 🌬️ VayuMitra — Real-Time Urban Clean-Air & Action Advisor

**VayuMitra** is an AI-powered environmental and clean-air action planner that translates raw air quality and weather telemetry into a personalized, jargon-free daily routine. Instead of just showing an AQI number, it analyzes local wind speed, pollutant levels, and your daily lifestyle to tell you exactly when to ventilate your home, how to commute safely, and how to cut indoor dust.

---

## ✨ Key Features

- **Hyper-Local Location Search & GPS Detection:** Combines **OpenStreetMap (Photon)** and **Open-Meteo Geocoding** APIs so you can search both major metro cities and local neighborhoods (e.g., *Barasat, Ashoknagar, Salt Lake*), or detect your live location with one click.
- **Live Air & Weather Telemetry:** Fetches real-time **US AQI, PM2.5, PM10, NO₂**, temperature, humidity, and wind speed via Open-Meteo.
- **Lifestyle-Tailored AI Action Plans:** Customizes recommendations based on your daily commute mode & distance, cooking stove type, air purifier availability, and vulnerable household members (kids, elderly, respiratory sensitivity).
- **Interactive Daily Checklist & Ventilation Guide:**
  - Clear window ventilation status (`OPEN_NOW`, `LIMITED_WINDOW`, or `KEEP_CLOSED`) backed by live wind dispersion logic.
  - Trackable daily action checklist with difficulty tags (`Easy` / `Moderate`) and measurable health/CO₂ impact.
  - Practical low-cost indoor air hacks and weekly eco-swaps.
- **Resilient Dual-AI Architecture (99.9% Uptime):**
  - **Primary Engine:** Google Gemini (`@google/genai` — `gemini-2.5-flash` / `gemini-2.0-flash`) with strict JSON schema enforcement.
  - **Automatic Backup Engine:** Groq Cloud (`llama-3.3-70b-versatile`) takes over seamlessly during traffic spikes or rate limits.
  - **Smart Caching & Telemetry Safety Net:** 15-minute in-memory response caching plus a deterministic rule-based telemetry fallback engine.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router) & React
- **Language:** TypeScript
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Validation:** Zod (`AdvisorResponseSchema` & strict payload normalization)
- **AI Engines:** Google Gen AI SDK (`@google/genai`) + Groq API (`llama-3.3-70b-versatile`)
- **Geolocation & Telemetry:** Open-Meteo Air Quality & Weather APIs, Photon (OpenStreetMap)

---

## 📁 Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── advisor/route.ts      # POST endpoint for AI clean-air plan generation
│   │   ├── icon.svg                  # Custom VayuMitra vector favicon
│   │   ├── layout.tsx                # Root layout & metadata
│   │   └── page.tsx                  # Main interactive dashboard & footer
│   ├── components/
│   │   ├── ActionPlanView.tsx        # Ventilation banner, checklist & indoor hacks UI
│   │   ├── LifestyleForm.tsx         # Routine input form & smooth progress tracker
│   │   ├── LiveAirCard.tsx           # Real-time AQI, PM2.5 & wind telemetry card
│   │   └── LocationSearchBar.tsx     # Autocomplete search & GPS trigger
│   ├── hooks/
│   │   └── useLiveEnvironment.ts     # Client state hook for location & telemetry
│   ├── lib/
│   │   └── schemas.ts                # Zod schemas & TypeScript types
│   └── services/
│       ├── environmentService.ts     # Open-Meteo + Photon geocoding & air fetchers
│       └── geminiService.ts          # Gemini primary + Groq backup + 15-min cache
├── .env.local                        # Environment variables (not committed)
└── package.json
```

🚀 How to Run the Project Locally
Download/Clone the code:

```bash
git clone https://github.com/ArixenX/VayuMitra.git
cd VayuMitra

# Install dependencies
npm install

# Configure Environment Variables
Create .env.local file in the root directory and your API keys:

GEMINI_API_KEY=your_google_gemini_api_key
GROQ_API_KEY=your_groq_cloud_api_key
```

---

>📝 Note:
GEMINI_API_KEY powers the primary model, while GROQ_API_KEY acts as an instant fallback if Gemini experiences high traffic.

```
# Run the server
npm run dev
```

**(Ensure your .env file is included in .gitignore so your API key is never exposed in public commits.)**

# Author
[@Aritra](https://github.com/Offsecaritra)
