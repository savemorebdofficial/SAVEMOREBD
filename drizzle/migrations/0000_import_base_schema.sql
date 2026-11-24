-- Roles
create type public.app_role as enum ('admin', 'business', 'expert', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  city text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Own profile update" on public.profiles for update to authenticated using (auth.uid() = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Public catalogue
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text not null default 'Bangladesh',
  sort_order int not null default 0
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  kind text not null default 'hotel',
  logo_url text,
  verified boolean not null default false,
  destination_id uuid references public.destinations(id) on delete set null,
  owner_id uuid,
  contact_phone text,
  website text,
  created_at timestamptz not null default now()
);

create table public.bank_cards (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  bank text not null,
  name text not null,
  network text,
  sort_order int not null default 0
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  location text not null,
  destination_id uuid references public.destinations(id) on delete set null,
  business_id uuid references public.businesses(id) on delete set null,
  bank_card_id uuid references public.bank_cards(id) on delete set null,
  offer_label text,
  price_label text not null,
  saving_label text not null,
  image_url text not null,
  tags text[] not null default '{}',
  description text not null default '',
  terms text not null default '',
  eligibility text not null default '',
  contact text not null default '',
  valid_until date,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  destination_id uuid references public.destinations(id) on delete set null,
  headline text not null,
  body text not null,
  image_url text not null,
  category text not null,
  saved_label text not null,
  published boolean not null default true,
  posted_at timestamptz not null default now()
);

create table public.experts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  role text not null,
  avatar_url text,
  bio text not null default '',
  verified boolean not null default true
);

create table public.expert_tips (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts(id) on delete cascade,
  body text not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

grant select on public.destinations, public.businesses, public.bank_cards, public.offers, public.posts, public.experts, public.expert_tips to anon, authenticated;
grant all on public.destinations, public.businesses, public.bank_cards, public.offers, public.posts, public.experts, public.expert_tips to service_role;
grant insert, update, delete on public.destinations, public.businesses, public.bank_cards, public.offers, public.posts, public.experts, public.expert_tips to authenticated;

alter table public.destinations enable row level security;
alter table public.businesses enable row level security;
alter table public.bank_cards enable row level security;
alter table public.offers enable row level security;
alter table public.posts enable row level security;
alter table public.experts enable row level security;
alter table public.expert_tips enable row level security;

create policy "Public read" on public.destinations for select to anon, authenticated using (true);
create policy "Public read" on public.businesses for select to anon, authenticated using (true);
create policy "Public read" on public.bank_cards for select to anon, authenticated using (true);
create policy "Public read" on public.experts for select to anon, authenticated using (true);
create policy "Public read published" on public.offers for select to anon, authenticated using (published);
create policy "Public read published" on public.posts for select to anon, authenticated using (published);
create policy "Public read published" on public.expert_tips for select to anon, authenticated using (published);

-- Admin full control
create policy "Admin manage" on public.destinations for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.businesses for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.bank_cards for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.offers for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.posts for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.experts for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admin manage" on public.expert_tips for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- Business owners manage their own business, offers and posts
create policy "Owner update business" on public.businesses for update to authenticated using (owner_id = auth.uid());
create policy "Owner read own offers" on public.offers for select to authenticated using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Owner manage offers" on public.offers for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Owner read own posts" on public.posts for select to authenticated using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Owner manage posts" on public.posts for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
-- Experts manage their own tips
create policy "Expert read own tips" on public.expert_tips for select to authenticated using (exists (select 1 from public.experts e where e.id = expert_id and e.user_id = auth.uid()));
create policy "Expert manage tips" on public.expert_tips for all to authenticated
  using (exists (select 1 from public.experts e where e.id = expert_id and e.user_id = auth.uid()))
  with check (exists (select 1 from public.experts e where e.id = expert_id and e.user_id = auth.uid()));

-- User-owned data
create table public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  item_type text not null check (item_type in ('post','offer','tip')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  item_type text not null check (item_type in ('post','tip')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  item_type text not null check (item_type in ('post','offer','tip')),
  item_id uuid not null,
  reason text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);
create table public.user_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  bank_card_id uuid not null references public.bank_cards(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, bank_card_id)
);
grant select, insert, delete on public.saved_items, public.reactions, public.user_cards to authenticated;
grant select, insert on public.reports to authenticated;
grant all on public.saved_items, public.reactions, public.reports, public.user_cards to service_role;
alter table public.saved_items enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.user_cards enable row level security;
create policy "Own read" on public.saved_items for select to authenticated using (auth.uid() = user_id);
create policy "Own insert" on public.saved_items for insert to authenticated with check (auth.uid() = user_id);
create policy "Own delete" on public.saved_items for delete to authenticated using (auth.uid() = user_id);
create policy "Own read" on public.reactions for select to authenticated using (auth.uid() = user_id);
create policy "Own insert" on public.reactions for insert to authenticated with check (auth.uid() = user_id);
create policy "Own delete" on public.reactions for delete to authenticated using (auth.uid() = user_id);
create policy "Own read" on public.user_cards for select to authenticated using (auth.uid() = user_id);
create policy "Own insert" on public.user_cards for insert to authenticated with check (auth.uid() = user_id);
create policy "Own delete" on public.user_cards for delete to authenticated using (auth.uid() = user_id);
create policy "Own insert" on public.reports for insert to authenticated with check (auth.uid() = user_id);
create policy "Own read" on public.reports for select to authenticated using (auth.uid() = user_id);
create policy "Admin read reports" on public.reports for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admin update reports" on public.reports for update to authenticated using (public.has_role(auth.uid(),'admin'));
grant update on public.reports to authenticated;

-- Public like counts without exposing who liked
create or replace function public.reaction_counts(_item_type text)
returns table (item_id uuid, total bigint) language sql stable security definer set search_path = public as $$
  select item_id, count(*) from public.reactions where item_type = _item_type group by item_id
$$;
grant execute on function public.reaction_counts(text) to anon, authenticated;

-- Seed data
insert into public.destinations (slug, name, country, sort_order) values
 ('dhaka','Dhaka','Bangladesh',1),('coxs-bazar','Cox''s Bazar','Bangladesh',2),('sajek','Sajek','Bangladesh',3),
 ('sylhet','Sylhet','Bangladesh',4),('kathmandu','Kathmandu','Nepal',5),('bangkok','Bangkok','Thailand',6),
 ('bali','Bali','Indonesia',7),('maldives','Maldives','Maldives',8);

insert into public.bank_cards (slug, bank, name, network, sort_order) values
 ('city-amex','City Bank','City Bank American Express','Amex',1),
 ('brac-visa','BRAC Bank','BRAC Bank Visa','Visa',2),
 ('ebl-visa-platinum','EBL','EBL Visa Platinum','Visa',3),
 ('scb-visa','Standard Chartered','Standard Chartered Visa','Visa',4),
 ('dbbl-nexus','Dutch-Bangla Bank','DBBL Nexus','Nexus',5),
 ('bkash','bKash','bKash Wallet','Wallet',6);

insert into public.businesses (slug, name, kind, verified, destination_id, contact_phone) values
 ('sajek-cloud-resort','Sajek Cloud Resort','resort',true,(select id from public.destinations where slug='sajek'),'+880 1700-000001'),
 ('siam-food-tours','Siam Food Tours','tour operator',true,(select id from public.destinations where slug='bangkok'),'+66 2 000 0002'),
 ('azure-atoll-resort','Azure Atoll Resort','resort',true,(select id from public.destinations where slug='maldives'),'+960 000 0003'),
 ('himalaya-air','Himalaya Air','airline',true,(select id from public.destinations where slug='kathmandu'),'+880 1700-000004'),
 ('tea-valley-resort','Tea Valley Resort','resort',true,(select id from public.destinations where slug='sylhet'),'+880 1700-000005'),
 ('sea-pearl-stay','Sea Pearl Stay','hotel',true,(select id from public.destinations where slug='coxs-bazar'),'+880 1700-000006'),
 ('dhaka-grand','Dhaka Grand Hotel','hotel',true,(select id from public.destinations where slug='dhaka'),'+880 1700-000007');

insert into public.posts (business_id, destination_id, headline, body, image_url, category, saved_label, posted_at) values
 ((select id from public.businesses where slug='sajek-cloud-resort'),(select id from public.destinations where slug='sajek'),'Sajek Valley for under ৳6,000','Night bus from Dhaka, a shared hill cottage for four and one split jeep. Total spend per person: ৳5,850 including every meal.','asset:post-sajek','Budget trips','৳3,200','2026-11-18 09:30+06'),
 ((select id from public.businesses where slug='siam-food-tours'),(select id from public.destinations where slug='bangkok'),'Eat across Bangkok on ৳800 a day','Skip the malls and follow the night markets. Pad thai, mango sticky rice and fresh juice for less than a café coffee back home.','asset:post-bangkok','Budget trips','৳4,500','2026-11-17 19:15+06'),
 ((select id from public.businesses where slug='azure-atoll-resort'),(select id from public.destinations where slug='maldives'),'Maldives villa at 35% off with your card','Pay with a City Bank Amex during our off-peak weeks and the water villa drops by a third.','asset:post-maldives','Card & cashback','৳28,000','2026-11-16 11:00+06'),
 ((select id from public.businesses where slug='himalaya-air'),(select id from public.destinations where slug='kathmandu'),'Dhaka to Kathmandu return for ৳18,500','Book Tuesday or Wednesday departures about seven weeks ahead. Fares are ৳7,000 cheaper than the same flight on a Friday.','asset:deal-kathmandu','Flights','৳7,000','2026-11-15 16:40+06'),
 ((select id from public.businesses where slug='tea-valley-resort'),(select id from public.destinations where slug='sylhet'),'Tea resort weekend at half price','Book direct and we match the lowest online rate, plus free breakfast and a garden tour.','asset:deal-sylhet','Hotels','৳5,400','2026-11-14 10:05+06'),
 ((select id from public.businesses where slug='sea-pearl-stay'),(select id from public.destinations where slug='coxs-bazar'),'Sea-view rooms 40% cheaper midweek','Sunday to Wednesday stays cost far less than weekends, and the beach is quieter too.','asset:discover-hero','Hotels','৳3,800','2026-11-13 12:00+06');

insert into public.offers (slug, title, location, destination_id, business_id, bank_card_id, offer_label, price_label, saving_label, image_url, tags, description, terms, eligibility, contact, valid_until) values
 ('coxs-bazar-sea-view','Cox''s Bazar sea-view stay','Cox''s Bazar, Bangladesh',(select id from public.destinations where slug='coxs-bazar'),(select id from public.businesses where slug='sea-pearl-stay'),(select id from public.bank_cards where slug='city-amex'),'20% OFF','from ৳4,500','Save 30%','asset:discover-hero','{"Under ৳10k","Weekend","Beach","Family","Hotels","Card offers"}','Sea-view double room with breakfast for two.','Valid Sunday–Thursday. Subject to availability. Not combinable with other offers.','City Bank American Express cardholders.','+880 1700-000006','2027-03-31'),
 ('sajek-cloud-cottages','Sajek cloud cottages','Sajek, Bangladesh',(select id from public.destinations where slug='sajek'),(select id from public.businesses where slug='sajek-cloud-resort'),(select id from public.bank_cards where slug='bkash'),'10% Cashback','from ৳5,850','Save 35%','asset:post-sajek','{"Under ৳10k","Weekend","Hills","Solo","Couples","Cashback"}','Hill cottage for up to four with sunrise view.','Cashback credited within 7 days. Max ৳1,000 per booking.','Pay with bKash.','+880 1700-000001','2027-01-31'),
 ('sreemangal-tea-resort','Sreemangal tea resort','Sylhet, Bangladesh',(select id from public.destinations where slug='sylhet'),(select id from public.businesses where slug='tea-valley-resort'),(select id from public.bank_cards where slug='brac-visa'),'Card offer','from ৳6,200','Save 50%','asset:deal-sylhet','{"Under ৳10k","Weekend","Hills","Family","Hotels","Card offers"}','Garden cottage, breakfast and a tea garden tour.','Minimum two nights. Book 3 days ahead.','BRAC Bank Visa credit cardholders.','+880 1700-000005','2027-02-28'),
 ('kathmandu-pokhara','Kathmandu & Pokhara','Kathmandu, Nepal',(select id from public.destinations where slug='kathmandu'),(select id from public.businesses where slug='himalaya-air'),(select id from public.bank_cards where slug='ebl-visa-platinum'),'EBL Visa Deal','from ৳18,500','Save ৳7,000','asset:deal-kathmandu','{"Visa on arrival","Hills","Solo","Flights","Card offers"}','Dhaka–Kathmandu return economy fare.','Tuesday and Wednesday departures only.','EBL Visa Platinum cardholders.','+880 1700-000004','2027-04-30'),
 ('ubud-rice-terraces','Ubud rice terraces','Bali, Indonesia',(select id from public.destinations where slug='bali'),null,(select id from public.bank_cards where slug='scb-visa'),'15% OFF','from ৳62,000','Save 22%','asset:deal-bali','{"Visa on arrival","Couples","Hotels","Card offers"}','Five nights in an Ubud villa with breakfast.','Book at least 30 days ahead.','Standard Chartered Visa cardholders.','info@savingiscraving.com','2027-05-31'),
 ('bangkok-food-trail','Bangkok food trail','Bangkok, Thailand',(select id from public.destinations where slug='bangkok'),(select id from public.businesses where slug='siam-food-tours'),(select id from public.bank_cards where slug='bkash'),'bKash Cashback','from ৳38,000','Save 18%','asset:post-bangkok','{"Solo","Flights","Cashback"}','Four-day food tour package with hotel.','Cashback up to ৳2,500.','Pay with bKash.','+66 2 000 0002','2027-02-15'),
 ('maldives-water-villa','Maldives water villa','Maldives',(select id from public.destinations where slug='maldives'),(select id from public.businesses where slug='azure-atoll-resort'),(select id from public.bank_cards where slug='city-amex'),'Amex 35% OFF','from ৳95,000','Save 35%','asset:post-maldives','{"Visa on arrival","Beach","Couples","Card offers","Hotels"}','Three nights in an overwater villa, all meals.','Off-peak weeks only (May–September).','City Bank American Express cardholders.','+960 000 0003','2027-09-30'),
 ('inani-family-package','Inani beach family package','Cox''s Bazar, Bangladesh',(select id from public.destinations where slug='coxs-bazar'),(select id from public.businesses where slug='sea-pearl-stay'),(select id from public.bank_cards where slug='dbbl-nexus'),'DBBL Offer','from ৳9,800','Save 25%','asset:discover-hero','{"Under ৳10k","Beach","Family","Card offers"}','Family room for four, two nights, breakfast.','Children under 6 stay free.','DBBL Nexus cardholders.','+880 1700-000006','2027-03-31'),
 ('dhaka-grand-staycation','Dhaka staycation with pool','Dhaka, Bangladesh',(select id from public.destinations where slug='dhaka'),(select id from public.businesses where slug='dhaka-grand'),(select id from public.bank_cards where slug='scb-visa'),'Buy 1 Get 1','from ৳8,500','Save 50%','asset:deal-sylhet','{"Under ৳10k","Weekend","Couples","Hotels","Card offers"}','Second night free with breakfast and pool access.','Friday and Saturday nights only.','Standard Chartered cardholders.','+880 1700-000007','2027-01-31');

insert into public.experts (name, role, avatar_url, bio) values
 ('Rafi Ahmed','Card rewards analyst','asset:avatar-rafi','Helps travellers get the most from card points.'),
 ('Nusrat Jahan','Budget travel planner','asset:avatar-nusrat','Plans trips across Bangladesh on a tight budget.'),
 ('Tania Islam','Hotel revenue manager','asset:avatar-tania','Knows how hotel prices really move.'),
 ('Arif Hossain','Airline ticketing consultant','asset:avatar-arif','Finds the cheapest days to fly.');

insert into public.expert_tips (expert_id, body, created_at) values
 ((select id from public.experts where name='Rafi Ahmed'),'Book your flight with a card that runs a rewards programme. A ৳14,000 ticket can earn points worth about ৳3,000 — so the trip really costs you closer to ৳11,000.','2026-11-18 08:00+06'),
 ((select id from public.experts where name='Nusrat Jahan'),'Avoid Fridays and public holidays for Cox''s Bazar. The same hotel room is often 40% cheaper from Sunday to Wednesday, and the beach is far quieter.','2026-11-17 08:00+06'),
 ((select id from public.experts where name='Tania Islam'),'Check the price online first, then call the hotel. Most local resorts will match it and add breakfast, a late checkout or a room upgrade for free.','2026-11-16 08:00+06'),
 ((select id from public.experts where name='Arif Hossain'),'Dhaka to Bangkok fares are usually lowest six to eight weeks before departure. Search on a weekday morning and compare Tuesday and Wednesday flights.','2026-11-15 08:00+06');

-- 0001 scope public catalog read policies
DROP POLICY "Public read" ON public.businesses;
CREATE POLICY "Public read verified businesses" ON public.businesses FOR SELECT TO anon, authenticated USING (verified IS TRUE);
REVOKE SELECT ON TABLE public.businesses FROM anon, authenticated;
GRANT SELECT (id, slug, name, kind, logo_url, verified, destination_id, owner_id, website, created_at) ON public.businesses TO anon, authenticated;

DROP POLICY "Public read" ON public.experts;
CREATE POLICY "Public read verified experts" ON public.experts FOR SELECT TO anon, authenticated USING (verified IS TRUE);

DROP POLICY "Public read" ON public.bank_cards;
CREATE POLICY "Public read cards on published offers" ON public.bank_cards FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.offers o WHERE o.bank_card_id = bank_cards.id AND o.published IS TRUE));

DROP POLICY "Public read" ON public.destinations;
CREATE POLICY "Public read destinations with published content" ON public.destinations FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.offers o WHERE o.destination_id = destinations.id AND o.published IS TRUE)
  OR EXISTS (SELECT 1 FROM public.posts p WHERE p.destination_id = destinations.id AND p.published IS TRUE)
);

-- 0002 restrict public business columns
REVOKE SELECT (owner_id) ON TABLE public.businesses FROM anon, authenticated;

-- 0003 scope security sensitive checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL OR _user_id IS DISTINCT FROM auth.uid() THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    )
  END
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reaction_counts(_item_type text)
RETURNS TABLE (item_id uuid, total bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.item_id, count(*)
  FROM public.reactions AS r
  WHERE r.item_type = _item_type
    AND (
      (_item_type = 'post' AND EXISTS (
        SELECT 1 FROM public.posts AS p
        WHERE p.id = r.item_id AND p.published IS TRUE
      ))
      OR (_item_type = 'tip' AND EXISTS (
        SELECT 1 FROM public.expert_tips AS t
        WHERE t.id = r.item_id AND t.published IS TRUE
      ))
    )
  GROUP BY r.item_id
$$;

REVOKE ALL ON FUNCTION public.reaction_counts(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reaction_counts(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prevent_business_self_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.verified IS DISTINCT FROM OLD.verified
     AND auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only administrators may change business verification status';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_business_self_verification
BEFORE UPDATE OF verified ON public.businesses
FOR EACH ROW
EXECUTE FUNCTION public.prevent_business_self_verification();