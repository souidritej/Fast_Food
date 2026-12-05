// Kept apart from shared.tsx so recharts only loads with the pages that draw charts.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "./shared";
import { money } from "@/lib/matbakh";

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <p className="mt-1">{money(payload[0]?.value ?? 0)}</p>
    </div>
  );
}

export function RevenueChart({
  data,
  tall = false,
}: {
  data: { label: string; value: number }[];
  tall?: boolean;
}) {
  if (!data.some((point) => point.value > 0)) return <EmptyState />;
  return (
    <div className={`chart-body ${tall ? "tall" : ""}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} dy={7} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={42}
            tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`)}
          />
          <Tooltip content={<CurrencyTooltip />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
