# UniPilot AI – UI/UX Design System

Act as a senior product designer and design-system architect.

Create a comprehensive `DESIGN_SYSTEM.md` for UniPilot AI.

The application uses a modern Cobalt/Tangerine/Cloud White multi-colour system with semantic status tokens.

## 1. Colour Palettes

### PRIMARY – COBALT (Structural):
- `#111522` (cobalt-50) - Background accent
- `#1A1B2A` (cobalt-100)
- `#2D2F44` (cobalt-200)
- `#3E4158` (cobalt-300)
- `#4F536A` (cobalt-400)
- `#646A84` (cobalt-500)
- `#7F859F` (cobalt-600)
- `#9CA5BF` (cobalt-700)
- `#C0C8DD` (cobalt-800)
- `#DCE3EF` (cobalt-900) - Primary text

### ACCENT – TANGERINE (Action/AI):
- `#FEFCE8` (tangerine-50)
- `#FEF3C7` (tangerine-100)
- `#FDE68A` (tangerine-200)
- `#FCD74A` (tangerine-300)
- `#FBBF24` (tangerine-400)
- `#F59E0B` (tangerine-500) - Primary
- `#D97706` (tangerine-600) - Active/Primary button
- `#B45F04` (tangerine-700)
- `#92400E` (tangerine-800)
- `#78350F` (tangerine-900) - Dark variant

### NEUTRAL SURFACES – CLOUD:
- `--cloud-white`: `#FFFFFF` (main surfaces)
- `--cloud-offwhite`: `#F8FAFC` (input backgrounds)
- `--cloud-bg`: `#F8FAFC` (page background)
- `--cloud-text-primary`: `#0F172A` (main text)
- `--cloud-text-secondary`: `#64748B` (secondary text)
- `--cloud-text-tertiary`: `#94A3B8` (tertiary text)
- `--cloud-border`: `#E2E8F0` (borders)
- `--cloud-surface`: `#FFFFFF` (card backgrounds)

### INFO – Semantic Token:
- `#EFF6FF` (info-50)
- `#DBEAFE` (info-100)
- `#BFDBFE` (info-200)
- `#93C5FD` (info-300)
- `#60A5FA` (info-400)
- `#3B82F6` (info-500)
- `#2563EB` (info-600)
- `#1D4ED8` (info-700)
- `#1E40AF` (info-800)
- `#1C3F6D` (info-900)

### SUCCESS – Semantic Token:
- `#F0FDF4` (success-50)
- `#DCFCE7` (success-100)
- `#BBF7D0` (success-200)
- `#86EFAC` (success-300)
- `#4ADE80` (success-400)
- `#22C55E` (success-500)
- `#17C964` (success-600)
- `#15803D` (success-700)
- `#166534` (success-800)
- `#14532D` (success-900)

### WARNING – Semantic Token:
- `#FFFBEB` (warning-50)
- `#FEF3C7` (warning-100)
- `#FDE68A` (warning-200)
- `#FCD74A` (warning-300)
- `#FBBF24` (warning-400)
- `#F59E0B` (warning-500)
- `#D97706` (warning-600)
- `#B45F04` (warning-700)
- `#92400E` (warning-800)
- `#78350F` (warning-900)

### ERROR/DANGER – Semantic Token:
- `#FEF2F2` (danger-50)
- `#FEE2E2` (danger-100)
- `#FECACA` (danger-200)
- `#FBA7A7` (danger-300)
- `#F87171` (danger-400)
- `#EF4444` (danger-500)
- `#DC2626` (danger-600)
- `#B91C1C` (danger-700)
- `#991B1B` (danger-800)
- `#7F1D1D` (danger-900)

Do not use green as a theme color. Use semantic status tokens (success, warning, info) for state indicators.

## 2. Colour Responsibilities

**Cobalt (Primary):**
- Main sidebar and navigation
- Structural elements and layout
- Card headers and icon containers
- Secondary buttons and disabled states
- Borders and dividers

**Tangerine (Accent):**
- Primary call-to-action buttons
- AI-related interactive elements
- Active tab indicators
- Links and progress states
- Primary hover/focus states

**Cloud (Neutrals):**
- Page backgrounds (`cloud-bg`)
- Card surfaces (`cloud-white`)
- Input fields (`cloud-offwhite`)
- Secondary text (`cloud-text-secondary`)
- Borders (`cloud-border`)

**Semantic Tokens:**
- `info`: AI-generated content, badges, status indicators
- `success`: Completed actions, positive feedback
- `warning`: Caution states, attention needed
- `danger`: Error states, destructive actions

## 3. Typography

### Font Stack
- **Manrope**: Headings and UI elements (Google Fonts: 400, 500, 600, 700, 800)
- **Inter**: Body text (Google Fonts: 300, 400, 500, 600, 700)
- **JetBrains Mono**: Code and technical content (Google Fonts: 400, 500, 600)

### Heading Hierarchy
- `h1`: 32px, font-weight: 800, Manrope
- `h2`: 28px, font-weight: 700, Manrope
- `h3`: 24px, font-weight: 600, Manrope
- `h4`: 20px, font-weight: 600, Manrope
- `h5`: 16px, font-weight: 600, Manrope
- `h6`: 14px, font-weight: 600, Manrope

### Body Typography
- Primary text: 14px, font-weight: 400, Inter
- Secondary text: 13px, font-weight: 400, Inter (60% opacity)
- Label text: 12px, font-weight: 600, Inter (uppercase)

### Code Typography
- JetBrains Mono, 13px, font-weight: 400
- Background: `cloud-offwhite`, border: `cloud-border`

## 4. Spacing System

| Token | Value | Usage |
|-------|-------|-------|
| `xs` | 2px | Micro spacing, icon gaps |
| `sm` | 4px | Tight spacing, badge padding |
| `md` | 8px | Small component padding |
| `lg` | 12px | Standard padding |
| `xl` | 16px | Large padding, section gaps |

## 5. Border Radius

| Token | Value |
|-------|-------|
| `sm` | 4px |
| `DEFAULT` | 8px |
| `md` | 12px |
| `lg` | 16px |
| `full` | 9999px |

## 6. Shadow System

| Token | Value |
|-------|-------|
| `sm` | 0 1px 2px 0 rgb(0 0 0 / 0.05) |
| `DEFAULT` | 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1) |
| `md` | 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1) |
| `lg` | 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1) |

## 7. Z-Index Layers

| Layer | Value |
|-------|-------|
| `base` | 0 |
| `skills` | 10 |
| `pin` | 50 |
| `popup` | 100 |
| `overlay` | 200 |
| `modal` | 300 |

## 8. Component Guidelines

### Buttons
- **Primary**: `bg-tangerine-600 text-white hover:bg-tangerine-800`
- **Secondary**: `bg-cobalt-900 text-white hover:bg-cobalt-800`
- **Outline**: `border border-cloud-border bg-cloud-white text-cobalt-900 hover:bg-cloud-offwhite`
- **Ghost**: `text-cobalt-700 hover:bg-cloud-offwhite`
- **Danger**: `bg-danger-600 text-white`
- **Success**: `bg-success text-white`
- **Info**: `bg-info text-white`

### Badges
- Variant-specific coloring with semantic tokens
- `cobalt`: Structural labels
- `tangerine`: AI/interactive status
- `success`: Complete/positive
- `warning`: Caution/warning
- `error`: Error state
- `info`: Informational
- `neutral`: Default/subsidiary

### Inputs
- Label: `text-cobalt-900`
- Input: `bg-cloud-offwhite border-cloud-border`
- Focus: `ring-2 ring-info`
- Error: `border-tangerine-800 text-tangerine-800`

### Cards
- Container: `bg-cloud-white border-cloud-border shadow-sm`
- Header: `pb-4 border-b border-cloud-border`
- Icon badge: `bg-cobalt-900 text-tangerine-400`

### Tabs
- Active: `border-tangerine-600 text-tangerine-600`
- Inactive: `text-cloud-text-secondary hover:text-cobalt-900`

## 9. Layout System

- Sidebar width: 16rem (desktop), collapsible
- Content area: Full width with max-width containers
- Page margins: 24px (desktop), 16px (mobile)
- Card spacing: 16px vertical gaps
- Vertical stacking for workspace sections

## 10. Page Consistency

All pages must follow:
- Login/Signup: Centered, focused flow
- Dashboard: Welcome header + agent cards
- Agent Workspaces: Vertically stacked sections
- Settings: Form-based configuration

## 11. Interaction Design

- Hover: 5% opacity change or underline
- Focus: `ring-2 ring-offset-2` with `cloud-border`
- Active: Slight scale-down (0.98) on press
- Disabled: 50% opacity, no pointer events
- Loading: Spinner with `animate-spin`

## 12. Accessibility

- Minimum 4.5:1 color contrast
- Visible focus indicators
- Semantic HTML structure
- ARIA labels for interactive elements
- Keyboard navigation support

## 13. Strict Design Restrictions

Do not use:
- Green as a theme colour
- Neon glow effects
- Excessive gradients
- Glassmorphism
- Excessive shadows
- Random colour combinations
- Three-column dashboards
- Decorative illustrations everywhere

The design should feel like a premium, modern AI-powered academic SaaS platform.