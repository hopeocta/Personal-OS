-- GPS-Strecken der Garmin-Aktivitäten, vereinfacht auf rund 8 m Genauigkeit.
-- linie: [[lng, lat], ...] oder null, wenn die Aktivität kein GPS hat.
create table if not exists garmin_strecken (
  activity_id bigint primary key,
  user_id text not null default 'me',
  linie jsonb,
  geholt_am timestamptz not null default now()
);
alter table garmin_strecken enable row level security;
drop policy if exists "deny all garmin_strecken" on garmin_strecken;
create policy "deny all garmin_strecken" on garmin_strecken for all using (false) with check (false);
