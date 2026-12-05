-- =====================================================================
-- MATBAKH SIMPLE - PART 2 (FIXED). Run AFTER matbakh_simple.sql.
-- Replaces the old part 2. Safe to run again.
-- Column names match what the app queries: day / week / month.
-- Money in TND, times in Africa/Tunis.
-- =====================================================================

-- 1. Owner can switch a seller off
alter table profiles add column if not exists active boolean not null default true;

drop policy if exists "create orders" on orders;
create policy "create orders" on orders for insert
  with check (
    seller_id = auth.uid()
    and exists (select 1 from profiles p where p.id = auth.uid() and p.active)
  );

-- 2. Clean old views
drop view if exists v_seller_sales, v_sales_by_payment, v_dish_sales, v_sales_by_hour,
  v_revenue_month, v_revenue_week, v_revenue_day, v_daily_sales, v_order_totals cascade;

-- 3. One row per paid order
create view v_order_totals with (security_invoker = true) as
select
  o.id                                           as order_id,
  o.seller_id,
  o.channel,
  o.payment_method,
  o.created_at,
  (o.created_at at time zone 'Africa/Tunis')     as local_time,
  (o.created_at at time zone 'Africa/Tunis')::date as day,
  sum(oi.quantity * oi.unit_price) - o.discount  as revenue,
  sum(oi.quantity * oi.unit_cost)                as food_cost,
  sum(oi.quantity)                               as items
from orders o
join order_items oi on oi.order_id = o.id
where o.status = 'paid'
group by o.id;

-- 4. Revenue per DAY            (filter: day)
create view v_revenue_day with (security_invoker = true) as
select
  day,
  sum(revenue)                       as revenue,
  count(*)                           as orders,
  round(avg(revenue), 3)             as avg_ticket,
  sum(revenue) - sum(food_cost)      as profit
from v_order_totals group by day;

-- 5. Revenue per WEEK           (filter: week = Monday of that week)
create view v_revenue_week with (security_invoker = true) as
select
  date_trunc('week', local_time)::date as week,
  sum(revenue)                         as revenue,
  count(*)                             as orders,
  round(avg(revenue), 3)               as avg_ticket,
  sum(revenue) - sum(food_cost)        as profit
from v_order_totals group by 1;

-- 6. Revenue per MONTH          (filter: month = first day of month)
create view v_revenue_month with (security_invoker = true) as
select
  date_trunc('month', local_time)::date as month,
  sum(revenue)                          as revenue,
  count(*)                              as orders,
  round(avg(revenue), 3)                as avg_ticket,
  sum(revenue) - sum(food_cost)         as profit
from v_order_totals group by 1;

-- 7. Sales by HOUR              (filter: day)
create view v_sales_by_hour with (security_invoker = true) as
select
  day,
  extract(hour from local_time)::int as hour,
  count(*)                           as orders,
  sum(revenue)                       as revenue
from v_order_totals group by 1, 2;

-- 8. Dishes sold                (filter: day; sum per dish in the app)
create view v_dish_sales with (security_invoker = true) as
select
  (o.created_at at time zone 'Africa/Tunis')::date as day,
  d.id as dish_id, d.name, d.category, d.price,
  sum(oi.quantity)                                  as sold,
  sum(oi.quantity * oi.unit_price)                  as revenue,
  sum(oi.quantity * (oi.unit_price - oi.unit_cost)) as profit
from order_items oi
join orders o on o.id = oi.order_id and o.status = 'paid'
join dishes d on d.id = oi.dish_id
group by 1, d.id, d.name, d.category, d.price;

-- 9. Sales per SELLER           (filter: day)
create view v_seller_sales with (security_invoker = true) as
select
  t.day,
  t.seller_id, p.full_name, p.email,
  count(*)         as orders,
  sum(t.revenue)   as revenue
from v_order_totals t
join profiles p on p.id = t.seller_id
group by t.day, t.seller_id, p.full_name, p.email;

-- 10. Payment mix               (filter: day)
create view v_sales_by_payment with (security_invoker = true) as
select day, payment_method, count(*) as orders, sum(revenue) as revenue
from v_order_totals group by 1, 2;

-- 11. Permissions
grant select on v_order_totals, v_revenue_day, v_revenue_week, v_revenue_month,
  v_sales_by_hour, v_dish_sales, v_seller_sales, v_sales_by_payment to authenticated;

-- Check: should run without error (0 rows until the first sale)
select * from v_revenue_day order by day desc limit 7;