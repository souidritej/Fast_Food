import { describe, expect, it } from "vitest";
import { cartTotal, orderItemsFor, refreshCart, savedOrderTotal, type CartLine } from "@/lib/cart";
import { money } from "@/lib/matbakh";

const dish = (id: string, price: number, cost = 0): CartLine["dish"] => ({
  id,
  name: id,
  price,
  cost,
});

describe("till totals", () => {
  it("adds TND amounts to the millime without floating-point drift", () => {
    const lines: CartLine[] = [
      { dish: dish("a", 0.1), quantity: 3 },
      { dish: dish("b", 0.2), quantity: 1 },
    ];
    expect(cartTotal(lines)).toBe(0.5);
    expect(money(cartTotal(lines))).toBe("0,500 TND");
  });

  it("saves order lines whose total equals the amount shown at the till", () => {
    const lines: CartLine[] = [
      { dish: dish("couscous", 24.5, 7.8), quantity: 2 },
      { dish: dish("the", 3.25, 0.6), quantity: 3 },
      { dish: dish("brik", 6.125, 1.7), quantity: 1 },
    ];
    const items = orderItemsFor("order-1", lines);
    expect(items).toHaveLength(3);
    expect(items.every((item) => item.order_id === "order-1")).toBe(true);
    expect(savedOrderTotal(items)).toBe(cartTotal(lines));
    expect(money(savedOrderTotal(items))).toBe("64,875 TND");
  });

  it("subtracts the order discount like the sales views", () => {
    expect(savedOrderTotal([{ quantity: 2, unit_price: 10 }], 1.5)).toBe(18.5);
  });
});

describe("paying uses the dish as it is now", () => {
  const line = (id: string, price: number, cost = 0): CartLine => ({
    dish: dish(id, price, cost),
    quantity: 2,
  });
  const fresh = (id: string, price: number, cost: number, active = true) => ({
    id,
    name: id,
    price,
    cost,
    active,
  });

  it("takes the current cost silently when the price is unchanged", () => {
    const result = refreshCart([line("brik", 6.125, 1)], [fresh("brik", 6.125, 1.7)]);
    expect(result.changed).toBe(false);
    expect(orderItemsFor("o", result.lines)[0]).toMatchObject({
      unit_price: 6.125,
      unit_cost: 1.7,
    });
  });

  it("flags a price change or a dish switched off", () => {
    expect(refreshCart([line("brik", 6)], [fresh("brik", 6.5, 1)])).toMatchObject({
      changed: true,
    });
    const off = refreshCart(
      [line("brik", 6), line("the", 3)],
      [fresh("brik", 6, 1, false), fresh("the", 3, 0.5)],
    );
    expect(off.changed).toBe(true);
    expect(off.lines.map((l) => l.dish.id)).toEqual(["the"]);
  });
});
