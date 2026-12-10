import { afterEach, describe, expect, it, vi } from "vitest";
import { LANG_KEY, loadLang } from "@/lib/evening/i18n";

afterEach(() => { localStorage.removeItem(LANG_KEY); vi.restoreAllMocks(); });

describe("language preference", () => {
  it("defaults to English on the first visit", () => {
    localStorage.removeItem(LANG_KEY);
    expect(loadLang()).toBe("en");
  });
  it("keeps a previously selected Chinese preference", () => {
    localStorage.setItem(LANG_KEY, "zh");
    expect(loadLang()).toBe("zh");
  });
  it("keeps a previously selected English preference", () => {
    localStorage.setItem(LANG_KEY, "en");
    expect(loadLang()).toBe("en");
  });
  it("uses English if device storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked storage"); });
    expect(loadLang()).toBe("en");
  });
});