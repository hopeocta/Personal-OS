-- Praxis-Infos aus der Recherche und eine Bewerbungsvorlage.
-- Die Unterlagen selbst liegen im privaten Storage-Bucket "documents" unter bewerbung/.
alter table jobsuche_orte
  add column if not exists oeffnungszeiten text,
  add column if not exists quelle text,                 -- Seite, von der die Infos stammen
  add column if not exists recherchiert_am timestamptz;

create table if not exists jobsuche_vorlage (
  user_id text primary key default 'me',
  betreff text not null default '',
  text text not null default '',
  updated_at timestamptz not null default now()
);
alter table jobsuche_vorlage enable row level security;
drop policy if exists "deny all jobsuche_vorlage" on jobsuche_vorlage;
create policy "deny all jobsuche_vorlage" on jobsuche_vorlage for all using (false) with check (false);
