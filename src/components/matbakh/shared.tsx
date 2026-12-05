import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { CalendarDays, ChevronDown, Download, RefreshCw, ReceiptText } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDateFormat, useMatbakh } from "./hooks";
import { money, type TranslationKey } from "@/lib/matbakh";
import { exportData } from "@/lib/export";
import { tunisToday } from "@/lib/tunis-time";
import { errorKey } from "@/lib/errors";

// ---------- Page frame ----------

export function Heading({ page, sub }: { page?: TranslationKey; sub: TranslationKey }) {
  const { t, profile } = useMatbakh();
  const formatDate = useDateFormat({
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];
  return (
    <div className="page-heading">
      <div>
        <div className="date-caption">
          <CalendarDays size={12} />
          {formatDate(tunisToday())}
        </div>
        <h1>{page ? t(page) : firstName ? `${t("greeting")}, ${firstName}` : t("greeting")}</h1>
        <p>{t(sub)}</p>
      </div>
    </div>
  );
}

export function FilterBar({
  onRefresh,
  periods = true,
}: {
  onRefresh: () => void;
  periods?: boolean;
}) {
  const { t, period, setPeriod, range, setRange } = useMatbakh();
  const [custom, setCustom] = useState(false);
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);
  const [error, setError] = useState(false);
  return (
    <>
      <div className="filters-bar">
        {periods ? (
          <div className="period-segments">
            {(["today", "week", "month", "custom"] as const).map((p) => (
              <Button
                key={p}
                variant="ghost"
                data-active={p === period}
                onClick={() => (p === "custom" ? setCustom(true) : setPeriod(p))}
              >
                {p === "custom" && <CalendarDays className="size-3" />}
                {t(p)}
              </Button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <Button
          variant="outline"
          size="icon"
          title={t("refresh")}
          aria-label={t("refresh")}
          onClick={onRefresh}
        >
          <RefreshCw className="size-3.5" />
        </Button>
      </div>
      <Dialog open={custom} onOpenChange={setCustom}>
        <DialogContent>
          <DialogTitle>{t("custom")}</DialogTitle>
          <DialogDescription>{t("period")}</DialogDescription>
          <form
            className="modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!from || !to || from > to) {
                setError(true);
                return;
              }
              setRange({ from, to });
              setPeriod("custom");
              setCustom(false);
              setError(false);
            }}
          >
            <label>
              {t("from")}
              <input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              {t("to")}
              <input type="date" required value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            {error && <p className="text-destructive">{t("customError")}</p>}
            <Button type="submit">{t("apply")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Panel({
  title,
  sub,
  action,
  children,
  className = "",
}: {
  title: TranslationKey;
  sub?: TranslationKey;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useMatbakh();
  return (
    <section className={`panel ${className}`}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{t(title)}</h2>
          {sub && <p className="panel-subtitle">{t(sub)}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function KpiCard({
  title,
  value,
  currency,
  featured,
  icon,
}: {
  title: TranslationKey;
  value: string;
  currency?: boolean;
  featured?: boolean;
  icon: ReactNode;
}) {
  const { t } = useMatbakh();
  return (
    <div className={`kpi ${featured ? "featured" : ""}`}>
      <div className="kpi-label">
        {t(title)}
        <span className="kpi-icon">{icon}</span>
      </div>
      <div className="kpi-value" dir="ltr">
        {value}
        {currency && <span className="kpi-currency">TND</span>}
      </div>
    </div>
  );
}

// ---------- States ----------

export function EmptyState({
  title = "noSales",
  sub = "noSalesSub",
}: {
  title?: TranslationKey;
  sub?: TranslationKey | null;
}) {
  const { t } = useMatbakh();
  return (
    <div className="empty-state">
      <ReceiptText size={30} />
      <h3>{t(title)}</h3>
      {sub && <p>{t(sub)}</p>}
    </div>
  );
}

export function QueryError({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const { t } = useMatbakh();
  const key = error === undefined ? "loadError" : errorKey(error, "loadError");
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-destructive">
      <span>{t(key)}</span>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

export function LoadingState() {
  return (
    <>
      <div className="kpi-grid">
        {[1, 2, 3, 4].map((x) => (
          <div key={x} className="skeleton-block" />
        ))}
      </div>
      <div className="chart-grid">
        <div className="skeleton-block h-72" />
        <div className="skeleton-block h-72" />
      </div>
    </>
  );
}

/** Loading, error and empty handling around one query. */
export function QueryView<T>({
  query,
  isEmpty,
  empty,
  children,
}: {
  query: UseQueryResult<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <div className="skeleton-block m-5 h-40" />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyState />}</>;
  return <>{children(query.data)}</>;
}

// ---------- Tables ----------

export type Column<T> = {
  key: string;
  title: string;
  render: (row: T, index: number) => ReactNode;
  value?: (row: T) => string | number;
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  empty,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
}) {
  const [sort, setSort] = useState<{ key: string; asc: boolean } | null>(null);
  const sorted = [...rows];
  const column = columns.find((c) => c.key === sort?.key);
  if (sort && column?.value) {
    const getter = column.value;
    sorted.sort((a, b) => {
      const x = getter(a);
      const y = getter(b);
      const order =
        typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return order * (sort.asc ? 1 : -1);
    });
  }
  if (!rows.length) return <>{empty ?? <EmptyState />}</>;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>
                {c.value ? (
                  <Button
                    variant="ghost"
                    className="h-auto p-0 text-[10px]"
                    onClick={() =>
                      setSort({ key: c.key, asc: sort?.key === c.key ? !sort.asc : true })
                    }
                  >
                    {c.title}
                    <ChevronDown size={10} />
                  </Button>
                ) : (
                  c.title
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => (
                <td key={c.key}>{c.render(row, i)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ExportButton({
  title,
  headers,
  rows,
}: {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  const { t } = useMatbakh();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const perform = async (format: "pdf" | "xlsx") => {
    setBusy(true);
    try {
      await exportData(format, title, headers, rows);
      setOpen(false);
    } catch (error) {
      toast.error(t(errorKey(error, "exportError")));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="text-xs"
        disabled={!rows.length}
        onClick={() => setOpen(true)}
      >
        <Download />
        {t("exportReport")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{t("exportReport")}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
          <div className="flex gap-3">
            <Button onClick={() => void perform("pdf")} disabled={busy}>
              <Download />
              PDF
            </Button>
            <Button variant="outline" onClick={() => void perform("xlsx")} disabled={busy}>
              <Download />
              Excel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
