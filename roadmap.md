# Roadmap

## Repository presentation
- [x] Replace the original build brief with a concise English README and live app link.
- [x] Present the roadmap in English; keep required configuration files and existing commit history intact.

## Recent interface updates
- [x] Merge wash-up, skincare, and devices; remove music from personal time; keep aroma and candles in environment prompts without affecting plan duration.
- [x] Remove Tonight's mix; selected activities show color and finish times in the library, and completed activities are crossed out with recalculated times. Verified at a mobile viewport.
- [x] Remove the entire Before bed activity section while preserving existing local records. Verified that the section no longer appears.

## V1
- [x] Update the app brand; add soundscapes, reading sources and read-aloud, activity groups, and local history.
- [x] Add activity finish times, over-budget omission suggestions, and a compact completion list. The separate mix section was subsequently removed.
- [ ] Positive/reverse selection panel proposal — awaiting user confirmation; do not implement yet.

## V2 verification and follow-up
- [ ] Verify general parallel scheduling across overlap, overflow, no primary activity, reordering, and duration changes.
- [ ] Verify inline activity prompts: lighting/aroma after wash-up and moxa/massager/gua sha near skincare; deduplicate and exclude environment actions from duration.
- [ ] Verify the persistent eight-minute chanting activity and default parallel selection for newly added moxa and massager activities.
- [ ] Complete voice recording, browser transcription, editable original text/summary, appended recordings, and local extraction verification; explain privacy and costs.
- [ ] Verify temporary activities with editable name, duration, order, and parallel setting; do not add them to the permanent library.
- [ ] Verify manually lit flowers with voice/text creation, editing, and deletion.
- [ ] Verify the editable affirmation library, selection and read-aloud, and adding affirmations to tonight.
- [ ] Notion: keep the disconnected state and copy/export options; real authorization and deduplication require user configuration.
- [ ] Verify that the private Space link uses local user configuration.
- [ ] Complete mobile interaction regression and data-preservation checks. Do not publish changes without user review.

## Diary, AI responses, and books
- [ ] Diary processing: phase one uses a manual one-line trigger in LifeOS Project; automation comes later.
- [ ] Save multi-AI responses separately in Notion, using independent or LifeOS perspectives, linked to the same original diary and displayed together.
- [ ] Preserve full original recordings locally with playback and export first. If Notion upload fails or exceeds its size limit, retain local audio, warn the user, and allow text synchronization independently.
- [x] Daily reading: local EPUB/PDF text upload; show the day's portion on opening, splitting a chapter/section at about ten pages. PDFs without bookmarks fall back to pages. Same-day reopening retains the portion. Backup/restore, browsing, deletion, on-device original-language speech, reopening, daily advancement, and record preservation were verified with test books on mobile/desktop. Scans, DRM, images, and original layout are unsupported; phone speech still needs device testing.
- [ ] Notion book sources — blocked on real authorization and a relay; never simulate connected reading.
- [ ] Per-user Notion authorization — create a public authorization client so each user connects their own account. Explain setup in Chinese, including what creating the client means.
- [ ] Explain each authorization step using the user's screenshots: what to do, why it is needed, and what it affects. Do not continue until the user understands.