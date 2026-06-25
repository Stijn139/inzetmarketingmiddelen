# Inzet Marketingmiddelen

**Technische Unie** — RFC 909 · **Fase 1 (interne app)**

Interne webapplicatie voor Inkoop & Marketing om marketingmiddelen, leveranciersplanners en capaciteit te beheren. Gebouwd met **React + Vite + Supabase** (PostgreSQL / Dataverse-equivalent).

![Status](https://img.shields.io/badge/status-prototype-orange) ![Fase](https://img.shields.io/badge/fase-1-green)

> Dit is de **interne** app uit de architectuur (Fase 1). De externe leverancierskant
> (Fase 2) is een apart pakket: **Leveranciers Marketingportaal** (Power Pages),
> in de repo `leveranciersmarketingportaal`. Beide delen dezelfde Dataverse/Supabase
> database.

---

## Wat doet deze applicatie?

De Inzet Marketingmiddelen-app vervangt het Excel-gedreven proces voor het beheren van marketingmiddelen bij Technische Unie. Het systeem ondersteunt twee rollen:

| Rol | Rechten |
|-----|---------|
| **Inkoopmedewerker** | Planners aanmaken, marketingmiddelen koppelen, planning en voortgang bijhouden |
| **Marketingmedewerker** | Marketingmiddelen en capaciteit beheren, alle planners inzien (read-only), exporteren |

### Functionaliteit (4 Epics)

**Epic 1 — Marketingmiddelen beheer** (`src/pages/MiddelenPage.jsx`)
- Aanmaken, bewerken en verwijderen van marketingmiddelen
- Capaciteitsbeheer per periode met automatische reserveringslogica
- Overzicht met filters op rubriek, segment, campagnetype en beschikbaarheid

**Epic 2 — Leveranciersgegevens** (`src/pages/LeveranciersPage.jsx`)
- Read-only overzicht van leveranciers (SAP-synchronisatie)
- Zoeken op bedrijfsnaam of leveranciernummer

**Epic 3 — Leveranciers Marketing Planner** (`src/pages/PlannersPage.jsx`)
- Planners aanmaken per leverancier met statusworkflow (Concept → Actief → Afgerond/Geannuleerd)
- Marketingmiddelen selecteren met capaciteitsindicatie en waarschuwing bij vol
- Planning, voortgang en status per gekoppeld middel
- Cascade-annulering met automatisch vrijgeven van reserveringen

**Epic 4 — Overzicht en rapportage** (`src/pages/PlannersPage.jsx`)
- Overzicht van alle planners met filters
- CSV-export van plannergegevens

---

## Projectstructuur

```
inzetmarketingmiddelen/
├── index.html                 → Vite entrypoint
├── package.json               → React 18 + Vite + @supabase/supabase-js
├── vite.config.js             → dev server op poort 3001
└── src/
    ├── main.jsx               → React root
    ├── App.jsx                → Layout, navigatie, rol-toggle
    ├── supabase.js            → Supabase client (env-based)
    ├── db.js                  → Lichtgewicht REST helper (get/post/patch/del)
    ├── data.js                → Migratie-/seeddata uit brondata-Excels
    ├── helpers.js             → Formatters en utilities
    ├── index.css              → Globale styling
    ├── components/            → Herbruikbare UI (Badge, Btn, Card, modals, dropdowns)
    └── pages/
        ├── MiddelenPage.jsx       → Epic 1
        ├── LeveranciersPage.jsx   → Epic 2
        └── PlannersPage.jsx       → Epic 3 + 4
```

---

## Snel starten

### Vereisten
- [Node.js](https://nodejs.org) 18+
- Een [Supabase](https://supabase.com) project (of Dataverse-equivalent)

### 1. Database opzetten
Maak in Supabase (SQL Editor) de tabellen aan zoals beschreven onder
[Database schema](#database-schema) en vul de catalogus met de seeddata uit
`src/data.js` (afgeleid uit `Tarieven_tab.xlsx` + `Timing_Inzet_Marketingmiddelen.xlsx`).

### 2. Environment variables
Maak een bestand `.env.local` aan in de projectroot:

```
VITE_SUPABASE_URL=https://<jouw-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<jouw-anon-key>
```

Je vindt deze in Supabase → **Settings** → **API**.

### 3. Lokaal draaien

```bash
npm install
npm run dev        # start op http://localhost:3001
```

### 4. Bouwen / deployen

```bash
npm run build      # output in dist/
npm run preview    # preview de productiebuild
```

Deploybaar op Vercel, Netlify, Azure Static Web Apps of een interne webserver.
In de doelarchitectuur draait deze app als **Power Apps Code App** (React/Vite)
binnen het Power Platform.

---

## Database schema

5 tabellen in PostgreSQL (Supabase / Dataverse-equivalent):

```
leverancier                          ← SAP sync, read-only
  └── leveranciers_marketing_planner ← 1 planner per leverancier per periode
        └── planner_marketingmiddel  ← N:M koppeltabel met planning/voortgang

marketingmiddel                      ← Catalogus beheerd door marketing
  ├── marketingmiddel_capaciteit     ← Beschikbare plekken per periode
  └── planner_marketingmiddel        ← (ook FK hierheen)
```

| Van | Type | Naar |
|-----|------|------|
| `leverancier` | 1:N | `leveranciers_marketing_planner` |
| `marketingmiddel` | 1:N | `marketingmiddel_capaciteit` |
| `leveranciers_marketing_planner` | 1:N | `planner_marketingmiddel` |
| `marketingmiddel` | 1:N | `planner_marketingmiddel` |

De tabellen `marketingmiddel`, `leverancier` en `leveranciers_marketing_planner`
worden **gedeeld** met het Leveranciers Marketingportaal (Fase 2).

---

## Data-bronnen

De seed data (`src/data.js`) is afgeleid uit twee interne Excel-bestanden:

| Bron | Tabel | Records | Mapping |
|------|-------|---------|---------|
| `Tarieven_tab.xlsx` | `marketingmiddel` | 56 | A→rubriek, B→pakketnaam, C→formaat, E→tarief, F→type_campagne, G→segment |
| `Timing_Inzet_Marketingmiddelen.xlsx` | `marketingmiddel_capaciteit` | 148 | A→middel (match op pakketnaam), maand→periode, publicatiedatum→start |

**Niet opgenomen:** spaarTUmee E/W-installateur (tarief "Nog te bevestigen") en Werkbus (ontbreekt in Tarieven).

---

## Technische details

| Onderdeel | Technologie |
|-----------|-------------|
| Frontend | React 18 + Vite |
| Styling | Inline styles + CSS custom properties |
| Backend | Supabase (PostgreSQL + REST API) / Dataverse |
| Auth | Microsoft Entra ID (doelarchitectuur); rol-toggle in huidige prototype |
| Hosting | Statische build / Power Apps Code App |

### Beperkingen huidige versie
- **Auth nog niet afgedwongen** — rolwisseling is een UI-toggle (Entra ID volgt)
- **Supabase credentials via env** — niet in code; gebruik `.env.local`
- **Capaciteitslogica deels client-side** — verplaats reserveringen op termijn naar DB-triggers/Edge Functions

---

## Context

Dit project valt onder **RFC 909 — Vervanging Inzet Marketingmiddelen** van Technische Unie,
gericht op het digitaliseren van marketingmiddelenprocessen. Inhoudelijk geaccordeerd door het
IMO (begin 2025) en gepositioneerd als vervolg op Dynamics 365 Customer Insights (RFC 1026).

| Fase | Onderdeel | Repo |
|------|-----------|------|
| **Fase 1** | Inzet Marketingmiddelen (intern) | **deze repo** |
| Fase 2 | Leveranciers Marketingportaal (extern, Power Pages) | `leveranciersmarketingportaal` |

---

## Licentie

Intern gebruik — Technische Unie.
