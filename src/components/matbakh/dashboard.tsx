import { useState } from "react";
import { ChartNoAxesCombined, ReceiptText, ShoppingBag, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDateFormat, useMatbakh } from "./hooks";
import {
  DataTable,
  EmptyState,
  FilterBar,
  Heading,
  KpiCard,
  Panel,
  QueryView,
  type Column,
} from "./shared";
import { money, type TranslationKey } from "@/lib/matbakh";
import { RevenueChart } from "./charts";
import {
  useDishSales,
  useRevenueDay,
  useRevenueMonth,
  useRevenueWeek,
  useRefreshSales,
  useSalesByHour,
  type DateRange,
  type DishTotal,
  type RevenueDayRow,
} from "@/lib/queries";
import { addDays, daysInRange, mondayOf, monthStart, tunisToday } from "@/lib/tunis-time";

export type TrendRanges = { day: DateRange; week: DateRange; month: DateRange };

// ---------- Building blocks shared with the sales page ----------

function sumDays(rows: RevenueDayRow[]) {
  const revenue = rows.reduce((sum, row) => sum + (row.revenue ?? 0), 0);
  const orders = rows.reduce((sum, row) => sum + (row.orders ?? 0), 0);
  const profit = rows.reduce((sum, row) => sum + (row.profit ?? 0), 0);
  return { revenue, orders, profit, avgTicket: orders ? revenue / orders : 0 };
}

/** Revenue, orders, average ticket and profit over a range (v_revenue_day). */
export function SalesKpis({
  range,
  featured = "revenue",
}: {
  range: DateRange;
  featured?: "todayRevenue" | "revenue";
}) {
  const query = useRevenueDay(range);
  return (
    <QueryView
      query={query}
      isEmpty={(rows) => sumDays(rows).orders === 0}
      empty={
        <section className="panel full-panel">
          <EmptyState />
        </section>
      }
    >
      {(rows) => {
        const total = sumDays(rows);
        return (
          <div className="kpi-grid">
            <KpiCard
              title={featured}
              value={money(total.revenue).replace(" TND", "")}
              currency
              featured
              icon={<TrendingUp size={16} />}
            />
            <KpiCard
              title="orders"
              value={total.orders.toLocaleString("fr-FR")}
              icon={<ShoppingBag size={15} />}
            />
            <KpiCard
              title="avgTicket"
              value={money(total.avgTicket).replace(" TND", "")}
              currency
              icon={<ReceiptText size={15} />}
            />
            <KpiCard
              title="profit"
              value={money(total.profit).replace(" TND", "")}
              currency
              icon={<ChartNoAxesCombined size={16} />}
            />
          </div>
        );
      }}
    </QueryView>
  );
}

function DayTrend({ range }: { range: DateRange }) {
  const query = useRevenueDay(range);
  const format = useDateFormat({ day: "numeric", month: "short" });
  return (
    <QueryView query={query}>
      {(rows) => {
        const byDay = new Map(rows.map((row) => [row.day.slice(0, 10), row.revenue ?? 0]));
        const data = Array.from({ length: daysInRange(range.from, range.to) }, (_, i) => {
          const day = addDays(range.from, i);
          return { label: format(day), value: byDay.get(day) ?? 0 };
        });
        return <RevenueChart data={data} />;
      }}
    </QueryView>
  );
}

function WeekTrend({ range }: { range: DateRange }) {
  const query = useRevenueWeek(range);
  const format = useDateFormat({ day: "numeric", month: "short" });
  return (
    <QueryView query={query}>
      {(rows) => (
        <RevenueChart
          data={rows.map((row) => ({ label: format(row.week), value: row.revenue ?? 0 }))}
        />
      )}
    </QueryView>
  );
}

function MonthTrend({ range }: { range: DateRange }) {
  const query = useRevenueMonth(range);
  const format = useDateFormat({ month: "short", year: "2-digit" });
  return (
    <QueryView query={query}>
      {(rows) => (
        <RevenueChart
          data={rows.map((row) => ({ label: format(row.month), value: row.revenue ?? 0 }))}
        />
      )}
    </QueryView>
  );
}

/** Revenue per day, week or month (v_revenue_day, v_revenue_week, v_revenue_month). */
export function RevenueTrend({ ranges }: { ranges: TrendRanges }) {
  const { t } = useMatbakh();
  const [grain, setGrain] = useState<"day" | "week" | "month">("day");
  const titles = { day: "revenueByDay", week: "revenueByWeek", month: "revenueByMonth" } as const;
  return (
    <Panel
      title={titles[grain]}
      action={
        <div className="period-segments">
          {(["day", "week", "month"] as const).map((g) => (
            <Button key={g} variant="ghost" data-active={g === grain} onClick={() => setGrain(g)}>
              {t(titles[g])}
            </Button>
          ))}
        </div>
      }
    >
      {grain === "day" ? (
        <DayTrend range={ranges.day} />
      ) : grain === "week" ? (
        <WeekTrend range={ranges.week} />
      ) : (
        <MonthTrend range={ranges.month} />
      )}
    </Panel>
  );
}

/** Revenue per hour of the day over a range (v_sales_by_hour). */
export function HourChart({ range }: { range: DateRange }) {
  const query = useSalesByHour(range);
  return (
    <Panel title="byHour">
      <QueryView query={query}>
        {(rows) => {
          const byHour = new Map<number, number>();
          for (const row of rows)
            byHour.set(row.hour, (byHour.get(row.hour) ?? 0) + (row.revenue ?? 0));
          const hours = [...byHour.keys()];
          const first = hours.length ? Math.min(...hours) : 0;
          const last = hours.length ? Math.max(...hours) : 0;
          const data = Array.from({ length: last - first + 1 }, (_, i) => ({
            label: `${String(first + i).padStart(2, "0")}:00`,
            value: byHour.get(first + i) ?? 0,
          }));
          return <RevenueChart data={data} />;
        }}
      </QueryView>
    </Panel>
  );
}

/** Top or bottom five products by quantity over a range (v_dish_sales, summed per dish). */
export function DishRanking({
  range,
  sub,
  bottom = false,
}: {
  range: DateRange;
  sub: TranslationKey;
  bottom?: boolean;
}) {
  const { t } = useMatbakh();
  const query = useDishSales(range);
  const columns: Column<DishTotal>[] = [
    {
      key: "dish",
      title: t("product"),
      render: (d, i) => (
        <div className="dish-cell">
          <span className="dish-number">{i + 1}</span>
          <div>{d.name}</div>
        </div>
      ),
    },
    { key: "sold", title: t("sold"), render: (d) => d.sold.toLocaleString("fr-FR") },
    {
      key: "revenue",
      title: t("revenue"),
      render: (d) => <span dir="ltr">{money(d.revenue)}</span>,
    },
  ];
  return (
    <Panel title={bottom ? "bottomDishes" : "bestDishes"} sub={sub}>
      <QueryView query={query} isEmpty={(rows) => rows.length === 0}>
        {(rows) => {
          const ranked = [...rows]
            .sort((a, b) => (bottom ? a.sold - b.sold : b.sold - a.sold))
            .slice(0, 5);
          return <DataTable rows={ranked} columns={columns} rowKey={(d) => d.dish_id} />;
        }}
      </QueryView>
    </Panel>
  );
}

// ---------- Owner dashboard ----------

export function Dashboard() {
  const refresh = useRefreshSales();
  const today = tunisToday();
  const todayRange = { from: today, to: today };
  const ranges: TrendRanges = {
    day: { from: addDays(today, -13), to: today },
    week: { from: mondayOf(addDays(today, -7 * 11)), to: today },
    month: { from: monthStart(today, -11), to: today },
  };
  return (
    <>
      <Heading sub="overview" />
      <FilterBar onRefresh={refresh} periods={false} />
      <SalesKpis range={todayRange} featured="todayRevenue" />
      <div className="chart-grid">
        <RevenueTrend ranges={ranges} />
        <HourChart range={todayRange} />
      </div>
      <div className="content-grid">
        <DishRanking range={todayRange} sub="today" />
        <DishRanking range={todayRange} sub="today" bottom />
      </div>
    </>
  );
}
