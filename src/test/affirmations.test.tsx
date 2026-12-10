import { render, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Affirmations } from "@/components/evening/Affirmations";
import { DEFAULT_AFFIRMATIONS } from "@/lib/evening/journal";

afterEach(cleanup);

describe("affirmation records across languages", () => {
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
    expect(onChange).toHaveBeenCalledWith(DEFAULT_AFFIRMATIONS.map((item) => item.id === "aff-1" ? { ...item, text: "I am enough" } : item));
  });
});