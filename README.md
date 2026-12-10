# Nocturne

A focused monochrome daily task planner and detail editor for managing today's checklist, notes, reminders, and subtasks.

## Features

- **Today Checklist (`Today — Nocturne`)**:
  - Live completion counter and animated daily progress bar.
  - Quick-add input for creating new tasks with timestamps.
  - Interactive status filtering (**All**, **Active**, **Completed**) and one-click **Clear completed**.
  - One-tap completion toggles directly from the checklist.
- **Task Detail & Editor (`Task Detail & Editor — Nocturne`)**:
  - Edit task titles and free-form notes.
  - Toggle completion status with synchronized active/completed state indicators.
  - Set, adjust, or remove same-day reminder times (`HH:MM`) via quick presets or custom time input.
  - Manage per-task subtasks (add, complete, and remove up to 30 subtasks per task).
  - Safe two-step task deletion and save confirmation banner.
- **Local & Cloud Sync**:
  - Works immediately out of the box in local guest mode (`localStorage` persistence).
  - Optional Google Sign-In via Firebase Authentication to sync tasks in real time with Cloud Firestore across sessions and devices.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Typography**: Mona Sans (display/headlines), Commissioner (UI/body), Fragment Mono (timestamps & tabular counters), Material Symbols Outlined (icons)
- **Backend / Persistence**: Firebase Authentication (Google Sign-In) & Cloud Firestore with schema-validated security rules (`firestore.rules` & `firebase-blueprint.json`)

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
3. Run TypeScript type-checking:
   ```bash
   npm run lint
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Project Structure

- `src/components/TaskListView.tsx` — Main daily checklist view, progress bar, quick-add form, and filters.
- `src/components/TaskDetailView.tsx` — Task editor view for notes, reminders, subtasks, and deletion.
- `src/hooks/useTasks.ts` — State management and persistence layer supporting both local storage and real-time Firestore sync.
- `src/firebase.ts` — Firebase app, Auth, and Firestore initialization with structured error handling.
- `src/types.ts` — Shared TypeScript interfaces and synchronized payload validation constraints.
- `firebase-blueprint.json` — Firestore data schema blueprint.
- `firestore.rules` — Owner-scoped, schema-enforced Firestore security rules.

## Security Notes

Firestore access in `firestore.rules` is strictly scoped to authenticated, email-verified owners (`ownerId == request.auth.uid`) with field-level schema, length, and server-timestamp validation. Review and customize the rules before deploying broadly to production.
