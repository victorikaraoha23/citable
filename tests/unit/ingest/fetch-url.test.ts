import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createPinnedLookup } from "@/lib/ingest/fetch-url";

describe("pinned DNS lookup callback", () => {
  it("returns an address array when Node requests all DNS results", () => {
    const lookup = createPinnedLookup({ address: "93.184.216.34", family: 4 });
    const callback = vi.fn();
    lookup("example.com", { all: true }, callback);
    expect(callback).toHaveBeenCalledWith(null, [{ address: "93.184.216.34", family: 4 }]);
  });

  it("returns scalar address and family for the default Node lookup overload", () => {
    const lookup = createPinnedLookup({ address: "93.184.216.34", family: 4 });
    const callback = vi.fn();
    lookup("example.com", {}, callback);
    expect(callback).toHaveBeenCalledWith(null, "93.184.216.34", 4);
  });
});
