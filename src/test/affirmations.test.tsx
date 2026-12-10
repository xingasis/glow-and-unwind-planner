import { render, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Affirmations } from "@/components/evening/Affirmations";
import { affirmationBatch, DEFAULT_AFFIRMATIONS } from "@/lib/evening/journal";

afterEach(cleanup);

describe("affirmation records across languages", () => {
  it("returns six unique lines per batch, including the final batch, and cycles through the whole library", () => {
    const batches = [0, 1, 2].map((batch) => affirmationBatch(DEFAULT_AFFIRMATIONS, batch));
    for (const batch of batches) {
      expect(batch).toHaveLength(6);
      expect(new Set(batch.map((item) => item.id)).size).toBe(6);
    }
    expect(new Set(batches.flat().map((item) => item.id)).size).toBe(DEFAULT_AFFIRMATIONS.length);
    expect(affirmationBatch(DEFAULT_AFFIRMATIONS, 3)).toEqual(batches[0]);
    expect(affirmationBatch(DEFAULT_AFFIRMATIONS, 0).slice(0, 2).map((item) => item.id)).toEqual(["aff-6", "aff-4"]);
  });
  it("keeps shorter libraries intact without duplicating lines", () => {
    const short = DEFAULT_AFFIRMATIONS.slice(0, 3);
    expect(affirmationBatch(short, 4)).toEqual(short);
    expect(affirmationBatch([], 1)).toEqual([]);
  });
  it("changing the batch does not delete saved lines or clear selections", () => {
    const onChange = vi.fn();
    const onSelected = vi.fn();
    const view = render(<Affirmations lang="en" items={DEFAULT_AFFIRMATIONS} selected={["aff-6"]} planned={false} onChange={onChange} onSelected={onSelected} onAddActivity={vi.fn()} />);
    fireEvent.click(view.getByRole("button", { name: "换一批" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(onSelected).not.toHaveBeenCalled();
  });
  it("does not rewrite saved records or selection when language changes", () => {
    const onChange = vi.fn();
    const onSelected = vi.fn();
    const props = { items: DEFAULT_AFFIRMATIONS, selected: ["aff-1"], planned: false, onChange, onSelected, onAddActivity: vi.fn() };
    const view = render(<Affirmations {...props} lang="zh" />);
    view.rerender(<Affirmations {...props} lang="en" />);
    view.rerender(<Affirmations {...props} lang="zh" />);
    expect(onChange).not.toHaveBeenCalled();
    expect(onSelected).not.toHaveBeenCalled();
  });

  it("saves an English edit only to the edited record, keeping the other source records", () => {
    const onChange = vi.fn();
    const view = render(<Affirmations lang="en" items={DEFAULT_AFFIRMATIONS} selected={["aff-1"]} planned={false} onChange={onChange} onSelected={vi.fn()} onAddActivity={vi.fn()} />);
    const input = view.getAllByRole("textbox")[0];
    if (!input) throw new Error("Missing affirmation editor");
    fireEvent.change(input, { target: { value: "I am enough" } });
    expect(onChange).toHaveBeenCalledWith(DEFAULT_AFFIRMATIONS.map((item) => item.id === "aff-6" ? { ...item, text: "I am enough" } : item));
  });
});