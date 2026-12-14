-- Quests: einmalige Aufgaben mit Schritten, optional an einen Ort auf der Karte gebunden.
-- Wiederkehrende Aufgaben bleiben in recurring_tasks.
create table if not exists quests (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'me',
  titel text not null,
  notiz text,
  schritte jsonb not null default '[]'::jsonb,   -- [{ text, erledigt, url }]
  ort_id uuid references jobsuche_orte(id) on delete set null,
  faellig date,
  wichtig boolean not null default false,
  erledigt_am timestamptz,
  created_at timestamptz not null default now()
);
alter table quests enable row level security;
drop policy if exists "deny all quests" on quests;
create policy "deny all quests" on quests for all using (false) with check (false);
