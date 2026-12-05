import { useRef, useState, type FormEvent } from "react";
import { Check, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLabels, useMatbakh } from "./hooks";
import {
  DataTable,
  EmptyState,
  ExportButton,
  FilterBar,
  Heading,
  Panel,
  QueryView,
  type Column,
} from "./shared";
import { DishRanking, HourChart, RevenueTrend, SalesKpis } from "./dashboard";
import { locale, money, parsePrice } from "@/lib/matbakh";
import type { PaymentMethod } from "@/lib/database.types";
import {
  useCheckout,
  useCreateSeller,
  useDishSales,
  useDishes,
  useMyOrdersToday,
  useRefreshSales,
  useSalesByPayment,
  useSaveDish,
  useSellerSales,
  useSellers,
  useSetSellerActive,
  type CartLine,
  type DateRange,
  type Dish,
  type DishTotal,
  type SellerProfile,
} from "@/lib/queries";
import { mondayOf, monthStart, periodRange } from "@/lib/tunis-time";
import { CartChangedError, cartTotal, toMillimes } from "@/lib/cart";
import { errorKey } from "@/lib/errors";

const paymentMethods: PaymentMethod[] = ["cash", "card", "voucher", "online"];

/** Ids whose save is in flight, so their switch is disabled until it ends. */
function useSaving() {
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  async function run(id: string, task: () => Promise<void>) {
    if (saving.has(id)) return;
    setSaving((ids) => new Set(ids).add(id));
    try {
      await task();
    } finally {
      setSaving((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }
  return { saving, run };
}

// ---------- Analyse des ventes ----------

function SellerSales({ range }: { range: DateRange }) {
  const { t } = useMatbakh();
  const query = useSellerSales(range);
  type Row = { seller_id: string; name: string; orders: number; revenue: number };
  const columns: Column<Row>[] = [
    {
      key: "name",
      title: t("seller"),
      render: (r) => <strong>{r.name}</strong>,
      value: (r) => r.name,
    },
    {
      key: "orders",
      title: t("orders"),
      render: (r) => r.orders.toLocaleString("fr-FR"),
      value: (r) => r.orders,
    },
    {
      key: "revenue",
      title: t("revenue"),
      render: (r) => <span dir="ltr">{money(r.revenue)}</span>,
      value: (r) => r.revenue,
    },
  ];
  return (
    <Panel title="bySeller">
      <QueryView query={query} isEmpty={(rows) => rows.length === 0}>
        {(rows) => {
          const bySeller = new Map<string, Row>();
          for (const row of rows) {
            const entry = bySeller.get(row.seller_id) ?? {
              seller_id: row.seller_id,
              name: row.full_name ?? "—",
              orders: 0,
              revenue: 0,
            };
            entry.orders += row.orders ?? 0;
            entry.revenue += row.revenue ?? 0;
            bySeller.set(row.seller_id, entry);
          }
          return (
            <DataTable
              rows={[...bySeller.values()]}
              columns={columns}
              rowKey={(r) => r.seller_id}
            />
          );
        }}
      </QueryView>
    </Panel>
  );
}

function PaymentSales({ range }: { range: DateRange }) {
  const { t } = useMatbakh();
  const labels = useLabels();
  const query = useSalesByPayment(range);
  type Row = { method: PaymentMethod; orders: number; revenue: number };
  const columns: Column<Row>[] = [
    {
      key: "method",
      title: t("payment"),
      render: (r) => labels.payment(r.method),
      value: (r) => labels.payment(r.method),
    },
    {
      key: "orders",
      title: t("orders"),
      render: (r) => r.orders.toLocaleString("fr-FR"),
      value: (r) => r.orders,
    },
    {
      key: "revenue",
      title: t("revenue"),
      render: (r) => <span dir="ltr">{money(r.revenue)}</span>,
      value: (r) => r.revenue,
    },
  ];
  return (
    <Panel title="byPayment">
      <QueryView query={query} isEmpty={(rows) => rows.length === 0}>
        {(rows) => {
          const byMethod = new Map<PaymentMethod, Row>();
          for (const row of rows) {
            const entry = byMethod.get(row.payment_method) ?? {
              method: row.payment_method,
              orders: 0,
              revenue: 0,
            };
            entry.orders += row.orders ?? 0;
            entry.revenue += row.revenue ?? 0;
            byMethod.set(row.payment_method, entry);
          }
          return (
            <DataTable rows={[...byMethod.values()]} columns={columns} rowKey={(r) => r.method} />
          );
        }}
      </QueryView>
    </Panel>
  );
}

/** Sortable list of products sold over the range (v_dish_sales, summed per dish). */
function ProductsSold({ range }: { range: DateRange }) {
  const { t, period } = useMatbakh();
  const query = useDishSales(range);
  const rows = query.data ?? [];
  const columns: Column<DishTotal>[] = [
    {
      key: "name",
      title: t("product"),
      render: (d) => <strong>{d.name}</strong>,
      value: (d) => d.name,
    },
    {
      key: "sold",
      title: t("sold"),
      render: (d) => d.sold.toLocaleString("fr-FR"),
      value: (d) => d.sold,
    },
    {
      key: "revenue",
      title: t("revenue"),
      render: (d) => <span dir="ltr">{money(d.revenue)}</span>,
      value: (d) => d.revenue,
    },
    {
      key: "profit",
      title: t("profit"),
      render: (d) => <span dir="ltr">{money(d.profit)}</span>,
      value: (d) => d.profit,
    },
  ];
  return (
    <Panel
      title="productsSold"
      sub={period}
      className="full-panel"
      action={
        <ExportButton
          title={t("productsSold")}
          headers={[t("product"), t("sold"), t("revenue"), t("profit")]}
          rows={rows.map((d) => [d.name, d.sold, money(d.revenue), money(d.profit)])}
        />
      }
    >
      <QueryView query={query} isEmpty={(data) => data.length === 0}>
        {(data) => <DataTable rows={data} columns={columns} rowKey={(d) => d.dish_id} />}
      </QueryView>
    </Panel>
  );
}

export function SalesPage() {
  const { period, range } = useMatbakh();
  const refresh = useRefreshSales();
  // Sales views filter on their own date column: day, week (a Monday) or month (a 1st).
  const { current } = periodRange(period, range);
  const ranges = {
    day: current,
    week: { from: mondayOf(current.from), to: current.to },
    month: { from: monthStart(current.from), to: current.to },
  };
  return (
    <>
      <Heading page="sales" sub="salesSub" />
      <FilterBar onRefresh={refresh} />
      <SalesKpis range={current} />
      <div className="chart-grid">
        <RevenueTrend ranges={ranges} />
        <HourChart range={current} />
      </div>
      <div className="content-grid">
        <SellerSales range={current} />
        <PaymentSales range={current} />
      </div>
      <div className="content-grid">
        <DishRanking range={current} sub={period} />
        <DishRanking range={current} sub={period} bottom />
      </div>
      <ProductsSold range={current} />
    </>
  );
}

// ---------- Produits ----------

type DishForm = { id?: string; name: string; price: string };

function DishDialog({ form, onClose }: { form: DishForm | null; onClose: () => void }) {
  const { t } = useMatbakh();
  const save = useSaveDish();
  const [draft, setDraft] = useState<DishForm | null>(form);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const price = parsePrice(draft.price);
    if (price === null) {
      setError(t("priceError"));
      return;
    }
    try {
      await save.mutateAsync({
        id: draft.id,
        name: draft.name.trim(),
        price,
      });
      toast.success(t("saved"));
      onClose();
    } catch (reason) {
      setError(t(errorKey(reason, "saveError")));
    }
  }

  return (
    <Dialog open={form !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>{t(form?.id ? "editProduct" : "addProduct")}</DialogTitle>
        <DialogDescription>{t("productsSub")}</DialogDescription>
        {draft && (
          <form className="modal-form" onSubmit={(event) => void submit(event)}>
            <label>
              {t("name")}
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              {t("price")}
              <input
                required
                inputMode="decimal"
                type="number"
                min="0.001"
                step="0.001"
                dir="ltr"
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: e.target.value })}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={save.isPending}>
                <Check />
                {t("save")}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ProductsPage() {
  const { t } = useMatbakh();
  const query = useDishes(true);
  const save = useSaveDish();
  const { saving, run } = useSaving();
  const [form, setForm] = useState<DishForm | null>(null);

  function toggle(dish: Dish, active: boolean) {
    return run(dish.id, async () => {
      try {
        await save.mutateAsync({ id: dish.id, active });
      } catch (reason) {
        toast.error(t(errorKey(reason, "saveError")));
      }
    });
  }

  const columns: Column<Dish>[] = [
    {
      key: "name",
      title: t("name"),
      render: (d) => <strong>{d.name}</strong>,
      value: (d) => d.name,
    },
    {
      key: "price",
      title: t("price"),
      render: (d) => <span dir="ltr">{money(d.price)}</span>,
      value: (d) => d.price,
    },
    {
      key: "active",
      title: t("active"),
      render: (d) => (
        <Switch
          checked={d.active}
          disabled={saving.has(d.id)}
          aria-label={`${t("active")} ${d.name}`}
          onCheckedChange={(v) => void toggle(d, v)}
        />
      ),
    },
    {
      key: "edit",
      title: "",
      render: (d) => (
        <Button
          variant="ghost"
          size="icon"
          title={t("edit")}
          aria-label={`${t("edit")} ${d.name}`}
          onClick={() => setForm({ id: d.id, name: d.name, price: d.price.toFixed(3) })}
        >
          <Pencil />
        </Button>
      ),
    },
  ];

  return (
    <>
      <Heading page="products" sub="productsSub" />
      <Panel
        title="products"
        className="full-panel"
        action={
          <Button size="sm" onClick={() => setForm({ name: "", price: "" })}>
            <Plus />
            {t("addProduct")}
          </Button>
        }
      >
        <QueryView
          query={query}
          isEmpty={(rows) => rows.length === 0}
          empty={<EmptyState title="noProducts" sub={null} />}
        >
          {(rows) => <DataTable rows={rows} columns={columns} rowKey={(d) => d.id} />}
        </QueryView>
      </Panel>
      {/* The key remounts the dialog so each opening starts from fresh values. */}
      <DishDialog
        key={form ? (form.id ?? "new") : "closed"}
        form={form}
        onClose={() => setForm(null)}
      />
    </>
  );
}

// ---------- Équipe ----------

function AddSellerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useMatbakh();
  const create = useCreateSeller();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function close() {
    setName("");
    setEmail("");
    setPassword("");
    setError(null);
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setError(t("errorWeakPassword"));
      return;
    }
    try {
      await create.mutateAsync({ full_name: name.trim(), email: email.trim(), password });
      toast.success(t("sellerCreated"));
      close();
    } catch (reason) {
      setError(t(errorKey(reason, "saveError")));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !value && close()}>
      <DialogContent>
        <DialogTitle>{t("addSeller")}</DialogTitle>
        <DialogDescription>{t("seller")}</DialogDescription>
        <form className="modal-form" onSubmit={(event) => void submit(event)}>
          <label>
            {t("name")}
            <input
              required
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            {t("email")}
            <input
              required
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            {t("password")} · {t("passwordHint")}
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <Button type="button" variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              <Plus />
              {t("addSeller")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StaffPage() {
  const { t } = useMatbakh();
  const query = useSellers();
  const setActive = useSetSellerActive();
  const { saving, run } = useSaving();
  const [adding, setAdding] = useState(false);

  function toggle(seller: SellerProfile, active: boolean) {
    return run(seller.id, async () => {
      try {
        await setActive.mutateAsync({ id: seller.id, active });
      } catch (reason) {
        toast.error(t(errorKey(reason, "saveError")));
      }
    });
  }

  const columns: Column<SellerProfile>[] = [
    {
      key: "name",
      title: t("name"),
      render: (s) => <strong>{s.full_name ?? "—"}</strong>,
      value: (s) => s.full_name ?? "",
    },
    { key: "email", title: t("email"), render: (s) => s.email ?? "—", value: (s) => s.email ?? "" },
    {
      key: "active",
      title: t("active"),
      render: (s) => (
        <Switch
          checked={s.active !== false}
          disabled={saving.has(s.id)}
          aria-label={`${t("active")} ${s.full_name ?? s.email ?? ""}`}
          onCheckedChange={(v) => void toggle(s, v)}
        />
      ),
    },
  ];

  return (
    <>
      <Heading page="staff" sub="staffSub" />
      <Panel
        title="staff"
        className="full-panel"
        action={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus />
            {t("addSeller")}
          </Button>
        }
      >
        <QueryView
          query={query}
          isEmpty={(rows) => rows.length === 0}
          empty={<EmptyState title="noSellers" sub={null} />}
        >
          {(rows) => <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} />}
        </QueryView>
      </Panel>
      <AddSellerDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

// ---------- Caisse (serveur) ----------

function MySalesToday() {
  const { t, lang } = useMatbakh();
  const labels = useLabels();
  const query = useMyOrdersToday();
  const time = new Intl.DateTimeFormat(locale(lang), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Tunis",
  });
  type Row = NonNullable<typeof query.data>[number];
  const columns: Column<Row>[] = [
    {
      key: "time",
      title: t("time"),
      render: (o) => time.format(new Date(o.created_at)),
      value: (o) => o.created_at,
    },
    { key: "items", title: t("items"), render: (o) => o.items, value: (o) => o.items },
    { key: "payment", title: t("payment"), render: (o) => labels.payment(o.payment_method) },
    {
      key: "total",
      title: t("total"),
      render: (o) => <span dir="ltr">{money(o.total)}</span>,
      value: (o) => o.total,
    },
  ];
  return (
    <Panel
      title="mySalesToday"
      className="full-panel"
      action={
        query.data?.length ? (
          <strong dir="ltr" className="text-primary">
            {money(query.data.reduce((sum, o) => sum + toMillimes(o.total), 0) / 1000)}
          </strong>
        ) : undefined
      }
    >
      <QueryView query={query} isEmpty={(rows) => rows.length === 0}>
        {(rows) => <DataTable rows={rows} columns={columns} rowKey={(o) => o.id} />}
      </QueryView>
    </Panel>
  );
}

export function PosPage() {
  const { t } = useMatbakh();
  const labels = useLabels();
  const dishes = useDishes();
  const checkout = useCheckout();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  // Guards against a double tap sending the same sale twice before React re-renders.
  const paying = useRef(false);
  const busy = checkout.isPending;
  const total = cartTotal(cart);

  function change(dish: CartLine["dish"], delta: number) {
    if (paying.current) return;
    setCart((lines) => {
      const existing = lines.find((line) => line.dish.id === dish.id);
      if (!existing) return delta > 0 ? [...lines, { dish, quantity: delta }] : lines;
      return lines
        .map((line) =>
          line.dish.id === dish.id ? { ...line, quantity: line.quantity + delta } : line,
        )
        .filter((line) => line.quantity > 0);
    });
  }

  async function pay() {
    if (paying.current || !cart.length) return;
    paying.current = true;
    try {
      await checkout.mutateAsync({ lines: cart, payment });
      setCart([]);
      toast.success(`${t("paid")} · ${money(total)}`);
    } catch (reason) {
      if (reason instanceof CartChangedError) {
        setCart(reason.lines);
        toast.error(t("errorCartChanged"));
      } else {
        toast.error(t(errorKey(reason, "errorCheckout")));
      }
    } finally {
      paying.current = false;
    }
  }

  return (
    <>
      <Heading page="pos" sub="posSub" />
      <div className="chart-grid">
        <Panel title="products">
          <QueryView
            query={dishes}
            isEmpty={(rows) => rows.length === 0}
            empty={<EmptyState title="noProducts" sub={null} />}
          >
            {(rows) => (
              <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
                {rows.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    className="rounded-md border bg-background p-4 text-start transition-colors hover:border-primary hover:bg-secondary disabled:opacity-60"
                    disabled={busy}
                    onClick={() => change(dish, 1)}
                  >
                    <strong className="block text-sm">{dish.name}</strong>
                    <span dir="ltr" className="mt-2 block text-xs font-semibold text-primary">
                      {money(dish.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </QueryView>
        </Panel>
        <Panel title="cart">
          {cart.length ? (
            <div className="small-list">
              {cart.map((line) => (
                <div className="small-list-row" key={line.dish.id}>
                  <div>
                    <strong>{line.dish.name}</strong>
                    <p dir="ltr" className="mt-1 text-[10px] text-muted-foreground">
                      {line.quantity} × {money(line.dish.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={busy}
                      aria-label={`− ${line.dish.name}`}
                      onClick={() => change(line.dish, -1)}
                    >
                      {line.quantity > 1 ? <Minus /> : <Trash2 />}
                    </Button>
                    <span className="w-6 text-center text-sm">{line.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={busy}
                      aria-label={`+ ${line.dish.name}`}
                      onClick={() => change(line.dish, 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="emptyCart" sub={null} />
          )}
          <div className="modal-form p-5">
            <label>
              {t("payment")}
              <select
                className="filter-select"
                disabled={busy}
                value={payment}
                onChange={(e) => setPayment(e.target.value as PaymentMethod)}
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {labels.payment(method)}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center justify-between text-sm">
              <strong>{t("total")}</strong>
              <strong dir="ltr" className="text-lg text-primary">
                {money(total)}
              </strong>
            </div>
            <Button size="lg" disabled={!cart.length || busy} onClick={() => void pay()}>
              <Check />
              {t("pay")}
            </Button>
          </div>
        </Panel>
      </div>
      <MySalesToday />
    </>
  );
}
