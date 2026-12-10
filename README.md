# Grow at ease

A calm, mobile-first evening planner for making time for yourself.

**[Open the app](https://glow-and-unwind-planner.lovable.app)**

## What you can do

- Plan your evening in the activity library, with estimated finish times that update as you select and complete activities.
- Make space for meditation, self-care, reading, and personal time.
- Choose synthesized soundscapes and listen to affirmations.
- Write a journal, recognize small achievements, and keep local records.
- Upload an EPUB or text-based PDF and read a daily chapter-sized portion, splitting longer sections.
- Switch between English and Chinese. English is the first-visit default.

## Privacy and availability

Personal records and extracted book text are stored locally in your browser. Export important records before clearing browser data or changing devices.

Notion authorization and synchronization are not connected yet. Voice recording, speech recognition, and read-aloud availability depend on your browser and device; speech recognition may use your browser provider's services. Scanned or DRM-protected books are not supported. The app includes an install manifest, but does not provide a complete offline app shell.

## Development

Built with React, TypeScript, TanStack Start, Tailwind CSS, and Vite. Use [Bun](https://bun.sh) to install dependencies and run the project:

```sh
bun install
bun run dev
```

Run tests:

```sh
bun run test --maxWorkers=2
```

## Repository guide

| Location | Contents |
| --- | --- |
| `src/components/evening/` | Evening planner and its views |
| `src/lib/evening/` | Scheduling, local storage, books, sound, and language logic |
| `src/routes/` | App route and shared document layout |
| `src/test/` | Automated tests |
| `public/` | App icons and install manifest |
| `roadmap.md` | Delivery status and remaining work |
| `AGENTS.md` | Contributor and project implementation rules |

Root configuration files are required by the development tools. `.lovable/` contains Lovable project configuration.