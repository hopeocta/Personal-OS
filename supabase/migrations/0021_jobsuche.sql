-- Jobsuche: Orte auf der Karte (Praxen, FitX, Zuhause), Praxis-Mails, Gmail-Zugang.
-- Alle drei Tabellen nur für den Service Role Key (RLS an, deny all).

create table if not exists jobsuche_orte (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'me',
  typ text not null default 'praxis' check (typ in ('praxis', 'fitx', 'zuhause')),
  name text not null,
  adresse text,
  lat double precision,
  lng double precision,
  website text,
  email text,
  telefon text,
  ansprechpartner text,
  fahrtweg text,
  leistungen text,
  status text not null default 'Offen'
    check (status in ('Offen', 'Beworben', 'Pending', 'Absage', 'Angebot')),
  notizen text,
  interview_am timestamptz,
  google_url text,                       -- Herkunft + Schutz vor doppeltem Import
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, google_url)
);

-- Es gibt nur ein Zuhause.
create unique index if not exists jobsuche_orte_ein_zuhause
  on jobsuche_orte (user_id) where typ = 'zuhause';

create table if not exists jobsuche_mails (
  id text primary key,                   -- Gmail-Message-ID
  user_id text not null default 'me',
  thread_id text not null,
  praxis_id uuid references jobsuche_orte (id) on delete set null,
  richtung text not null check (richtung in ('ein', 'aus')),
  von_name text,
  von_email text,
  an_email text,
  betreff text,
  text text,
  rfc_message_id text,                   -- für Antworten im selben Thread
  gesendet_am timestamptz not null,
  gelesen boolean not null default false,
  ignoriert boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists jobsuche_mails_praxis_idx on jobsuche_mails (praxis_id, gesendet_am);

create table if not exists gmail_auth (
  user_id text primary key default 'me',
  email text not null,
  client_id text not null,
  client_secret text not null,
  refresh_token text not null,
  letzter_sync timestamptz,
  fehler text,
  updated_at timestamptz not null default now()
);

alter table jobsuche_orte enable row level security;
alter table jobsuche_mails enable row level security;
alter table gmail_auth enable row level security;

drop policy if exists "deny all jobsuche_orte" on jobsuche_orte;
create policy "deny all jobsuche_orte" on jobsuche_orte for all using (false) with check (false);
drop policy if exists "deny all jobsuche_mails" on jobsuche_mails;
create policy "deny all jobsuche_mails" on jobsuche_mails for all using (false) with check (false);
drop policy if exists "deny all gmail_auth" on gmail_auth;
create policy "deny all gmail_auth" on gmail_auth for all using (false) with check (false);

-- FitX-Studios im Raum München (Quelle: OpenStreetMap).
insert into jobsuche_orte (typ, name, adresse, lat, lng, google_url) values
  ('fitx', 'FitX Landaubogen', 'Landaubogen 1, 81373 München', 48.129797, 11.532128, 'osm:fitx-landaubogen'),
  ('fitx', 'FitX Putzbrunner Straße', 'Putzbrunner Straße 73, 81739 München', 48.096841, 11.645959, 'osm:fitx-putzbrunner'),
  ('fitx', 'FitX Ingolstädter Straße', 'Ingolstädter Straße 172, München', 48.204705, 11.587189, 'osm:fitx-ingolstaedter'),
  ('fitx', 'FitX Lenbachplatz', 'Lenbachplatz 4, München', 48.141486, 11.568342, 'osm:fitx-lenbachplatz')
on conflict (user_id, google_url) do nothing;
