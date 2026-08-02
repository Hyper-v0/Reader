# 🎨 Design System & Visual Guidelines

This document specifies the design philosophy, color palette, typography, layout rules, and component patterns for the **Reader (Lokal Manhwa Reader)** application.

---

## 1. Design Philosophy

The visual interface follows a **Material 3-inspired Dark Atmosphere** tailored specifically for extended reading sessions.

### Core Principles:
1. **Content First**: UI chrome recedes into the background while reading; controls fade out or collapse automatically.
2. **Deep Slate/Zinc Neutrals**: Canvas backgrounds avoid pure black (`#000000`) in favor of rich, eye-friendly dark tones (`#090D16`, `#121316`, `#18181B`) with subtle saturation (<5%).
3. **High-Contrast Accents**: Vibrant orange (`#EA580C`) and amber gradients serve as active indicators and focus points.
4. **Ergonomic Touch Usability**: All interactive buttons maintain a minimum touch target of **44×44px** on mobile viewports.

---

## 2. Color Palette & Typography

### 2.1 Color Tokens

| Token Name | Hex Code / Tailwind Class | Application |
| :--- | :--- | :--- |
| **Canvas Dark** | `#090D16` / `bg-[#090d16]` | Main application background canvas |
| **Surface Dark** | `#18181B` / `bg-zinc-900` | Card containers, modals, drawers |
| **Surface Elevation** | `#1C1D1F` / `bg-[#1c1d1f]` | Floating Smart Panel, toolbars |
| **Primary Accent** | `#EA580C` / `text-orange-500` | Active buttons, progress bars, highlights |
| **Secondary Accent**| `#F59E0B` / `text-amber-500` | Status badges, rating indicators, warning states |
| **Destructive / Bin** | `#E11D48` / `text-rose-600` | Delete buttons, Recycle Bin counts |
| **Subtle Border** | `rgba(255,255,255,0.1)` / `border-zinc-800` | Divider lines and container borders |

### 2.2 UI Gradient Presets (Custom App Styler)
* **Google Rainbow**: `from-blue-500 via-rose-500 to-amber-400`
* **Sunset Glow**: `from-orange-500 via-amber-500 to-rose-500`
* **Frost Ice**: `from-cyan-400 via-blue-500 to-indigo-500`
* **Eternal Fire**: `from-red-600 via-orange-500 to-amber-400`
* **Cosmic Violet**: `from-purple-500 via-fuchsia-500 to-pink-500`

### 2.3 Typography System

* **Display Headings**: `Plus Jakarta Sans`, `Inter`, sans-serif (Bold / ExtraBold / 900)
* **Body Text**: `Inter`, system-ui, sans-serif (Medium / Regular, 14px–16px, line-height 1.5)
* **Data Metrics & Counters**: `JetBrains Mono`, `ui-monospace` (Bold monospace for page ratios, storage numbers, timer countdowns)

---

## 3. Key Component Design Patterns

### 3.1 Floating Smart Panel (Edge Dock)
* **Collapsed Handle**: Sits flush on either left or right screen edge.
* **Idle Auto-Dimming**: Automatically transitions to `opacity-30` after 3 seconds of inactivity to minimize reading distraction. Hover or touch restores `opacity-100`.
* **Drag & Snap**: Supports pointer drag-and-drop repositioning along the vertical axis with edge snapping.
* **Expanded Card**: Glassmorphism aesthetic (`backdrop-blur-2xl`, `bg-[#18181B]/95`, `border-zinc-700/80`).

```
+----------------------------------------+
| [=] SMART PANEL                  [ X ] |
+----------------------------------------+
|  [⚙️] Customize Appearance              |
|  [🗑️] Recycle Bin (3 items)            |
+----------------------------------------+
|        :: Drag to Move Panel ::        |
+----------------------------------------+
```

### 3.2 Library Manhwa Cards (`ManhwaCard.tsx`)
* **Corner Radius**: `rounded-2xl` outer container with mathematically scaled inner elements (`Inner Radius = Outer Radius - Padding`).
* **Cover Ratio**: Aspect ratio 2:3 for standard comic cover scaling.
* **Hover State**: Subtle scale transition (`group-hover:scale-105`) with ambient glow shadow (`shadow-[0_10px_25px_rgba(0,0,0,0.5)]`).
* **Status Badges**: Semi-transparent dark pill overlays (`bg-black/70 backdrop-blur-md`) positioned in top corners.

### 3.3 Modal Dialogs & Sheets
* **Overlay Backdrop**: Dark blur curtain (`bg-black/60 backdrop-blur-md`).
* **Entry Animations**: Framer Motion spring transition (`initial={{ opacity: 0, scale: 0.95 }}`, `animate={{ opacity: 1, scale: 1 }}`).
* **Closing Action**: Clear explicit close `(X)` button in header + click-outside backdrop listener.

---

## 4. Responsive & Density Modes

The Library supports 3 user-selectable grid density presets:
1. **Compact**: 3 columns (mobile) / 6 columns (desktop) with minimal padding for maximum screen capacity.
2. **Normal**: 2 columns (mobile) / 4 columns (desktop) — default balanced layout.
3. **Spacious**: 1 column (mobile) / 3 columns (desktop) with detailed metadata descriptions.
