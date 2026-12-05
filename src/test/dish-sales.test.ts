import { describe, expect, it } from "vitest";
import { sumDishSales } from "@/lib/dish-sales";

const row = (day: string, dish_id: string, sold: number, revenue: number, profit: number) => ({
  day,
  dish_id,
  name: dish_id,
  price: 1,
  sold,
  revenue,
  profit,
});

describe("sumDishSales", () => {
  it("adds daily v_dish_sales rows per dish, to the millime", () => {
    const totals = sumDishSales([
      row("2026-12-01", "brik", 2, 0.1, 0.05),
      row("2026-12-02", "brik", 1, 0.2, 0.1),
      row("2026-12-02", "couscous", 3, 73.5, 50.1),
    ]);
    expect(totals).toHaveLength(2);
    const brik = totals.find((d) => d.dish_id === "brik");
    expect(brik).toMatchObject({ sold: 3, revenue: 0.3, profit: 0.15 });
  });

  it("returns nothing when there are no sales", () => {
    expect(sumDishSales([])).toEqual([]);
  });
});
