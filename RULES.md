# 📜 Engineering Rules & Codebase Conventions

This document defines the strict engineering guidelines, development standards, and code quality rules for contributors working on the **Reader (Lokal Manhwa Reader)** codebase.

---

## 1. Non-Negotiable Core Directives

### 1.1 Offline-First Integrity
* **No Mandatory Cloud Dependencies**: Core comic import, reading, tag filtering, recycling, and ZIP export features MUST operate 100% offline without requiring internet access.
* **Local Storage First**: All state persistence must target IndexedDB (`src/lib/db.ts`) or Web Storage (`src/utils/storage.ts`).

### 1.2 Memory Protection & Resource Revocation
* **Mandatory Object URL Cleanup**: Any invocation of `URL.createObjectURL(blob)` MUST be accompanied by a cleanup phase (`URL.revokeObjectURL(url)`) when the component unmounts or image source updates.
* **Image Lazy Loading**: Render images using Intersection Observer or native `loading="lazy"` to prevent canvas memory overflow during vertical strip scrolling.

### 1.3 Data Safety & Soft Delete
* **Recycle Bin Precedence**: Deleting a comic title from the main library MUST perform a soft delete (`isRecycled: true`) with a minimum 5-second undo toast before moving to the Recycle Bin.
* **Permanent Delete Safeguard**: Permanent deletion from IndexedDB requires explicit user confirmation via an overlay modal dialog.

---

## 2. Codebase Organization & Module Rules

### 2.1 Feature-Based Modularization
* **Domain Isolation**: Code specific to a domain must reside in `src/features/<feature_name>/` (e.g., `features/library/`, `features/reader/`).
* **Shared Components**: Only universally reusable UI elements (icons, tooltips, generic image displayers) belong in `src/components/`.
* **Centralized Types**: All domain interfaces, models, and enums MUST be declared or re-exported from `src/types.ts`.

### 2.2 Storage & Defensive Coding
* **Defensive Web Storage**: Do NOT access `localStorage` directly in component bodies. Always use `safeLocalStorage` or `safeJsonParse` from `src/utils/storage.ts` to prevent crashes in sandboxed WebViews.
* **Non-Blocking Async Batches**: Long operations (such as page reordering or ZIP parsing) MUST run asynchronously with progress callback hooks (`setParsingProgress`) to keep the main thread UI responsive.

---

## 3. TypeScript & Code Style Standards

### 3.1 Strict Typing Guidelines
* **No Implicit `any`**: Explicitly type function parameters, hook returns, and event handlers.
* **Named Exports**: Prefer named exports (`export function ComponentName()`) over default exports for consistent auto-imports.
* **Top-Level Imports**: Place all module imports at the top of files.

### 3.2 Internationalization (i18n)
* **Multi-Language Parity**: Any new UI string or user-facing notification MUST be added to `src/lib/translations.ts` in both **Indonesian (`id`)** and **English (`en`)**.

```typescript
// Example Translation Structure in src/lib/translations.ts
export const translations = {
  id: {
    smartPanelTitle: 'Panel Pintar',
    recycleBinTitle: 'Tempat Sampah',
  },
  en: {
    smartPanelTitle: 'Smart Panel',
    recycleBinTitle: 'Recycle Bin',
  },
};
```

---

## 4. Component & UI Interaction Guidelines

* **Touch Targets**: All clickable icons, buttons, and list triggers MUST be at least **44×44px** on mobile viewports.
* **Gesture Boundaries**: Pinch-to-zoom handlers in `PinchZoom.tsx` must constrain zoom scale between **1.0x and 5.0x** with viewport edge panning boundaries.
* **No Native Browser Dialogs**: NEVER use `window.alert`, `window.confirm`, or `window.prompt` as they block WebViews and iFrames. Use custom React modal overlays instead.
