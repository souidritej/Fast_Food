// Hand-written from supabase/schema.sql, with supabase/schema_part2.sql applied on
// top (Matbakh simple: owner and seller only). Part 2 adds profiles.active, drops
// v_daily_sales and creates the dashboard views. Keep in step with those files.
// View dates are Africa/Tunis days (YYYY-MM-DD). Money is TND numeric(12,3).
// The database still has dishes.category (default 'mains') and v_dish_sales.category;
// the app has no product categories, so they are left out here and never sent or read.

type Table<Row, Insert, Relationships = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: Relationships;
};

type View<Row> = {
  Row: Row;
  Relationships: [];
};

// Columns guarded by a CHECK constraint in the schema.
export type UserRole = "owner" | "seller";
export type OrderChannel = "dine_in" | "takeaway" | "delivery";
export type OrderStatus = "open" | "paid" | "cancelled";
export type PaymentMethod = "cash" | "card" | "voucher" | "online";

// Columns shared by v_revenue_day, v_revenue_week and v_revenue_month.
type RevenueColumns = {
  revenue: number | null;
  orders: number | null;
  avg_ticket: number | null;
  profit: number | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          email: string | null;
          full_name: string | null;
          role: UserRole;
          active: boolean;
          created_at: string;
        },
        {
          id: string;
          email?: string | null;
          full_name?: string | null;
          role?: UserRole;
          active?: boolean;
          created_at?: string;
        }
      >;
      dishes: Table<
        {
          id: string;
          name: string;
          name_ar: string | null;
          price: number;
          cost: number;
          active: boolean;
        },
        {
          id?: string;
          name: string;
          name_ar?: string | null;
          price: number;
          cost?: number;
          active?: boolean;
        }
      >;
      orders: Table<
        {
          id: string;
          seller_id: string;
          channel: OrderChannel;
          payment_method: PaymentMethod;
          table_no: string | null;
          discount: number;
          tip: number;
          status: OrderStatus;
          created_at: string;
        },
        {
          id?: string;
          seller_id?: string;
          channel?: OrderChannel;
          payment_method?: PaymentMethod;
          table_no?: string | null;
          discount?: number;
          tip?: number;
          status?: OrderStatus;
          created_at?: string;
        },
        [
          {
            foreignKeyName: "orders_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ]
      >;
      order_items: Table<
        {
          id: string;
          order_id: string;
          dish_id: string;
          quantity: number;
          unit_price: number;
          unit_cost: number;
        },
        {
          id?: string;
          order_id: string;
          dish_id: string;
          quantity: number;
          unit_price: number;
          unit_cost?: number;
        },
        [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_dish_id_fkey";
            columns: ["dish_id"];
            isOneToOne: false;
            referencedRelation: "dishes";
            referencedColumns: ["id"];
          },
        ]
      >;
      // Still created by schema.sql; the app no longer has pages for them.
      ingredients: Table<
        { id: string; name: string; unit: string; stock: number; min_stock: number },
        { id?: string; name: string; unit?: string; stock?: number; min_stock?: number }
      >;
      expenses: Table<
        { id: string; kind: string; amount: number; spent_on: string; note: string | null },
        { id?: string; kind?: string; amount: number; spent_on?: string; note?: string | null }
      >;
    };
    Views: {
      // One row per paid order.
      v_order_totals: View<{
        order_id: string;
        seller_id: string;
        channel: OrderChannel;
        payment_method: PaymentMethod;
        created_at: string;
        local_time: string;
        day: string;
        revenue: number | null;
        food_cost: number | null;
        items: number | null;
      }>;
      // One row per Tunis day with paid orders. Filter on `day`.
      v_revenue_day: View<RevenueColumns & { day: string }>;
      // One row per week; `week` is the Monday. Filter on `week`.
      v_revenue_week: View<RevenueColumns & { week: string }>;
      // One row per month; `month` is the first day. Filter on `month`.
      v_revenue_month: View<RevenueColumns & { month: string }>;
      // One row per Tunis day and hour (0-23). Filter on `day`.
      v_sales_by_hour: View<{
        day: string;
        hour: number;
        orders: number | null;
        revenue: number | null;
      }>;
      // One row per Tunis day and dish. Filter on `day`, then sum per dish in the app.
      v_dish_sales: View<{
        day: string;
        dish_id: string;
        name: string;
        price: number;
        sold: number | null;
        revenue: number | null;
        profit: number | null;
      }>;
      // One row per Tunis day and seller. Filter on `day`.
      v_seller_sales: View<{
        day: string;
        seller_id: string;
        full_name: string | null;
        email: string | null;
        orders: number | null;
        revenue: number | null;
      }>;
      // One row per Tunis day and payment method. Filter on `day`.
      v_sales_by_payment: View<{
        day: string;
        payment_method: PaymentMethod;
        orders: number | null;
        revenue: number | null;
      }>;
    };
    Functions: {
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Views<T extends keyof Database["public"]["Views"]> =
  Database["public"]["Views"][T]["Row"];
