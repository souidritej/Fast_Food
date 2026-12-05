-- =====================================================================
-- MATBAKH SIMPLE: two roles only -> owner and seller
-- Paste all in Supabase > SQL Editor > Run. Safe to run again.
-- WARNING: deletes the old Matbakh tables and their data.
-- =====================================================================

-- ---------- 1. CLEAN THE OLD COMPLEX VERSION ----------
drop view if exists v_monthly_pnl, v_stock_levels, v_staff_performance,
  v_sales_by_payment, v_dish_performance, v_sales_by_channel,
  v_sales_by_hour, v_daily_kpis, v_order_totals,
  v_daily_sales, v_dish_sales cascade;

drop table if exists shifts, expenses, daily_closings, payments, order_items,
  orders, reviews, reservations, customers, stock_movements, recipes,
  ingredients, dishes, memberships, branches, restaurants, profiles cascade;

drop function if exists create_restaurant(text, text), consume_stock_on_paid(),
  set_order_item_prices(), has_role(uuid, user_role[]), my_branches(),
  my_restaurants(), is_owner(), handle_new_user() cascade;

drop type if exists user_role, order_channel, order_status, payment_method,
  dish_category, stock_move, expense_type cascade;

drop trigger if exists on_auth_user_created on auth.users;

-- ---------- 2. TABLES ----------
-- One profile per login. role = 'owner' or 'seller'.
create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'seller' check (role in ('owner','seller')),
  created_at timestamptz not null default now()
);

create table dishes (
  id       uuid primary key default gen_random_uuid(),
  name     text not null,
  name_ar  text,
  category text not null default 'mains',   -- starters, mains, drinks, desserts
  price    numeric(12,3) not null check (price >= 0),
  cost     numeric(12,3) not null default 0 check (cost >= 0),
  active   boolean not null default true
);

create table orders (
  id             uuid primary key default gen_random_uuid(),
  seller_id      uuid not null default auth.uid() references profiles(id),
  channel        text not null default 'dine_in'  check (channel in ('dine_in','takeaway','delivery')),
  payment_method text not null default 'cash'     check (payment_method in ('cash','card','voucher','online')),
  table_no       text,
  discount       numeric(12,3) not null default 0 check (discount >= 0),
  tip            numeric(12,3) not null default 0 check (tip >= 0),
  status         text not null default 'paid'     check (status in ('open','paid','cancelled')),
  created_at     timestamptz not null default now()
);
create index on orders (created_at);
create index on orders (seller_id);

create table order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  dish_id    uuid not null references dishes(id),
  quantity   int not null check (quantity > 0),
  unit_price numeric(12,3) not null,   -- price when sold
  unit_cost  numeric(12,3) not null default 0
);
create index on order_items (order_id);

create table ingredients (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  unit      text not null default 'kg',
  stock     numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0
);

create table expenses (
  id       uuid primary key default gen_random_uuid(),
  kind     text not null default 'other',   -- rent, electricity, water, gas, salaries, supplies, other
  amount   numeric(12,3) not null check (amount >= 0),
  spent_on date not null default current_date,
  note     text
);

-- ---------- 3. ROLE HELPER + AUTO PROFILE ----------
create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'owner')
$$;

-- Every new sign-up gets a profile. The very first user becomes the owner,
-- everyone after is a seller.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when (select count(*) from profiles) = 0 then 'owner' else 'seller' end
  );
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- Create profiles for accounts that already exist
insert into profiles (id, email, full_name, role)
select id, email, split_part(email, '@', 1), 'seller' from auth.users
on conflict (id) do nothing;

-- Make this account the owner
update profiles set role = 'owner' where email = 'admintest@gmail.com';

-- ---------- 4. SECURITY (RLS) ----------
alter table profiles    enable row level security;
alter table dishes      enable row level security;
alter table orders      enable row level security;
alter table order_items enable row level security;
alter table ingredients enable row level security;
alter table expenses    enable row level security;

-- profiles: everyone logged in sees their own; owner sees and edits all
create policy "own profile"    on profiles for select using (id = auth.uid() or is_owner());
create policy "owner manages"  on profiles for update using (is_owner()) with check (is_owner());

-- dishes: everyone reads, only owner edits
create policy "read dishes"    on dishes for select using (auth.uid() is not null);
create policy "owner dishes"   on dishes for all using (is_owner()) with check (is_owner());

-- ingredients: everyone reads, only owner edits
create policy "read stock"     on ingredients for select using (auth.uid() is not null);
create policy "owner stock"    on ingredients for all using (is_owner()) with check (is_owner());

-- orders: seller creates and sees own sales; owner sees all
create policy "see orders"     on orders for select using (seller_id = auth.uid() or is_owner());
create policy "create orders"  on orders for insert with check (seller_id = auth.uid());
create policy "edit orders"    on orders for update using (seller_id = auth.uid() or is_owner());
create policy "owner delete orders" on orders for delete using (is_owner());

create policy "see items" on order_items for select using (
  exists (select 1 from orders o where o.id = order_id and (o.seller_id = auth.uid() or is_owner())));
create policy "add items" on order_items for insert with check (
  exists (select 1 from orders o where o.id = order_id and o.seller_id = auth.uid()));
create policy "owner edit items" on order_items for update using (is_owner());
create policy "owner delete items" on order_items for delete using (is_owner());

-- expenses: owner only (money data)
create policy "owner expenses" on expenses for all using (is_owner()) with check (is_owner());

-- ---------- 5. PERMISSIONS (fixes the 403 error) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;

-- ---------- 6. DASHBOARD VIEWS ----------
-- security_invoker: each user only sees what the rules above allow
create view v_daily_sales with (security_invoker = true) as
select
  (o.created_at at time zone 'Africa/Tunis')::date                     as day,
  sum(oi.quantity * oi.unit_price) - sum(distinct o.discount)          as total_sales,
  count(distinct o.id)                                                 as orders,
  round(sum(oi.quantity * oi.unit_price) / nullif(count(distinct o.id), 0), 3) as avg_ticket,
  round(100 * (sum(oi.quantity * (oi.unit_price - oi.unit_cost)))
        / nullif(sum(oi.quantity * oi.unit_price), 0), 1)              as margin_pct
from orders o join order_items oi on oi.order_id = o.id
where o.status = 'paid'
group by 1;

create view v_dish_sales with (security_invoker = true) as
select
  d.id as dish_id, d.name, d.category,
  sum(oi.quantity)                                   as sold,
  sum(oi.quantity * oi.unit_price)                   as revenue,
  sum(oi.quantity * (oi.unit_price - oi.unit_cost))  as profit
from order_items oi
join orders o on o.id = oi.order_id and o.status = 'paid'
join dishes d on d.id = oi.dish_id
group by d.id, d.name, d.category;

grant select on v_daily_sales, v_dish_sales to authenticated;

-- ---------- 7. CHECK ----------
select email, role from profiles order by created_at;
