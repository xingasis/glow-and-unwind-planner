import { describe, expect, it } from "vitest";
import { mergeLibrary, openBook, readingDay, splitChapter, splitPdf, validateLibrary, type LocalBook } from "@/lib/evening/books";

const book = (): LocalBook => ({ id: "a", title: "Book", format: "epub", basis: "epub-sections", blankPages: 0, day: "2026-12-05", current: 0,
  units: [...splitChapter("One", "first"), ...splitChapter("Two", "second"), ...splitChapter("Three", "third")] });

describe("daily books", () => {
  it("keeps Chinese paragraph breaks in the extracted text", () => {
    const text = "第一段。\n\n第二段。";
    expect(splitChapter("正文", text)[0]?.text).toBe(text);
  });
  it("keeps a short chapter as one portion without merging the next chapter", () => {
    expect(splitChapter("One", "one chapter")).toHaveLength(1);
    expect(book().units.map((u) => u.chapter)).toEqual(["One", "Two", "Three"]);
  });
  it("splits a long English chapter at about ten pages (3000 words)", () => {
    const units = splitChapter("Long", "word ".repeat(6001));
    expect(units).toHaveLength(3);
    expect(units[0]?.text.split(/\s+/)).toHaveLength(3000);
    expect(units.map((u) => u.part)).toEqual([1, 2, 3]);
  });
  it("splits a long Chinese chapter at about ten pages (5000 Han characters)", () => {
    const units = splitChapter("长章", "书".repeat(5001));
    expect(units).toHaveLength(2);
    expect(units[0]?.text.length).toBe(5000);
    expect(units.map((u) => u.text).join("")).toBe("书".repeat(5001));
  });
  it("uses at most ten actual PDF pages and preserves short chapter boundaries", () => {
    const pages = Array.from({ length: 24 }, (_, i) => `Page ${i + 1}`);
    const units = splitPdf(pages, [{ title: "One", start: 1 }, { title: "Two", start: 13 }]);
    expect(units.map((u) => [u.firstPage, u.lastPage])).toEqual([[1, 10], [11, 12], [13, 22], [23, 24]]);
    expect(units.map((u) => u.chapter)).toEqual(["One", "One", "Two", "Two"]);
  });
  it("falls back to ten pages when a PDF has no chapter bookmarks", () => {
    expect(splitPdf(Array.from({ length: 21 }, () => "text"), []).map((u) => u.lastPage)).toEqual([10, 20, 21]);
  });
  it("does not advance again when reopened on the same day", () => {
    expect(openBook(book(), "2026-12-05").current).toBe(0);
    expect(openBook(openBook(book(), "2026-12-06"), "2026-12-06").current).toBe(1);
  });
  it("advances one portion on the next opening day, never catches up missed days", () => {
    expect(openBook(book(), "2026-12-10").current).toBe(1);
    expect(readingDay(new Date(2026, 11, 5, 0, 1))).toBe("2026-12-05");
  });
  it("stops at the last portion and ignores a backwards clock", () => {
    expect(openBook({ ...book(), current: 2 }, "2026-12-06").current).toBe(2);
    expect(openBook(book(), "2026-12-04").current).toBe(0);
  });
  it("restores backups without overwriting an existing book's progress", () => {
    const existing = { v: 1 as const, books: [book()], activeId: "a" };
    const imported = validateLibrary(JSON.parse(JSON.stringify({ ...existing, books: [{ ...book(), current: 2 }] })));
    expect(mergeLibrary(existing, imported).books).toHaveLength(1);
    expect(mergeLibrary(existing, imported).books[0]?.current).toBe(0);
    expect(() => validateLibrary({ ...existing, books: [{ ...book(), current: 99 }] })).toThrow();
  });
});