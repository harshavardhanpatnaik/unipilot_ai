# UNIPILOT AI — PHASE 1: 100% PURE CLAYMORPHISM ARCHITECTURE, SPATIAL RE-LAYOUT & INTERACTION SYSTEM

## 1. ROLE & MISSION
Act as a Principal Design Systems Architect, Senior Frontend Engineer, and Motion Designer.
Your objective is to execute **Phase 1** of a ground-up visual, spatial, and interactive transformation of **UniPilot AI** into a **100% pure, tactile Claymorphism academic SaaS platform**.

This is **not** a flat color swap or ordinary rounded cards with single drop shadows. Every container, navigation dock, button, input field, badge, icon holder, and modal must feel physically sculpted from soft, matte, inflated clay—complete with dual-light outer elevation, soft inner specular highlights, recessed debossed wells, bubbly spring physics, and smooth scroll-linked reveals.

---

## 2. GIT & FUNCTIONALITY SAFETY RULES (NON-NEGOTIABLE)
1. **Branch Isolation:** Ensure you are working on a dedicated branch (e.g., `claymorphism-v5` or `claymorphism-ui`) branched cleanly from `main`. Never corrupt `main`.
2. **Zero Backend Regression:** Do NOT modify backend API routes, database schemas, authentication logic, Google Flow Playwright automation, BYOK encryption, or real-time streaming pipelines unless fixing an explicitly broken UI binding.
3. **Preserve All Working Features:**
   - Authentication (`/login`, `/register`)
   - Dashboard analytics & quick actions (`/dashboard`)
   - Exam Rescue 12-Node Agent & syllabus analysis (`/exam-rescue`)
   - Lecture-to-Learning audio/notes pipeline (`/lecture-to-learning`)
   - AI Academic Assistant streaming chat & attachments (`/user-interaction`)
   - Subjects management (`/subjects`)
   - Image Studio with all 3 models, 5 aspect ratios (`16:9`, `4:3`, `1:1`, `3:4`, `9:16`), generation count, live logs, organic reveal, gallery, and download (`/image-generation`)
   - Settings, BYOK model selector, and Google Flow connection (`/settings`)

---

## 3. APPROVED COLOR SYSTEM (WARM TACTILE CLAY PALETTE)
Use **ONLY** this curated, high-contrast organic clay palette. Do **NOT** use neon purple, violet, electric blue, or hot pink anywhere in the UI.

| Token Role | Name | Hex | Surface & Usage Rules |
| :--- | :--- | :--- | :--- |
| **Primary Canvas (65%)** | Warm Alabaster Ivory | `#F7F5EE` | Main viewport background, breathable spatial canvas |
| **Elevated Clay (20%)** | Sculpted Cream Pearl | `#FDFBF7` to `#EFECE2` | Raised cards, floating docks, modals, drawers |
| **Secondary Clay (10%)** | Botanical Sage Clay | `#B8D4BE` to `#9EC0A6` | Active pills, secondary tactile cards, progress tracks, icon wells |
| **Structural Anchor (15%)** | Deep Forest Charcoal | `#16302B` to `#0F221E` | Primary typography, dark recessed AI prompt composer, high-contrast structural badges |
| **Primary Action Accent (5%)** | Warm Terracotta Vermilion | `#E06D53` to `#C8563D` | Primary CTA pills ("Generate Image", "Start Analysis", "Send"), active focus rings, notification pips |
| **Muted Supporting Text** | Slate Olive | `#4A635D` | Subtitles, metadata, timestamps, placeholders |

### Mandatory Accessibility Contrast Rules:
- On **Warm Ivory (`#F7F5EE`)** & **Sage Clay (`#B8D4BE`)**: Text and icons MUST be **Deep Forest Charcoal (`#16302B`)**.
- On **Deep Forest Charcoal (`#16302B`)**: Text and icons MUST be **Warm Ivory (`#F7F5EE`)** or **Sage Clay (`#B8D4BE`)**.
- On **Terracotta Vermilion (`#E06D53`)**: Text and icons MUST be **Warm Ivory (`#FDFBF7`)** with bold weight (`font-weight: 700`).

---

## 4. SPATIAL RE-LAYOUT & REPOSITIONING ("CHANGE OPTIONS POSITIONS")
Reorganize the application's navigation and control hierarchy so every page feels uncluttered, ergonomic, and intentionally structured:

### A. Global Navigation & Shell Repositioning
1. **Floating Clay Navigation Rail (Left Desktop / Bottom Floating Dock Mobile):**
   - Replace the rigid, full-height flat sidebar with a **floating, detached rounded-3xl clay rail** (`margin: 16px`, `border-radius: 32px`) suspended over the Warm Ivory canvas.
   - **Top Brand Cluster:** Raised Deep Forest Charcoal clay squircle (`rounded-2xl`) housing a crisp Warm Ivory + Sage geometric UniPilot AI emblem, paired with `Baloo 2` brand title.
   - **Middle Navigation Pills:** Vertically spaced, inflated pill items with dedicated **recessed/raised squircle icon holders**. Active route pops outward with a **Sage Clay (`#B8D4BE`)** inflated pill + **Terracotta (`#E06D53`)** status dot.
   - **Bottom User & Quick-Status Pod:** Compact recessed clay pod housing the user avatar, active AI provider pill indicator (e.g., `Gemini Active`), and logout trigger.
2. **Contextual Floating Top Header Bar:**
   - Remove boxy full-width top bars. Use a clean floating header with breadcrumb pills on the left, a **recessed clay global quick-search/command pill** in the center, and quick-action circular clay buttons on the right.

### B. Page-Specific Control Repositioning
1. **Dashboard (`/dashboard`):**
   - **Top Row:** Compact Asymmetric Hero Banner (Left: Welcome greeting + raised brand emblem + study streak pill; Right: Quick-launch action pills for Exam Rescue & AI Assistant).
   - **Second Row:** 4-column staggered clay KPI pods with tactile progress rings/bars.
   - **Bottom Asymmetric Grid (`lg:grid-cols-12`):** Left 8 columns for Active Subjects & Recent Activity; Right 4 columns for Upcoming Exam Countdown & AI Study Insights.
2. **Image Studio (`/image-generation`) — Critical Layout & Button Fix:**
   - Enforce a strict **12-column desktop split (`grid-cols-1 lg:grid-cols-12 gap-6`)**:
     - **Left Control Studio (`lg:col-span-5`):** Single unified raised clay panel containing:
       1. Prompt textarea in a **deeply recessed clay well**
       2. Model selector pill group
       3. Visual Aspect Ratio tactile tile grid (`16:9`, `4:3`, `1:1`, `3:4`, `9:16` with mini proportional clay frames)
       4. Generation count segmented clay pill (`1`, `2`, `3`, `4`)
       5. **Sticky/Anchored Primary Action Bar at bottom of control panel:** High-contrast **Terracotta Vermilion (`#E06D53`)** inflated pill button (`Generate Image`) + secondary **Sage/Ivory** `Reset` pill button. Never obscured by `overflow-hidden` or overlays.
     - **Right Preview Canvas (`lg:col-span-7`):** Large raised clay gallery frame with Soft Ivory recessed mat, real-time generation progress drawer trigger, organic pixel reveal, and floating action pills (Download, Expand, History Drawer).
3. **AI Academic Assistant (`/user-interaction`):**
   - **Top Header Strip:** Subject context selector pill + Model indicator badge + Clear/History toggle.
   - **Center Conversation Stream:** Generous padded scroll area where User messages appear as **Sage Clay right-aligned soft bubbles** and AI responses appear as **Sculpted Ivory left-aligned clay cards** with recessed dark-forest code blocks.
   - **Bottom Docked Prompt Composer:** Anchored floating **Deep Forest Charcoal (`#16302B`)** clay pod with a **recessed dark clay textarea (`#0E201C`)**, attachment pill button on the left, and a tactile **Terracotta Vermilion (`#E06D53`)** circular/pill Send button on the right.
4. **Exam Rescue (`/exam-rescue`) & Lecture-to-Learning (`/lecture-to-learning`):**
   - Move subject selectors and action triggers ("Start Exam Analysis", "Upload Material") to a **top-right unified control cluster** inside the hero clay card so primary actions are immediately reachable above the fold without scrolling.
5. **Settings (`/settings`):**
   - Reposition navigation tabs into a **horizontal segmented clay pill bar** at the top (`AI Providers & BYOK`, `Google Flow Studio`, `Account & Profile`, `Security`).
   - Arrange AI Providers (Google Gemini, Groq, OpenRouter, OpenAI, Anthropic) as a **5-card tactile selector grid** at the top, opening a unified raised configuration clay panel directly beneath with a live **"Refresh Available Models"** button and clean UTF-8 typography (zero mojibake characters).

---

## 5. 100% PURE CLAYMORPHISM MATERIAL SYSTEM (MANDATORY CSS TOKENS)
Define these exact multi-layered clay classes in `frontend/src/styles/index.css` and map them in `tailwind.config.js`. Every surface must combine **2 outer shadows (ambient + specular)** and **2 inner shadows (top-left light bevel + bottom-right clay depth)**.

```css
:root {
  --clay-bg-canvas: #F7F5EE;
  --clay-surface-ivory: #FDFBF7;
  --clay-surface-ivory-deep: #ECE8DC;
  --clay-surface-sage: #B8D4BE;
  --clay-surface-sage-deep: #9BBCA3;
  --clay-surface-forest: #16302B;
  --clay-surface-forest-deep: #0D1F1B;
  --clay-accent-terracotta: #E06D53;
  --clay-accent-terracotta-deep: #C5543B;
  --clay-text-primary: #16302B;
  --clay-text-secondary: #4A635D;
  --clay-text-inverse: #FDFBF7;
}

/* 1. Raised Ivory Clay Card (Primary Content Containers) */
.clay-surface-ivory {
  background: linear-gradient(145deg, #FFFFFF 0%, #EFECE2 100%);
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow:
    12px 12px 26px rgba(22, 48, 43, 0.10),
    -10px -10px 22px rgba(255, 255, 255, 0.95),
    inset 3px 3px 6px rgba(255, 255, 255, 0.90),
    inset -4px -4px 8px rgba(22, 48, 43, 0.06);
  transition: transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 280ms ease;
}

/* 2. Raised Sage Clay Card (Active / Highlighted Panels & Nav Pills) */
.clay-surface-sage {
  background: linear-gradient(145deg, #C6E0CC 0%, #A3C4AA 100%);
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow:
    10px 10px 22px rgba(22, 48, 43, 0.14),
    -8px -8px 18px rgba(255, 255, 255, 0.85),
    inset 3px 3px 6px rgba(255, 255, 255, 0.65),
    inset -3px -3px 7px rgba(22, 48, 43, 0.12);
  color: #16302B;
}

/* 3. Raised Deep Forest Clay Panel (Structural Anchors & Dark Cards) */
.clay-surface-forest {
  background: linear-gradient(145deg, #1D3D37 0%, #102420 100%);
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  box-shadow:
    14px 14px 28px rgba(13, 31, 27, 0.32),
    -8px -8px 20px rgba(255, 255, 255, 0.65),
    inset 2px 2px 5px rgba(255, 255, 255, 0.14),
    inset -4px -4px 8px rgba(7, 18, 15, 0.55);
  color: #FDFBF7;
}

/* 4. Debossed / Recessed Clay Well (Inputs, Textareas, Search, Selectors) */
.clay-recessed-ivory {
  background: #ECE8DD;
  border-radius: 18px;
  border: 1px solid rgba(22, 48, 43, 0.05);
  box-shadow:
    inset 6px 6px 12px rgba(22, 48, 43, 0.13),
    inset -6px -6px 12px rgba(255, 255, 255, 0.92);
  color: #16302B;
}

.clay-recessed-ivory:focus-within,
.clay-recessed-ivory:focus {
  outline: none;
  box-shadow:
    inset 6px 6px 12px rgba(22, 48, 43, 0.15),
    inset -6px -6px 12px rgba(255, 255, 255, 0.95),
    0 0 0 3px rgba(224, 109, 83, 0.35);
}

/* 5. Dark Recessed Clay Well (AI Assistant Prompt Composer) */
.clay-recessed-forest {
  background: #0C1C18;
  border-radius: 20px;
  border: 1px solid rgba(184, 212, 190, 0.12);
  box-shadow:
    inset 6px 6px 14px rgba(4, 10, 8, 0.75),
    inset -4px -4px 10px rgba(34, 68, 61, 0.35);
  color: #FDFBF7;
}

/* 6. Inflated Primary Terracotta Pill Button */
.clay-pill-primary {
  background: linear-gradient(145deg, #EB7B62 0%, #CE5A40 100%);
  color: #FDFBF7;
  font-weight: 700;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  box-shadow:
    8px 8px 18px rgba(206, 90, 64, 0.32),
    -6px -6px 14px rgba(255, 255, 255, 0.85),
    inset 2px 2px 5px rgba(255, 255, 255, 0.45),
    inset -3px -3px 6px rgba(145, 50, 30, 0.35);
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease;
}

/* 7. Inflated Secondary Forest Pill Button */
.clay-pill-forest {
  background: linear-gradient(145deg, #1E4039 0%, #112622 100%);
  color: #FDFBF7;
  font-weight: 600;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow:
    8px 8px 18px rgba(22, 48, 43, 0.22),
    -6px -6px 14px rgba(255, 255, 255, 0.85),
    inset 2px 2px 4px rgba(255, 255, 255, 0.18),
    inset -3px -3px 6px rgba(7, 17, 15, 0.5);
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease;
}
