-- Hobbys: Projekte mit Phasen (Musik, Foto, Sonstiges) und Rezepte.
-- Ersetzt music_projects (war leer). Die alte Tabelle bleibt unbenutzt stehen.
create table if not exists hobby_projekte (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'me',
  hobby text not null check (hobby in ('musik', 'foto', 'sonstiges')),
  titel text not null,
  phase smallint not null default 0 check (phase between 0 and 4), -- 4 = fertig, Namen in components/hobbys/daten.ts
  naechster_schritt text,
  notiz text,
  link text,
  bpm smallint,
  tonart text,
  ort_id uuid references jobsuche_orte(id) on delete set null,
  woche date,                        -- Montag der Woche, für die das Projekt gewählt ist
  geparkt boolean not null default false,
  fertig_am timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists rezepte (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'me',
  titel text not null,
  zutaten text[] not null default '{}',
  zubereitung text,
  portionen smallint,
  link text,
  bewertung smallint check (bewertung between 1 and 5),
  gekocht integer not null default 0,
  gekocht_am date,
  geplant_am date,
  created_at timestamptz not null default now()
);
alter table hobby_projekte enable row level security;
alter table rezepte enable row level security;
drop policy if exists "deny all hobby_projekte" on hobby_projekte;
create policy "deny all hobby_projekte" on hobby_projekte for all using (false) with check (false);
drop policy if exists "deny all rezepte" on rezepte;
create policy "deny all rezepte" on rezepte for all using (false) with check (false);
