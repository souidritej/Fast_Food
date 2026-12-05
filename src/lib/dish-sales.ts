import type { Views } from "@/lib/database.types";
import { toMillimes } from "@/lib/cart";

/** Totals for one dish over a period. */
export type DishTotal = {
  dish_id: string;
  name: string;
  price: number;
  sold: number;
  revenue: number;
  profit: number;
};

/**
 * v_dish_sales has one row per day and dish: add them up per dish for the chosen
 * period. Money is summed in whole millimes so totals keep exactly 3 decimals.
 */
export function sumDishSales(rows: Views<"v_dish_sales">[]): DishTotal[] {
  const byDish = new Map<string, DishTotal & { revenueM: number; profitM: number }>();
  for (const row of rows) {
    const entry = byDish.get(row.dish_id) ?? {
      dish_id: row.dish_id,
      name: row.name,
      price: row.price,
      sold: 0,
      revenue: 0,
      profit: 0,
      revenueM: 0,
      profitM: 0,
    };
    entry.sold += row.sold ?? 0;
    entry.revenueM += toMillimes(row.revenue ?? 0);
    entry.profitM += toMillimes(row.profit ?? 0);
    byDish.set(row.dish_id, entry);
  }
  return [...byDish.values()].map(({ revenueM, profitM, ...dish }) => ({
    ...dish,
    revenue: revenueM / 1000,
    profit: profitM / 1000,
  }));
}
