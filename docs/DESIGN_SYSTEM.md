# StudyPDF — Role-Based Design System & Accessibility Specification

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Compliance Target:** WCAG 2.2 Level AA / Section 508 / Platform Human Interface Guidelines  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Design System Philosophy & Architecture

The StudyPDF design system is built around three foundational architectural rules:
1. **Role-Based Token Architecture:** UI elements reference semantic functional roles (e.g., `color-text-primary`, `color-action-interactive`) rather than hardcoded raw color values.
2. **Document-Paper Isolation (WYSIWYG Fidelity):** The *application shell* (navigation, sidebars, headers, drawers) adapts to system theme (Light or Dark). However, the *document canvas* (`.document-sheet`) strictly remains standard white academic paper (`#FFFFFF`) with dark academic typography (`#0F172A` / `#1E293B`) across all themes. This ensures that what the student reviews on screen matches the physical printed page or exported vector PDF character-for-character.
3. **Rigorous Contrast & Target Verification:** Every proposed color combination is mathematically verified using the WCAG 2.2 relative luminance formula, eliminating arbitrary aesthetic choices that impair accessibility.

### 1.1 User-Switchable Dual Theme Architecture & Open Details (DEC-007 Option A)
- **Scope & Delivery:** StudyPDF v1.0 requires complete user-switchable Light and Dark themes for the application shell and UI controls. Both themes must be fully implemented, styled, and covered by automated UI test suites.
- **Document-Paper Isolation Invariant:** The document preview sheet (`.document-sheet`) and exported vector PDF canvas remain strictly isolated as white academic paper (`#FFFFFF`) with dark typography across both Light and Dark application themes. Dark mode styling must never invert or alter document content.
- **Open Design Details for Handoff Resolution:**
  1. *System Default Policy:* The product specification currently leaves open whether the default appearance initially follows the operating system (`prefers-color-scheme`) or boots into a deterministic light theme. This will be finalized in the visual design handoff pass.
  2. *Preference Persistence Contract:* The client-side persistence key (e.g. `studypdf_theme_pref`) and exact storage mechanism (e.g. `localStorage` or desktop config file) remain open design details to be finalized before implementation.

---

## 2. Color Palette & Mathematical Contrast Verification

### 2.1 WCAG 2.2 Relative Luminance Formula
Relative luminance ($L$) is calculated as:
$$L = 0.2126 \cdot R + 0.7152 \cdot G + 0.0722 \cdot B$$
where for each sRGB color component $C \in \{R, G, B\}$:
$$C = \begin{cases} \frac{C_{\text{srgb}}}{12.92} & \text{if } C_{\text{srgb}} \le 0.04045 \\ \left(\frac{C_{\text{srgb}} + 0.055}{1.055}\right)^{2.4} & \text{if } C_{\text{srgb}} > 0.04045 \end{cases}$$
The contrast ratio between two colors with luminances $L_1$ (lighter) and $L_2$ (darker) is:
$$\text{Contrast Ratio} = \frac{L_1 + 0.05}{L_2 + 0.05} : 1$$

### 2.2 Light Application Appearance Palette Verification
Backing Surface Candidates:
- App Background: `#F8FAFC` ($L = 0.954$)
- Card / Paper Surface: `#FFFFFF` ($L = 1.000$)

| Token Role | Hex Code | Luminance ($L$) | Backing Surface | Contrast Ratio | WCAG 2.2 AA Status | Notes / Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`color-text-primary`** | `#0F172A` | $0.009$ | `#F8FAFC` | **17.06:1** | **PASS (AAA)** | Headings, titles, body text |
| **`color-text-primary`** | `#0F172A` | $0.009$ | `#FFFFFF` | **17.85:1** | **PASS (AAA)** | On white document paper |
| **`color-text-secondary`** | `#475569` | $0.089$ | `#F8FAFC` | **7.24:1** | **PASS (AAA)** | Subtitles, metadata, card snippets |
| **`color-text-secondary`** | `#475569` | $0.089$ | `#FFFFFF` | **7.58:1** | **PASS (AAA)** | Metadata on paper |
| **`color-text-muted`** | `#64748B` | $0.171$ | `#F8FAFC` | **4.55:1** | **PASS (AA - Narrow Margin)** | *Notice:* Narrow margin above 4.5:1 ($4.55:1$). Recommended for secondary placeholders or non-essential hints. For critical body text and essential metadata, `#475569` MUST be used. |
| **`color-text-muted`** | `#64748B` | $0.171$ | `#FFFFFF` | **4.76:1** | **PASS (AA)** | On pure white surface |
| **`color-action-primary`** | `#0F766E` | $0.142$ | `#F8FAFC` | **5.23:1** | **PASS (AA)** | Primary buttons, active tabs |
| **`color-action-text`** | `#FFFFFF` | $1.000$ | `#0F766E` | **5.47:1** | **PASS (AA)** | White text on primary button fill |
| **`color-border-subtle`** | `#E2E8F0` | $0.802$ | `#F8FAFC` | **1.18:1** | Decorative only | Non-interactive separators |
| **`color-border-focus`** | `#0F766E` | $0.142$ | `#F8FAFC` | **5.23:1** | **PASS (AA)** | Exceeds 3.0:1 UI component threshold |

### 2.3 Dark Application Appearance Palette Verification
Backing Surface Candidates:
- App Background: `#0B0F17` ($L = 0.005$)
- Card Surface: `#111827` ($L = 0.009$)

| Token Role | Hex Code | Luminance ($L$) | Backing Surface | Contrast Ratio | WCAG 2.2 AA Status | Notes / Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`color-text-primary`** | `#F8FAFC` | $0.954$ | `#0B0F17` | **18.33:1** | **PASS (AAA)** | Primary dark mode text |
| **`color-text-primary`** | `#F8FAFC` | $0.954$ | `#111827` | **16.96:1** | **PASS (AAA)** | Card primary text |
| **`color-text-secondary`** | `#94A3B8` | $0.360$ | `#111827` | **6.92:1** | **PASS (AA)** | Secondary dark mode metadata |
| **`color-text-muted (Defective)`** | `#64748B` | $0.171$ | `#111827` | **3.73:1** | **FAIL (AA)** | Fails 4.5:1 AA threshold. Must not be used for text. |
| **`color-text-muted (Corrected)`**| `#94A3B8` | $0.360$ | `#111827` | **6.92:1** | **PASS (AA)** | Corrected muted text token meeting WCAG AA. |
| **`color-accent-teal`** | `#5EEAD4` | $0.660$ | `#0B0F17` | **12.96:1** | **PASS (AAA)** | Accent text (AAA in this pairing); evaluate icons/focus rings under applicable non-text criteria |
| **`color-accent-teal`** | `#5EEAD4` | $0.660$ | `#111827` | **11.99:1** | **PASS (AAA)** | Text (AAA in this pairing); evaluate non-text outlines under applicable UI criteria |
| **Button Text Warning** | `#FFFFFF` | $1.000$ | `#5EEAD4` | **1.48:1** | **CRITICAL FAIL** | **MUST NOT USE:** White text on `#5EEAD4` fails contrast catastrophically. |
| **Button Text Fix** | `#0F172A` | $0.009$ | `#5EEAD4` | **12.07:1** | **PASS (AAA)** | Filled buttons using `#5EEAD4` background MUST use `#0F172A` dark text. |
| **`color-border-dark`** | `#374151` | $0.052$ | `#111827` | **1.72:1** | Decorative only | Card outline boundaries |
| **`color-focus-ring`** | `#5EEAD4` | $0.660$ | `#111827` | **11.99:1** | **PASS (non-text contrast ≥ 3:1)** | 2px focus ring indicator; assess change contrast and size separately under SC 2.4.13 |

### 2.4 Essential Interactive & Status State Contrast Verification

**Contrast-labeling rule:** `PASS (AAA)` applies only to text contrast meeting the relevant Level AAA text threshold. Focus-ring and other non-text UI indicators are reported against relevant non-text contrast and focus-indicator criteria, not labeled AAA merely because a color ratio exceeds 7:1. WCAG 2.2 SC 2.4.13 Focus Appearance is Level AAA and evaluates both indicator area and contrast change between focused and unfocused states; the adjacent-color contrast under SC 1.4.11 is a separate check. Reference: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html

The following 12 essential interactive and status states are mathematically verified across both Light and Dark themes against WCAG 2.2 Level AA requirements (normal text $\ge 4.5:1$, UI components/focus indicators $\ge 3.0:1$), with every contrast ratio calculated strictly from the exact foreground and background relative luminances on that row:

| State / Role | Foreground Hex | Foreground $L$ | Background Hex | Background $L$ | Contrast Ratio | WCAG 2.2 AA Target | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Light Success Banner** | `#065F46` | $0.087$ | `#ECFDF5` | $0.947$ | **7.29:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Light Warning Banner** | `#92400E` | $0.098$ | `#FFFBEB` | $0.963$ | **6.84:1** | $\ge 4.5:1$ (Text) | **PASS (AA)** |
| **Light Error Banner** | `#991B1B` | $0.076$ | `#FEF2F2` | $0.910$ | **7.60:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Dark Success Banner** | `#6EE7B7` | $0.639$ | `#064E3B` | $0.058$ | **6.38:1** | $\ge 4.5:1$ (Text) | **PASS (AA)** |
| **Dark Warning Banner** | `#FDE68A` | $0.793$ | `#78350F` | $0.066$ | **7.28:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Dark Error Banner** | `#FCA5A5` | $0.503$ | `#7F1D1D` | $0.055$ | **5.28:1** | $\ge 4.5:1$ (Text) | **PASS (AA)** |
| **Light Link Hover** | `#115E59` | $0.088$ | `#FFFFFF` | $1.000$ | **7.58:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Dark Link Hover** | `#2DD4BF` | $0.514$ | `#111827` | $0.009$ | **9.53:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Light Action Button Hover (Text on Fill)** | `#FFFFFF` | $1.000$ | `#115E59` | $0.088$ | **7.58:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Dark Action Button Hover (Text on Fill)** | `#0F172A` | $0.009$ | `#2DD4BF` | $0.514$ | **9.59:1** | $\ge 4.5:1$ (Text) | **PASS (AAA)** |
| **Light Focus Ring** | `#0F766E` | $0.142$ | `#F8FAFC` | $0.954$ | **5.23:1** | $\ge 3.0:1$ (non-text UI contrast) | **PASS (non-text contrast)** |
| **Dark Focus Ring** | `#5EEAD4` | $0.660$ | `#111827` | $0.009$ | **11.99:1** | $\ge 3.0:1$ (non-text UI contrast) | **PASS (non-text contrast)** |

---

## 3. Semantic Role Token Mapping

### 3.1 Global Theme Variable Matrix
```css
/* Light Appearance Tokens */
:root[data-theme='light'] {
  --color-bg-app: #f8fafc;
  --color-bg-surface: #ffffff;
  --color-bg-surface-elevated: #ffffff;
  --color-bg-subtle: #f1f5f9;
  
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-text-muted: #64748b;
  --color-text-link: #0f766e;
  --color-text-link-hover: #115e59;
  
  --color-action-primary: #0f766e;
  --color-action-primary-hover: #115e59;
  --color-action-primary-text: #ffffff;
  
  --color-border-subtle: #e2e8f0;
  --color-border-bold: #cbd5e1;
  --color-border-focus: #0f766e;
  
  --color-status-success-bg: #ecfdf5;
  --color-status-success-text: #065f46;
  --color-status-warning-bg: #fffbeb;
  --color-status-warning-text: #92400e;
  --color-status-error-bg: #fef2f2;
  --color-status-error-text: #991b1b;
}

/* Dark Appearance Tokens */
:root[data-theme='dark'] {
  --color-bg-app: #0b0f17;
  --color-bg-surface: #111827;
  --color-bg-surface-elevated: #1f2937;
  --color-bg-subtle: #1e293b;
  
  --color-text-primary: #f8fafc;
  --color-text-secondary: #94a3b8;
  --color-text-muted: #94a3b8; /* Corrected from #64748B to satisfy WCAG AA 4.5:1 */
  --color-text-link: #5eead4;
  --color-text-link-hover: #2dd4bf;
  
  --color-action-primary: #5eead4;
  --color-action-primary-hover: #2dd4bf;
  --color-action-primary-text: #0f172a; /* Dark text for contrast compliance */
  
  --color-border-subtle: #24324f;
  --color-border-bold: #374151;
  --color-border-focus: #5eead4;
  
  --color-status-success-bg: #064e3b;
  --color-status-success-text: #6ee7b7;
  --color-status-warning-bg: #78350f;
  --color-status-warning-text: #fde68a;
  --color-status-error-bg: #7f1d1d;
  --color-status-error-text: #fca5a5;
}

/* Document Paper Isolation Rule: Strictly Protected from Shell Dark Mode */
.document-sheet {
  background-color: #ffffff !important;
  color: #1e293b !important;
  border-color: #e2e8f0 !important;
}
.document-sheet h1,
.document-sheet h2,
.document-sheet h3,
.document-sheet h4,
.document-sheet h5,
.document-sheet h6 {
  color: #0f172a !important;
}
.document-sheet p,
.document-sheet li {
  color: #1e293b !important;
}
.document-sheet pre,
.document-sheet code {
  color: #0f172a !important;
  background-color: #f8fafc !important;
  border-color: #e2e8f0 !important;
}
```

---

## 4. Multilingual Typography System

### 4.1 Font Family Hierarchy & Fallback Stacks
```css
/* Primary Universal Sans-Serif Stack */
--font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Bengali', 'SolaimanLipi', 'Kalpurush', Helvetica, Arial, sans-serif;

/* Monospace & Code Block Stack */
--font-mono: 'SFMono-Regular', Consolas, 'Liberation Mono', 'JetBrains Mono', 'Fira Code', Menlo, Courier, monospace;

/* KaTeX Mathematics Font Stack (Loaded via katex.min.css) */
--font-math: 'KaTeX_Main', 'KaTeX_Math', 'KaTeX_AMS', serif;
```

### 4.2 Bengali Font Evaluation Matrix
| Candidate Font | License | HarfBuzz Shaping Support | Vowel Sign Reordering | Web / PDF Bundle Size | Notes & Compatibility |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Noto Sans Bengali** *(Recommended)* | SIL Open Font License 1.1 | **100% Verified** | Complete (`কি`, `কে`, `কৈ`, `কৃ`) | ~128 KB (Regular) | Full Google Fonts standard; zero conjunct clipping; flawless HarfBuzz support in Chromium and WebKit. |
| **Anek Bangla** | SIL Open Font License 1.1 | High | Complete | ~142 KB (Variable) | Modern display font; heavier vertical footprint; excellent for mobile titles. |
| **SolaimanLipi** | Custom Freeware / GNU GPL | High | Complete | ~110 KB | Legacy academic standard; excellent baseline alignment on Windows, but lack of official npm package. |
| **Kalpurush** | Custom Freeware / GPL | High | Complete | ~98 KB | Compact letterforms; older hinting; good secondary fallback. |

*Candidate Recommendation:* **Noto Sans Bengali** is the leading candidate font for cross-platform distribution due to its comprehensive HarfBuzz OpenType shaping tables and OFL 1.1 license permitting embedded software bundling. Final inclusion remains subject to physical device font rendering verification.

### 4.3 Typographic Scale
| Level | Font Size | Line Height | Font Weight | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Title** | $28$ px ($1.75$ rem) | $1.2$ ($34$ px) | $700$ (Bold) | $-0.025$ em | Document Sheet H1, Brand Title |
| **H2 Section** | $20$ px ($1.25$ rem) | $1.3$ ($26$ px) | $600$ (SemiBold) | $-0.02$ em | Section Headings, Modal Titles |
| **H3 Subhead** | $16$ px ($1.00$ rem) | $1.4$ ($22$ px) | $600$ (SemiBold) | $-0.01$ em | Card Titles, Glossary Terms |
| **Body / Paragraph** | $14$ px ($0.875$ rem)| $1.6$ ($22$ px) | $400$ (Regular) | $0.00$ em | Academic text, notes, descriptions |
| **Small / Meta** | $12$ px ($0.75$ rem) | $1.4$ ($17$ px) | $500$ (Medium) | $+0.01$ em | Badges, timestamps, word counts |
| **Code Monospace** | $13$ px ($0.8125$ rem)| $1.5$ ($20$ px) | $400$ (Regular) | $0.00$ em | Code blocks, inline code, URLs |

---

## 5. Spacing, Elevation & Corner Radii

### 5.1 4px / 8px Spacing Scale
- `space-1`: $4$ px (Micro spacing, chip gaps)
- `space-2`: $8$ px (Button element gaps, badge padding)
- `space-3`: $12$ px (Toolbar padding, list item gaps)
- `space-4`: $16$ px (Standard card padding, mobile margin)
- `space-6`: $24$ px (Section margins, desktop pane padding)
- `space-8`: $32$ px (Modal margins, document sheet gaps)

### 5.2 Corner Radii
- `radius-sm`: $6$ px (Tool buttons, tags, inline code)
- `radius-md`: $10$ px (Cards, inputs, mode tabs)
- `radius-lg`: $14$ px (Modals, quick capture palette)
- `radius-full`: $9999$ px (Status pills, avatar badges)

### 5.3 Elevation & Shadows
- `elevation-low`: `0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)` (Document cards, input fields)
- `elevation-mid`: `0 4px 6px -1px rgba(0, 0, 0, 0.10), 0 2px 4px -2px rgba(0, 0, 0, 0.05)` (Drawers, active toolbars)
- `elevation-high`: `0 12px 24px -4px rgba(0, 0, 0, 0.15), 0 4px 6px -2px rgba(0, 0, 0, 0.05)` (A4 paper sheet, Quick Capture palette, modals)

---

## 6. Touch Targets & Interaction Boundaries

### 6.1 Platform Touch-Target Standards
1. **Android:** Every interactive icon, button, and selectable row MUST measure at least **$48 \times 48$ dp**. Visual icons smaller than $48$ dp must use expanded touch-padding (`pointer-events` hit rect $\ge 48$ dp).
2. **iOS:** Every touch target MUST measure at least **$44 \times 44$ pt** conforming to Apple Human Interface Guidelines.
3. **Web / Desktop:** Conforms to WCAG 2.2 Success Criterion 2.5.8: Target Size Minimum $\ge 24 \times 24$ CSS px.

### 6.2 Focus Ring Specifications & WCAG Criteria
To target WCAG 2.2 AA Success Criterion 2.4.7 (Focus Visible) and SC 2.4.11 (Focus Not Obscured—Minimum), and to target the Level AAA criterion SC 2.4.13 (Focus Appearance) where its size/change-contrast requirements are met:
- Focus indicators MUST display a **$2$ px solid outline** with a **$2$ px offset** (`outline: 2px solid var(--color-border-focus); outline-offset: 2px;`).
- Focus indicators MUST NOT be suppressed via `outline: none` unless replaced by an equally prominent focus style.
- Modal dialogs and floating capture palettes MUST trap keyboard focus so focus is not obscured behind overlay surfaces.

### 6.3 Motion & Reduced-Motion Adaptations
All animations (modal entries, capture toast dismissals, drawer slides) MUST respect user motion preferences:
```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 7. Design System Acceptance Criteria (Open Review Checklist)

The following criteria define the required acceptance targets for implementation verification:

- [ ] All normal text color combinations achieve mathematically verified contrast $\ge 4.5:1$ (including Dark Mode muted `#94A3B8`).
- [ ] All interactive controls achieve contrast $\ge 3.0:1$.
- [ ] Critical accessibility rule enforced: `#5EEAD4` filled buttons in dark mode use `#0F172A` text.
- [ ] Document paper (`.document-sheet`) strictly isolated as white `#FFFFFF` with dark typography in all themes.
- [ ] Complete user-switchable Light and Dark themes supported with comprehensive UI test coverage across both themes (DEC-007 Option A).
- [ ] System default theme policy and preference persistence key resolved before handoff.
- [ ] Multilingual typography supports Noto Sans Bengali candidate with verified HarfBuzz Indic conjunct shaping.
- [ ] Mobile touch targets satisfy Android ($48 \times 48$ dp) and iOS ($44 \times 44$ pt) minimums.
- [ ] Visible 2px focus ring specified for all keyboard-navigable elements (WCAG 2.4.7, 2.4.13).
- [ ] `prefers-reduced-motion` overrides defined for all animated components.
