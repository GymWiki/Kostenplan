import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimit, teVeelVerzoeken } from "./rate-limit";

describe("teVeelVerzoeken", () => {
  beforeEach(() => resetRateLimit());
  it("laat het maximum door en blokkeert daarna binnen het venster", () => {
    for (let i = 0; i < 3; i++) expect(teVeelVerzoeken("ip1", 3, 1000, 1000 + i)).toBe(false);
    expect(teVeelVerzoeken("ip1", 3, 1000, 1500)).toBe(true);
    expect(teVeelVerzoeken("ip2", 3, 1000, 1500)).toBe(false);
  });
  it("laat weer toe nadat het venster is verlopen", () => {
    for (let i = 0; i < 3; i++) teVeelVerzoeken("ip1", 3, 1000, 1000);
    expect(teVeelVerzoeken("ip1", 3, 1000, 2500)).toBe(false);
  });
});
