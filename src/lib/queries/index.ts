import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import type { Database, PaymentMethod, Tables, Views } from "@/lib/database.types";
import { tunisDateRange, tunisToday } from "@/lib/tunis-time";
import {
  CartChangedError,
  orderItemsFor,
  refreshCart,
  savedOrderTotal,
  type CartLine,
} from "@/lib/cart";
import { sumDishSales, type DishTotal } from "@/lib/dish-sales";
import { withFunctionMessage } from "@/lib/errors";
import { useMatbakh } from "@/components/matbakh/hooks";

export type { CartLine, DishTotal };

export type DateRange = { from: string; to: string };

export type RevenueDayRow = Views<"v_revenue_day">;
export type RevenueWeekRow = Views<"v_revenue_week">;
export type RevenueMonthRow = Views<"v_revenue_month">;
export type SalesByHourRow = Views<"v_sales_by_hour">;
export type SellerSalesRow = Views<"v_seller_sales">;
export type SalesByPaymentRow = Views<"v_sales_by_payment">;
export type SellerProfile = Tables<"profiles">;
export type Dish = Tables<"dishes">;

/**
 * Queries only run once the Supabase session is restored and the signed-in
 * user's profile is loaded, so no request goes out without a token (no 401).
 * The user id is part of every query key, so one account never sees another's cache.
 */
function useSession() {
  const { user, profile, authLoading } = useMatbakh();
  const userId = !authLoading && user && profile ? user.id : null;
  return { enabled: userId !== null, userId };
}

type ViewName = keyof Database["public"]["Views"];

/**
 * Rows of a view whose date column falls in the range (inclusive). The view name
 * and the date column are checked against database.types.ts, so only real
 * columns (day, week, month) can be used.
 */
async function readRange<V extends ViewName>(
  view: V,
  column: keyof Views<V> & string,
  range: DateRange,
  columns = "*",
): Promise<Views<V>[]> {
  // supabase-js cannot narrow a generic view name; the result type is restored below.
  const client = getSupabaseClient() as unknown as SupabaseClient;
  const { data, error } = await client
    .from(view)
    .select(columns)
    .gte(column, range.from)
    .lte(column, range.to)
    .order(column);
  if (error) throw error;
  return (data ?? []) as unknown as Views<V>[];
}

function useRangeQuery<V extends ViewName>(
  key: string,
  view: V,
  column: keyof Views<V> & string,
  range: DateRange,
) {
  const { enabled, userId } = useSession();
  return useQuery({
    queryKey: [key, userId, range],
    enabled,
    queryFn: () => readRange(view, column, range),
  });
}

export const useRevenueDay = (range: DateRange) =>
  useRangeQuery("revenue-day", "v_revenue_day", "day", range);

export const useRevenueWeek = (range: DateRange) =>
  useRangeQuery("revenue-week", "v_revenue_week", "week", range);

export const useRevenueMonth = (range: DateRange) =>
  useRangeQuery("revenue-month", "v_revenue_month", "month", range);

export const useSalesByHour = (range: DateRange) =>
  useRangeQuery("sales-by-hour", "v_sales_by_hour", "day", range);

export const useSellerSales = (range: DateRange) =>
  useRangeQuery("seller-sales", "v_seller_sales", "day", range);

export const useSalesByPayment = (range: DateRange) =>
  useRangeQuery("sales-by-payment", "v_sales_by_payment", "day", range);

/** Sold, revenue and profit per dish over the range: daily rows summed in the app. */
export function useDishSales(range: DateRange) {
  const { enabled, userId } = useSession();
  return useQuery({
    queryKey: ["dish-sales", userId, range],
    enabled,
    queryFn: async () =>
      sumDishSales(
        await readRange(
          "v_dish_sales",
          "day",
          range,
          "day, dish_id, name, price, sold, revenue, profit",
        ),
      ),
  });
}

/** Every query key that holds sales figures, for the refresh button. */
export const salesQueryKeys = [
  "revenue-day",
  "revenue-week",
  "revenue-month",
  "sales-by-hour",
  "seller-sales",
  "sales-by-payment",
  "dish-sales",
  "my-orders",
] as const;

/** Refetch every sales figure (the refresh button). */
export function useRefreshSales() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of salesQueryKeys) void queryClient.invalidateQueries({ queryKey: [key] });
  };
}

// ---------- Products (table dishes) ----------

export function useDishes(includeInactive = false) {
  const { enabled, userId } = useSession();
  return useQuery({
    queryKey: ["dishes", userId, includeInactive],
    enabled,
    queryFn: async () => {
      let query = getSupabaseClient()
        .from("dishes")
        .select("id, name, name_ar, price, cost, active")
        .order("name");
      if (!includeInactive) query = query.eq("active", true);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveDish() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dish: {
      id?: string | undefined;
      name?: string;
      price?: number;
      active?: boolean;
    }) => {
      const client = getSupabaseClient();
      const { id, ...values } = dish;
      if (id) {
        const { error } = await client.from("dishes").update(values).eq("id", id);
        if (error) throw error;
      } else {
        if (!values.name || values.price === undefined)
          throw new Error("Name and price are required.");
        const { error } = await client
          .from("dishes")
          .insert({ ...values, name: values.name, price: values.price });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dishes"] }),
  });
}

// ---------- Team (profiles with role seller) ----------

export function useSellers() {
  const { enabled, userId } = useSession();
  return useQuery({
    queryKey: ["sellers", userId],
    enabled,
    queryFn: async () => {
      const { data, error } = await getSupabaseClient()
        .from("profiles")
        .select("*")
        .eq("role", "seller")
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useSetSellerActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await getSupabaseClient()
        .from("profiles")
        .update({ active })
        .eq("id", id)
        .eq("role", "seller");
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sellers"] }),
  });
}

/** Only sellers can be created; the edge function sets the role. */
export function useCreateSeller() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (seller: { full_name: string; email: string; password: string }) => {
      const { data, error } = await getSupabaseClient().functions.invoke("create-seller", {
        body: seller,
      });
      if (error) throw await withFunctionMessage(error);
      return data as unknown;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sellers"] }),
  });
}

// ---------- Till ----------

/**
 * Insert one order, then its lines. unit_price and unit_cost are read from dishes
 * at the moment of paying; if a price changed (or a dish was switched off) since
 * the cart was filled, nothing is saved and CartChangedError carries the new cart.
 */
export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ lines, payment }: { lines: CartLine[]; payment: PaymentMethod }) => {
      if (!lines.length) throw new Error("The cart is empty.");
      const client = getSupabaseClient();
      const { data: fresh, error: dishesError } = await client
        .from("dishes")
        .select("id, name, price, cost, active")
        .in(
          "id",
          lines.map((line) => line.dish.id),
        );
      if (dishesError) throw dishesError;
      const current = refreshCart(lines, fresh);
      if (current.changed) throw new CartChangedError(current.lines);

      const { data: order, error } = await client
        .from("orders")
        .insert({ payment_method: payment, status: "paid" })
        .select("id")
        .single();
      if (error) throw error;
      const { error: itemsError } = await client
        .from("order_items")
        .insert(orderItemsFor(order.id, current.lines));
      if (itemsError) {
        // Do not leave a paid order without lines behind.
        await client.from("orders").update({ status: "cancelled" }).eq("id", order.id);
        throw itemsError;
      }
    },
    onSuccess: () => {
      for (const key of salesQueryKeys) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

/** The signed-in seller's paid orders for today (RLS limits orders to their own). */
export function useMyOrdersToday() {
  const { enabled, userId } = useSession();
  return useQuery({
    queryKey: ["my-orders", userId],
    enabled,
    queryFn: async () => {
      if (!userId) throw new Error("Not signed in.");
      const today = tunisToday();
      const { start, endExclusive } = tunisDateRange(today, today);
      const { data, error } = await getSupabaseClient()
        .from("orders")
        .select("id, created_at, payment_method, discount, order_items(quantity, unit_price)")
        .eq("seller_id", userId)
        .eq("status", "paid")
        .gte("created_at", start)
        .lt("created_at", endExclusive)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((order) => ({
        id: order.id,
        created_at: order.created_at,
        payment_method: order.payment_method,
        items: order.order_items.reduce((sum, item) => sum + item.quantity, 0),
        total: savedOrderTotal(order.order_items, order.discount),
      }));
    },
  });
}
