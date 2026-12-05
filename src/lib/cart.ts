import type { Tables } from "@/lib/database.types";

export type CartLine = {
  dish: Pick<Tables<"dishes">, "id" | "name" | "price" | "cost">;
  quantity: number;
};

/** TND has three decimals: work in whole millimes so sums never drift. */
export function toMillimes(amount: number) {
  return Math.round(amount * 1000);
}

/** Sum of quantity × unit price, rounded to the millime. */
export function lineTotal(quantity: number, unitPrice: number) {
  return (quantity * toMillimes(unitPrice)) / 1000;
}

/** The amount shown at the till before paying. */
export function cartTotal(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity * toMillimes(line.dish.price), 0) / 1000;
}

/** The order_items rows saved for a cart: the same prices the till showed. */
export function orderItemsFor(orderId: string, lines: CartLine[]) {
  return lines.map((line) => ({
    order_id: orderId,
    dish_id: line.dish.id,
    quantity: line.quantity,
    unit_price: toMillimes(line.dish.price) / 1000,
    unit_cost: toMillimes(line.dish.cost) / 1000,
  }));
}

/** Total of saved lines minus the order discount, as the views compute it. */
export function savedOrderTotal(items: { quantity: number; unit_price: number }[], discount = 0) {
  const millimes = items.reduce(
    (sum, item) => sum + item.quantity * toMillimes(item.unit_price),
    0,
  );
  return (millimes - toMillimes(discount)) / 1000;
}

/** The current dish rows read just before paying. */
export type FreshDish = Pick<Tables<"dishes">, "id" | "name" | "price" | "cost" | "active">;

/**
 * Rebuild the cart from the dishes as they are right now. `changed` is true when
 * a price moved or a dish was switched off, so the seller must check the total again.
 * Costs may change silently: they are not shown at the till.
 */
export function refreshCart(lines: CartLine[], fresh: FreshDish[]) {
  const byId = new Map(fresh.map((dish) => [dish.id, dish]));
  let changed = false;
  const next: CartLine[] = [];
  for (const line of lines) {
    const dish = byId.get(line.dish.id);
    if (!dish || !dish.active) {
      changed = true;
      continue;
    }
    if (toMillimes(dish.price) !== toMillimes(line.dish.price)) changed = true;
    next.push({
      dish: { id: dish.id, name: dish.name, price: dish.price, cost: dish.cost },
      quantity: line.quantity,
    });
  }
  return { lines: next, changed };
}

/** Thrown by checkout when prices changed since the cart was filled. */
export class CartChangedError extends Error {
  constructor(readonly lines: CartLine[]) {
    super("The cart changed: prices or products were updated.");
    this.name = "CartChangedError";
  }
}
