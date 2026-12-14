-- Bestwerte im Krafttraining. Jeder Eintrag bleibt als Verlauf stehen, angezeigt wird der höchste.
create table if not exists bestwerte (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'me',
  uebung text not null,
  wert numeric(7,2) not null check (wert > 0),
  einheit text not null default 'kg' check (einheit in ('kg', 'kg pro Seite', 'Wdh', 'Sek', 'Watt')),
  wdh smallint check (wdh between 1 and 200),  -- Wiederholungen mit diesem Gewicht, freiwillig
  datum date not null,
  created_at timestamptz not null default now()
);
alter table bestwerte enable row level security;
drop policy if exists "deny all bestwerte" on bestwerte;
create policy "deny all bestwerte" on bestwerte for all using (false) with check (false);
