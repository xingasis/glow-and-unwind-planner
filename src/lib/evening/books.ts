/** Plain-text book data stays in a separate versioned localStorage key. */
export const BOOKS_KEY = "lifeos-evening:books:v1";
export interface ReadingUnit {
  chapter: string;
  text: string;
  part: number;
  parts: number;
  firstPage: number | null;
  lastPage: number | null;
}
export interface LocalBook {
  id: string;
  title: string;
  format: "epub" | "pdf";
  units: ReadingUnit[];
  basis: "epub-sections" | "pdf-bookmarks" | "pdf-pages";
  blankPages: number;
  day: string;
  current: number;
}
export interface BookLibrary { v: 1; books: LocalBook[]; activeId: string; }

export function readingDay(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** One portion per new opening day, not one per missed day. */
export function openBook(book: LocalBook, day: string): LocalBook {
  if (day <= book.day) return book;
  return { ...book, day, current: Math.min(book.current + 1, book.units.length - 1) };
}

/** EPUBs have no stable pages: estimate 500 Han characters or 300 words/page. */
export function splitChapter(chapter: string, text: string): ReadingUnit[] {
  const tokens = text.match(/\p{Script=Han}|[^\s\p{Script=Han}]+|\s+/gu) ?? [];
  const chunks: string[] = [];
  let chunk = "";
  let pages = 0;
  for (const token of tokens) {
    const weight = /\p{Script=Han}/u.test(token) ? 1 / 500 : /[\p{L}\p{N}]/u.test(token) ? 1 / 300 : 0;
    if (pages + weight > 10 + 1e-8 && chunk.trim()) {
      chunks.push(chunk.trim()); chunk = ""; pages = 0;
    }
    chunk += token; pages += weight;
  }
  if (chunk.trim()) chunks.push(chunk.trim());
  return chunks.map((body, i) => ({ chapter, text: body, part: i + 1, parts: chunks.length, firstPage: null, lastPage: null }));
}

export function splitPdf(pages: string[], chapters: { title: string; start: number }[]): ReadingUnit[] {
  const valid = chapters.filter((c) => c.start >= 1 && c.start <= pages.length)
    .sort((a, b) => a.start - b.start).filter((c, i, list) => i === 0 || list[i - 1]?.start !== c.start);
  if (valid[0]?.start !== 1) valid.unshift({ title: "", start: 1 });
  const units: ReadingUnit[] = [];
  valid.forEach((c, i) => {
    const end = (valid[i + 1]?.start ?? pages.length + 1) - 1;
    const parts = Math.ceil((end - c.start + 1) / 10);
    for (let start = c.start, part = 1; start <= end; start += 10, part++) {
      const last = Math.min(start + 9, end);
      units.push({ chapter: c.title, text: pages.slice(start - 1, last).join("\n\n"), part, parts, firstPage: start, lastPage: last });
    }
  });
  return units;
}

export function validateLibrary(value: unknown): BookLibrary {
  if (!value || typeof value !== "object") throw new Error("书籍备份格式无效");
  const v = value as Partial<BookLibrary>;
  if (v.v !== 1 || !Array.isArray(v.books) || typeof v.activeId !== "string") throw new Error("书籍备份格式无效");
  const ids = new Set<string>();
  for (const b of v.books) {
    if (!b || typeof b.id !== "string" || ids.has(b.id) || typeof b.title !== "string" || !["epub", "pdf"].includes(b.format)
      || !["epub-sections", "pdf-bookmarks", "pdf-pages"].includes(b.basis) || !Number.isInteger(b.blankPages) || b.blankPages < 0
      || typeof b.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.day) || !Number.isInteger(b.current)
      || !Array.isArray(b.units) || !b.units.length || b.current < 0 || b.current >= b.units.length) throw new Error("书籍备份格式无效");
    ids.add(b.id);
    for (const u of b.units) {
      if (!u || typeof u.chapter !== "string" || typeof u.text !== "string" || !Number.isInteger(u.part) || !Number.isInteger(u.parts)
        || u.part < 1 || u.parts < u.part || !(u.firstPage === null || (Number.isInteger(u.firstPage) && u.firstPage > 0))
        || !(u.lastPage === null || (Number.isInteger(u.lastPage) && u.lastPage >= (u.firstPage ?? 1)))) throw new Error("书籍备份格式无效");
    }
  }
  if (v.books.length && !ids.has(v.activeId)) throw new Error("书籍备份格式无效");
  return { v: 1, books: v.books, activeId: v.activeId };
}

export function mergeLibrary(existing: BookLibrary, incoming: BookLibrary): BookLibrary {
  const ids = new Set(existing.books.map((b) => b.id));
  const books = [...existing.books, ...incoming.books.filter((b) => !ids.has(b.id))];
  return { v: 1, books, activeId: existing.activeId || incoming.activeId };
}