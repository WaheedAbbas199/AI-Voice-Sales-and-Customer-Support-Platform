import { describe, expect, it } from "vitest";
import { fmtDur, fmtMoney, isUrdu, titleCase } from "@/lib/utils";

describe("utils", () => {
  it("formats durations as m:ss", () => { expect(fmtDur(0)).toBe("0:00"); expect(fmtDur(65)).toBe("1:05"); expect(fmtDur(600)).toBe("10:00"); });
  it("formats money with thousands separators", () => { expect(fmtMoney(124999)).toBe("PKR 124,999"); expect(fmtMoney(5, "USD")).toBe("USD 5"); });
  it("detects Urdu script", () => { expect(isUrdu("اس کی قیمت")).toBe(true); expect(isUrdu("price kya hai")).toBe(false); });
  it("title-cases snake_case", () => expect(titleCase("not_interested")).toBe("Not interested"));
});
