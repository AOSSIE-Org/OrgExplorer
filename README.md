<div name="readme-top"></div>

<div align="center" style="display: flex; align-items: center; justify-content: center; gap: 16px;">
  <img alt="AOSSIE" src="public/aossie-logo.svg" width="175">
  <img src="public/org-explorer-logo.svg" width="175" />
</div>

<div align="center">

# OrgExplorer

[![Website](https://img.shields.io/badge/aossie.org/OrgExplorer-228B22?style=for-the-badge&labelColor=FFC517)](https://orgexplorer.aossie.org/)
[![Discord](https://img.shields.io/discord/1022871757289422898?style=flat&logo=discord&logoColor=white&label=Discord&labelColor=5865F2&color=57F287)](https://discord.gg/hjUhu33uAn)
[![License](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

</div>

---

## 🚀 Latest Release

**OrgExplorer v1.0.0 is here!**

Explore GitHub organizations, analyze repositories, visualize contributor networks,
and discover organization insights.

[View Release Notes](https://github.com/AOSSIE-Org/OrgExplorer/releases/tag/v1.0.0)
---

**OrgExplorer** transforms GitHub organizations into interactive, visual intelligence dashboards. Explore repository relationships, contributor networks, activity trends, risk metrics, and organizational health—all without leaving your browser.

### Key Insights
- Repository relationship mapping
- Contributor collaboration networks
- Activity trends and growth patterns
- Bus factor & single-point-of-failure detection
- Technology stack distribution
- Real-time organizational metrics

---

## 🚀 Features

- **Fully Browser-Based** — Runs entirely in the browser with GitHub's REST API v3. No backend server required.

- **Multi-Organization Portfolio Analysis** — Explore a single organization or compare multiple GitHub organizations together, including cross-organization contributor detection.

- **Organization Dashboard** — Overview of repositories, stars, forks, active repos, creation timeline, language distribution, and composite health scores.
  The creation timeline groups loaded repositories by UTC month or year, follows the organization filter,
  and shows period counts and cumulative totals on hover. These totals cover loaded repositories;
  deleted repositories and complete historical totals are not represented.

- **Repository & PR Analytics** — Insights into repository health, activity classification (`Thriving`, `Active`, `Dormant`, `Hibernating`), weekly/monthly PR & issue velocity, PR acceptance rate, merge time, and CSV exports.

- **Contributor Network Visualization** — Interactive D3.js force-directed bipartite graph (`/network`) showing how contributors collaborate across repositories.

- **Bus Factor & Risk Detection** — Identify single points of failure and contributor concentration risks, plus detailed per-contributor profile pages.

- **Governance Audits** — Detect dead issues (>90 days open), zombie PRs (>90 days open), stale issue ratios, and repositories missing a license (fetches up to 100 combined issue and PR items per repository without a PAT, or up to 1,000 with a PAT).

- **Authenticated Mode (Optional PAT)** — Add a GitHub Personal Access Token in Settings to unlock 5,000 req/hr (vs. 60 req/hr unauthenticated) and fetch repositories up to the organization's `public_repos` count instead of the unauthenticated top-10 repository subset (contributor, issue, and PR fetches stop after 10 pages / 1,000 items per repository).

---

## 💻 Tech Stack

**Frontend**: React 18 · JavaScript (JSX) · React Router v6 · TailwindCSS v4 · Vite  
**Visualizations**: D3.js v7 · Recharts  
**Data**: GitHub REST API v3  
**Storage**: IndexedDB (native browser API) · localStorage  
**Testing**: Vitest · React Testing Library  
**Build**: Vite with `@vitejs/plugin-react` & `@tailwindcss/vite`

---

## 🏗️ Architecture

```mermaid
flowchart TD

%% =========================
%% USER BROWSER - MAIN FLOW
%% =========================

subgraph USER_BROWSER["User Browser"]

    subgraph UI_LAYER["UI Layer (React + React Router v6)"]
        UI1[Home / Multi-Org Selector]
        UI2[Overview & Repositories]
        UI3[Contributors & Profiles]
        UI4[Network Graph /network]
        UI5[Analytics & Governance]
        UI6[Settings<br/>PAT / Cache / Quota]
    end

    subgraph LOGIC_LAYER["Logic & State Layer (AppContext)"]
        L1[User Interaction & Explore]
        L2[Hydrate Analytical Model<br/>from IndexedDB on Startup]
        L3[Check API Response Cache<br/>per Normalized URL]
        L4[Rate Limit Awareness<br/>rate-limit-update Event]
    end

end

UI1 --> L1
UI2 --> L1
UI3 --> L1
UI4 --> L1
UI5 --> L1
UI6 --> L1

L1 --> L2
L2 --> L3

%% =========================
%% CACHE CHECK
%% =========================

L3 --> CACHE_DECISION{Response cached<br/>in IndexedDB &lt; 1hr?}

CACHE_DECISION -- Yes --> BUILD_MODEL[Build Analytical Model<br/>in Memory]
CACHE_DECISION -- No --> API_FLOW_START[Start Data Fetch<br/>GitHub REST API v3]

%% =========================
%% AUTH MODE DECISION
%% =========================

subgraph AUTH_LAYER["GitHub REST API v3 Request Logic"]

    AUTH_CHECK{PAT Available?}

    AUTH_CHECK -- Yes --> AUTH_MODE[Authenticated Request<br/>5,000 req/hr · Up to public_repos &amp; 10 Pages/Repo]
    AUTH_CHECK -- No --> UNAUTH_MODE[Unauthenticated Mode<br/>60 req/hour · Top-10 Repos &amp; Capped Pages]

end

API_FLOW_START --> AUTH_CHECK

AUTH_MODE --> API_REQUEST
UNAUTH_MODE --> API_REQUEST

%% =========================
%% GITHUB API LAYER
%% =========================

API_REQUEST[GitHub REST API Request]
API_REQUEST --> GITHUB_LAYER[GitHub API Server<br/>api.github.com]

GITHUB_LAYER --> RESPONSE_CHECK{Response Status}

RESPONSE_CHECK -- Success --> STORE_API_CACHE[Cache Response in<br/>orgexplorer_cache]
RESPONSE_CHECK -- Failure / 403 / 429 --> ERROR_STATE[Error / Rate-Limit Banner]

STORE_API_CACHE --> BUILD_MODEL
BUILD_MODEL --> STORE_MODEL[Persist Model in<br/>orgexplorer DB]

%% =========================
%% LOCAL STORAGE LAYER
%% =========================

subgraph LOCAL_STORAGE["Browser Storage Layer"]

    subgraph INDEXED_DB["Native IndexedDB (1-hour TTL)"]
        DB1[orgexplorer DB<br/>analysis store: latest model]
        DB2[orgexplorer_cache DB<br/>cache store: REST responses]
    end

    subgraph LOCAL_STORAGE_META["localStorage"]
        LS1[oe_pat: Personal Access Token]
        LS2[oe_rate_limit: GitHub Quota]
        LS3[oe_recent: Recent Searches]
        LS4[oe_theme: Dark / Light Theme]
    end

end

STORE_API_CACHE --> DB2
STORE_MODEL --> DB1
L4 --> LS2
UI6 --> LS1

%% =========================
%% VISUALIZATION LAYER
%% =========================

BUILD_MODEL --> VISUALS

subgraph VISUALS["Visualization &amp; Dashboard Views"]
    V1[D3.js v7 Force Graph<br/>/network: Repos + Contributors<br/>Zoom, Drag, Hover Tooltip &amp; Filters]
    V2[Recharts<br/>/analytics &amp; Contributor Profiles<br/>Time-Series Area, Bar, Pie &amp; Radial Charts]
    V3[Governance &amp; Tables<br/>Bus Factor, Health Scores, Dead Issues &amp; Zombie PRs]
end
```

### System Structure

- **Frontend**: React 18, React Router v6, TailwindCSS v4, D3.js v7, and Recharts
- **Data Processing Layer**: Client-side analytics engine (`src/services/analytics.js`)
- **Data Source**: GitHub REST API v3 (`src/services/github.js`)
- **Browser Storage**: Native IndexedDB (`orgexplorer` for analytical models, `orgexplorer_cache` for API responses; 1-hour TTL) and `localStorage` (PAT, rate-limit info, recent searches, and theme preference)
- **UI Rendering Layer**: Dashboard pages, D3 force-directed network graph, Recharts charts, and governance views

Data flow:

User → React UI → AppContext → IndexedDB Cache Check → GitHub REST API v3 → Analytics Engine → IndexedDB Persistence → UI & Visualizations

---

## 🔄 User Flow

```
User enters one or more organization names
        ↓
IndexedDB checked for cached REST responses / model
        ↓
GitHub REST API v3 fetches org, repo & contributor data
        ↓
Analytics engine computes health, bus factor & metrics
        ↓
Dashboard, D3 network graph & Recharts views render
        ↓
(Optional) User adds PAT in Settings for 5,000 req/hr & expanded repo/page limits
```

### Quick Start

**Prerequisites:** Node.js `22.13`+ (within 22.x) or `24`+ recommended (CI deploys with Node 22; Vite 8 requires `^20.19.0 || >=22.12.0`) and npm (comes with Node; this repo uses `package-lock.json` for consistency).

1. **Clone & Install**
   ```bash
   git clone https://github.com/AOSSIE-Org/OrgExplorer.git
   cd OrgExplorer
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

3. **Run Tests**
   ```bash
   npm test -- --run
   npm run coverage
   ```
   (`npm test` alone starts Vitest in interactive watch mode; quit with `q` before running another command, or pass `-- --run` for a single run.)

4. **Build & Preview for Production**
   ```bash
   npm run build
   npm run preview
   ```

No environment variables or `.env` files are required for local development.

### Project Structure

```
OrgExplorer/
├── public/              # Static assets (logos, robots.txt, sitemap.xml)
├── src/
│   ├── App.jsx          # Root component & routes
│   ├── main.jsx         # React entry point
│   ├── assets/          # Bundled SVG assets
│   ├── components/      # Reusable UI components
│   ├── context/         # AppContext & ThemeContext
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page components
│   ├── services/        # GitHub REST API, IndexedDB cache & analytics
│   ├── styles/          # Global & Tailwind CSS styles
│   ├── test/            # Vitest setup
│   └── utils/           # Helper functions
├── index.html           # HTML entry point
├── vite.config.js       # Vite & Vitest configuration
├── eslint.config.js     # ESLint configuration
└── package.json         # Dependencies & scripts
```

### Before Submitting a PR

Run the test suite and production build, and fix any errors:

```bash
npm test -- --run # Run Vitest unit tests once
npm run build     # Ensure production build succeeds
```

### Code Standards

- Match existing code style and patterns in nearby files (note: `eslint.config.js` is present, though no `lint` script is currently configured in `package.json`).
- Use `const` by default; only use `let` when reassignment is needed.
- **No unnecessary dependencies**: use browser APIs when possible.
- Don't commit API keys, build outputs, or `node_modules`.

---

## 🤝 Contributing

We welcome contributions from developers, designers, and open-source enthusiasts. See [CONTRIBUTING.md](./CONTRIBUTING.md). Before starting work, comment on the issue (or a [discussion](https://github.com/AOSSIE-Org/OrgExplorer/discussions)), and wait for maintainer confirmation on the approach for significant changes. Use Discord for architecture questions and early-stage ideas.



## 📍 License

Licensed under the **GNU General Public License v3.0**. See [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- AOSSIE Community
- GitHub API Documentation
- React, Vite, and D3.js communities

© 2026 AOSSIE. Licensed under the GNU General Public License v3.0.
