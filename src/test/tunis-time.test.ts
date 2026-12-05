import { describe, expect, it } from "vitest";
import { tunisDateRange } from "@/lib/tunis-time";

describe("tunisDateRange", () => {
  it("uses Africa/Tunis midnight boundaries and includes the end date", () => {
    expect(tunisDateRange("2026-12-01", "2026-12-02")).toEqual({
      start: "2026-11-30T23:00:00.000Z",
      endExclusive: "2026-12-02T23:00:00.000Z",
    });
  });

  it("rejects malformed or reversed ranges", () => {
    expect(() => tunisDateRange("2026-12-02", "2026-12-01")).toThrow(
      "A valid inclusive date range is required.",
    );
    expect(() => tunisDateRange("invalid", "2026-12-02")).toThrow(
      "A valid inclusive date range is required.",
    );
  });
});
