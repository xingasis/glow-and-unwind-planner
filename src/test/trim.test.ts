import { describe, expect, it } from "vitest";
import { suggestDrops } from "@/lib/evening/trim";

const plan = [
  { id: "shower", minutes: 15, parallel: false },
  { id: "oil", minutes: 10, parallel: false },
  { id: "massager", minutes: 15, parallel: true },
  { id: "book", minutes: 15, parallel: false },
];

describe("suggestDrops", () => {
  it("suggests nothing when within bedtime", () => expect(suggestDrops(plan, 0)).toEqual([]));
  it("drops the gentlest item first", () => expect(suggestDrops(plan, 8)).toEqual(["oil"]));
  it("adds items until the overrun is covered, skipping parallel ones", () =>
    expect(suggestDrops(plan, 20)).toEqual(["oil", "book"]));
  it("never suggests items already done", () => expect(suggestDrops(plan, 8, ["oil"])).toEqual(["book"]));
});
