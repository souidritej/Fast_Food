import { describe, expect, it } from "vitest";
import { money, parsePrice, translate } from "@/lib/matbakh";

describe("Tunisian currency", () => {
  it("formats prices with exactly three decimal places and TND", () => {
    expect(money(12.5)).toBe("12,500 TND");
    expect(money(3)).toBe("3,000 TND");
  });

  it("accepts positive prices with at most three decimals", () => {
    expect(parsePrice("12.5")).toBe(12.5);
    expect(parsePrice("3,250")).toBe(3.25);
    expect(parsePrice("1.2345")).toBeNull();
    expect(parsePrice("0")).toBeNull();
    expect(parsePrice("abc")).toBeNull();
  });
});

describe("Matbakh languages", () => {
  it("supports French, English and Arabic navigation", () => {
    expect(translate("dashboard", "fr")).toBe("Tableau de bord");
    expect(translate("dashboard", "en")).toBe("Dashboard");
    expect(translate("dashboard", "ar")).toBe("لوحة القيادة");
  });

  it("shows the seller role as Serveur", () => {
    expect(translate("seller", "fr")).toBe("Serveur");
  });
});
