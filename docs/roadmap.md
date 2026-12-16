# Roadmap — Personal OS

Stand: 14.12.2026

> Oben steht, was noch offen ist. Erledigtes ist unten archiviert (✅).
> Wird bei jedem Session-Ende gegen den Session-Log in `STATUS.md` abgeglichen.

---

## 🔜 Offen

### 🎹 Beats mit Claude für FL Studio (16.12.2026)

Beat 02 „Melodic“ liegt als Hörprobe, MIDI und Einzelspuren vor (Ordner siehe STATUS).

- [ ] Rückmeldung zum Klang, danach Melodie, Drums oder Sounds anpassen
- [ ] Danach Mixing und Mastering

### 🚴 Rad-App „München in 3D“ für den Rollentrainer — Plan steht (16.12.2026)

Eigene virtuelle Radwelt mit KICKR CORE, erste Strecke Karlsfeld–Ismaning. Plan, Stufen und offene Fragen: [konzept-rad-app.md](konzept-rad-app.md).
- [ ] OK für Stufe 1 (Trainer per Bluetooth verbinden) in einem eigenen Projektordner

### 🗺️ Karte als Startseite, alles im GTA-Stil (Stand 14.12.2026)

Plan in [konzept-karte.md](konzept-karte.md).
- [x] Stufe 1: Woche auf der Karte, Termine, Serien, Praxis-Infos, Bewerbung an mehrere
- [ ] Termine mit echtem Google-Schlüssel testen (anlegen, Serie ändern, löschen)
- [x] Stufe 2: Karte ist die Startseite, ganze Welt, altes Dashboard entfernt, Bereiche als Tabs (14.12.2026)
- [x] Stufe 3: Quests, Tagesquests, Sport mit Strecken, Leveln, Wochenquests und Erfolgen (14.12.2026)
- [x] Stufe 4: Rezepte und Einkaufsliste, Hobby-Projekte (14.12.2026), Plan in [hobbys.md](hobbys.md)
  - [ ] Mengen gleicher Zutaten zusammenrechnen
  - [ ] Nach vier Wochen Nutzung prüfen, welche Hobby-Funktionen wegkönnen (Mitte Januar 2027)
- [ ] Stufe 5: Fotoalben auf der Weltkarte (Export aus Lightroom)
- [ ] Stufe 6: Handy neu aufbauen (Heute, Karte, Plus, Einkauf, Mehr). Farben und Schrift sind schon umgestellt (14.12.2026)
- [x] Garmin- und Kalender-API hinter dem Login (14.12.2026)
- [ ] Athleten-Seiten (`/p`, `/api/p`) brauchen einen eigenen Zugang, bisher offen
- [ ] Zurückgestellt (14.12.2026, Runna wird gerade nicht gebraucht): Runna-Cron reparieren (GET statt POST, scheitert am Login)
- [ ] Stufe 7: Arbeit und Geld
- [x] Freunde, Supermärkte, grüne Praxen, Ebenen am Handy, Serien über Telegram (14.12.2026)
- [ ] Idee, noch nicht entschieden: Termine mit „Nam“ im Titel auch an seinem Symbol zeigen

### 🦷 Jobsuche (`/jobsuche`) im GTA-6-Stil — in Arbeit (Stand 14.12.2026)

Karte von München und Umland mit Praxen, Zuhause und FitX, dazu Status-Tracking, Mails lesen und senden.
Freigegebener Entwurf: `docs/entwuerfe/gta-style.html` (Beispieldaten).

**Entschieden:**
- Status `Offen` → `Beworben` → `Pending` → `Absage` / `Angebot`. Antwort einer Praxis setzt automatisch `Pending` („Möglicher Job", Dollarzeichen)
- Praxen kommen per Google-Takeout-Datei (Konto hopeocta) oder von Hand über ein Eingabefenster
- Mails: automatischer Abruf per Cron täglich 06:00 UTC, plus Abruf bei offener Seite (höchstens alle 10 min) und Knopf. Senden nur per Klick
- Leistungen: Claude recherchiert nur auf Klick. Interview-Termin → bestehende `createCalendarEvent()`
- API heißt `/api/jobs`, nicht `/api/p…`: alles unter `/p` und `/api/p` ist in `middleware.ts` ohne Passwort offen

**Fertig, aber noch nicht mit echten Daten getestet:**
- [x] Migration 0021 (in Supabase angewendet): `jobsuche_orte` (4 FitX-Studios eingetragen), `jobsuche_mails`, `gmail_auth`
- [x] `lib/jobsuche.ts`, `lib/gmail.ts`, Routen `/api/jobs/*`, Cron `/api/cron/job-mails`
- [x] `scripts/gmail-login.mjs` (Scopes `gmail.readonly` + `gmail.send`, Zugang landet in Supabase, keine neuen Env-Vars nötig)

**Nächste Session:**
- [x] Seite gebaut und lokal im Browser getestet, Tab JOBSUCHE ergänzt (14.12.2026), Doku in `docs/jobsuche.md`
- [x] Gmail verbunden, Mail-Abruf mit echten Mails getestet (14.12.2026)
- [x] Takeout-Import: 39 Praxen importiert (14.12.2026)
- [x] Route und Fahrzeiten getestet (14.12.2026)
- [x] Mail-Versand mit Anhang getestet, Empfang bestätigt (14.12.2026)
- [x] **Training auf der Karte (gebaut 14.12.2026):** letzter Fitnessbesuch sichtbar, dazu die Garmin-Aktivitäten der letzten 7 Tage (rollierend), mit Auswahl, welche angezeigt werden
  - Quelle: `garmin_activities` mit `user_id='me'`. Fitness = `strength_training`. Seite liest nur aus Supabase
  - Strecke einer Aktivität: bestehende Route `/api/garmin/activity-route/[id]` prüfen
  - Klären: Auswahl nach Sportart oder pro Aktivität? In welchem FitX trainiert er meistens (Garmin kennt das Studio nicht)?

**Danach:**
- [x] Button „Infos recherchieren“ (14.12.2026)
- [ ] Interview → Google Calendar (zurückgestellt, bis es Interview-Termine gibt)
- [x] Restliches Dashboard im GTA-Stil (14.12.2026)

**Konten (geklärt 14.12.2026):** Bewerbungen laufen komplett über das private Gmail-Konto des Nutzers (senden und empfangen, dort liegt auch das Angebot), **nicht** über hopeocta. Nur Google Maps / Takeout kommt von hopeocta. Bei `gmail-login.mjs` das private Konto auswählen.

**Offene Angaben vom Nutzer:** Adresse von Zuhause trägt er selbst ein.

**Google-Cloud-Setup:** fertig (Gmail-API, App `HoffmannCh` im Status „Test", angelegt im privaten Gmail-Konto, das auch als Testnutzer eingetragen ist (laut Nutzer), Desktop-Client `Personal_Os`). Im Status „Test" läuft die Anmeldung nach 7 Tagen ab, dann Login-Skript neu starten. „In Produktion" braucht URLs für Startseite + Datenschutz (`/privacy` existiert schon).

### ⏭️ Direkt für die nächste Session

- ✅ **Chat-Assistent für alle Athleten** — UteChat theme-aware, dark-Prop, läuft für p1/p2/p3. Route generisch.
- ✅ **OpenRouter-Modell** — auf Nemotron 550B (free) umgestellt.
- ✅ **Wochenpensum + Trainingsbereitschaft** — MarkusWochenpensum komplett neu (Plan-basiert, Sport-Kacheln, WHOOP, TP-Offline-Banner)
- ✅ **Markus TP-Optionals** — 11 fehlende Sessions hochgeladen, alle `[OPTIONAL]` im Titel
- ✅ **Slot-Check für freie Tage** — Button auf Desktop + Mobile, Haiku-Analyse mit Ampel + Einheitsempfehlung
- ✅ **TP-Sync Cron gefixt** — Cron-Auth war Query-Param statt Bearer-Header → nie automatisch gelaufen. Env-Var-Name `P_AUTH_COOKIE_P2` in DB korrigiert. Läuft ab jetzt täglich 06:30 UTC.
- [ ] **LTHR Feldtest Christoph** — 30min All-Out-Lauf (10min einlaufen, 30min Vollgas, Ø HF letzte 20min = LTHR) → aktueller Arbeitswert 162 bpm
- ✅ **Runna für `me` in `/m` integrieren** — Runna-Läufe werden täglich via Google Calendar iCal in `training_plan_sessions` (source='runna') geschrieben. ↻ Runna Button auf Mobile + Desktop für manuelles Refresh.
- [ ] **Arthur (p3) Garmin verbinden** — `node scripts/garmin-setup-person.mjs --person p3`, dann Athleten-Profil (Alter, HFmax, Zonen) in `persons` eintragen + Plan erstellen

**Nächste Ausbaustufen:**
- [ ] **Wechseltraining (T1/T2)** — ein Brick-Session mit expliziten T1/T2-Protokoll ergänzen
- [ ] **Erlabrunn-Triathlon: exakte Distanzen** — `node scripts/garmin-activity-hr.mjs 23246687349 --person p1` → Wechselzonen → `triathlon_races` updaten
- [ ] **4-Wochen-Compliance-Review (Ute)** — Ist-HF vs. Ziel-Zonen, erste sinnvolle Auswertung ~19.07.
- [ ] **Garmin-Workout-Versand** — zurückgestellt auf Eis
- [ ] **Markus: LTHR Rad genau bestimmen** — FTP-Test oder 20min All-Out → `persons` updaten

### 🏊 Athleten-PWA — Multi-Person Trainingsplan (19.06.2026, in Arbeit)

3 Personen als read-only Handy-Dashboards (PWA) + täglicher Garmin-Sync + Analyse + Plan-Generierung.
Trainings-Methodik aus 3-Linsen-Recherche festgezurrt (pyramidal für 60J/5-7h, polarisiert ab 10h, Masters max. 2 Intensiveinheiten/Woche, LTHR/FTP/CSS-Zonen aus Feldtests).

- ✅ Phase 1: DB-Migration 0016 (persons-Tabelle, Garmin-Unique-Keys, intensity_kind)
- ✅ Phase 2: Garmin-Client + Sync-Cron person-aware, Setup-Script
- ✅ Backfill-Infrastruktur: `backfill/route.ts` + `backfill-sleep/route.ts` person-aware + volle History (5J Aktivitäten, 4J Schlaf)
- ✅ Ute (p1): Login, Backfill, Garmin-Analyse, 14-Wochen-Plan, PWA live (`/p/p1`)
- ✅ PWA-Ausbau (21.06.): Touch-DnD, Wettkampf-Event + Taper, Outdoor-Alternative, Runna-Integration, Athleten-Profil, Krank-Knopf (3-Tage-Ramp) — alles auf Branch, PR #2 offen
- ✅ Markus (p2): TP-MCP, 1177 Workouts + 892 WHOOP-Einträge, HF-Zonen aus Daten, 92 Sessions v2, nautisches Theme PWA live
- 🔜 Markus p2: Chat-Assistent (analog UteChat)
- 🔜 Phase 6: Coach-Ansicht `app/coach/*` (Plan anpassen, Drag-and-drop)



### 🧹 Audit-Nachlauf — Entscheidungen offen (18.06.2026)
System-Audit durchgeführt + aufgeräumt (toter Code, Sync-Pfade gehärtet, Doku-Drift behoben — s. STATUS 18.06.). **Wartet auf Entscheidung:**
- **`/musik` + `/terminal`-Desktop** — als nicht genutzt eingestuft. Rausnehmen/archivieren oder behalten? (größerer Eingriff als Tot-Code, daher offen gelassen)
- **`daily_habits` / `/api/habits`** — Route ohne Aufrufer, Tabelle aber noch von `healthReview`+`/api/analyse` gelesen (liefert leer). Aufräumen würde Health-Review-Logik berühren.
- **Status-Badges** (Garmin/Revolut/Logbuch „zuletzt synct") — Sync-Frische im Dashboard sichtbar machen statt Vertrauenssache. Fürs Sport-Daten-Vertrauen sinnvoll, Frontend-Arbeit.
- **Fokus ab jetzt:** Triathlon/Sport, bald Zahnarzt-Arbeit, Projekte generell (statt Markt/Musik-Ausbau).

### ✅ Markt-Signale auf Dashboard + Mobile (18.06.2026)
`MarktSignalsCard` (Desktop Center) + `MMarktSignals` (Mobile) — Top Picks KZ/MF/LZ + Avoid-Liste. Aktualisiert sich nach jedem `dailymarket`/`deepmarket`-Run automatisch.

**Optional nächste Schritte:**
- Täglicher Cron der nur `delta_pct` (aktuelle Kurse) aller offenen Signale aktualisiert (~5 API Calls Yahoo Finance)
- `status = 'Closed'` Workflow für abgeschlossene Signale

### ✅ Mobile-App `/m` — fertig (Phasen 1–5, 15.–16.06.2026)

Eigener Handy-Startscreen unter `/m` (kein TopRail, Bottom-Nav, App-Gefühl via „Zum Home-Bildschirm").
Design: warmer Claude-Look + Retro + Hermes-Emblem, Jotform-Klarheit, Whoop-Logik für Fitness
(Schlaf als farbcodierter Score-Ring + Metrik-Kacheln). **3 Tabs:**
- **Heute** — Briefing kompakt: Schlaf/Erholung-Ring, „Heute dran" (fälligkeits-basiert via `/api/tasks`),
  Training (letzte 7 Tage + diese Woche geplant), Rückblick (gelernt/gegessen).
- **Erfassen** — Essen/Notiz per Text **oder Sprachnotiz** (Whisper → `/api/transcribe`), `/api/nutrition` + `/api/knowledge`.
- **Hermes** — Suche über eigene Daten (`/api/ask`); bei Dokument-Treffern „An Telegram senden"
  (neue Route + `lib/telegram.ts`-Refactor aus dem Webhook).

Phasen (alle erledigt): **1** Shell + Designsprache (Masthead, Bottom-Nav, 3 Seiten) ✅ ·
**2** Heute (Schlaf-Ring/Aufgaben/Training/Rückblick) ✅ · **3** Erfassen (Essen/Notiz + Sprache) ✅ ·
**4** Hermes (Suche + „An Telegram senden") ✅ · **5** PWA (Manifest, Hermes-Feder-Icons,
Home-Screen, Handy-Auto-Redirect, fixe Bottom-Nav) ✅.
Offen/optional als Nächstes: Email-Karte in „Heute" (siehe unten), Feinschliff am echten Gerät.

### 📧 Email-Posteingang im Dashboard — geplant (nach Mobile-App)

Recherche-Fazit: verbreitetes Feature (vgl. [Inbox Zero](https://github.com/elie222/inbox-zero), Homelab-Dashboards).
**Kein** voller Email-Client (Gmail/Mail können das besser) — stattdessen drei zugeschnittene Bausteine:
1. **Gefilterter Posteingang** — nur Handlungs-relevante Mails (Uni/LMU, Amt/Verwaltung, Finanzen), read-only Karte.
2. **Antworten via Claude-Entwurf** — Button erzeugt Antwort-Entwurf, User bestätigt/sendet (Gmail-API `gmail.send`/`compose`).
3. **Anhänge auto-ingest** — Mails mit Anhang (Befunde/Rechnungen/Kursscheine) → bestehende `_Eingang`→Wissens-Pipeline.
   Email wird damit 4. Eingangskanal neben Drop-Ordner/Telegram/Terminal.

Technik: Gmail-API + OAuth (Google-Cloud-Projekt, Consent-Screen, Refresh-Token in Supabase/Env, Token-Refresh auf Vercel).
Architektur-Regel beachten: kein Email-Fetch beim Page-Load — eigene API-Route, gecacht.
Auf dem Handy als **Karte in „Heute"** („Posteingang · wichtig"), nicht als 4. Tab.

### ✅ UI-Polish Phase 2 — Karten-Typografie (17.06.2026)

SleepCard: Score 3.5rem Serif bold, Body-Battery-Bar → progress-fill ok/warn/danger.
TrainingCard: Wochentotals 1.6rem bold. NutritionCard: Kalorien-Bar → progress-fill.
TasksCard: 2.25rem Apple-Stack. BriefingCard: Serif + lineHeight 1.75.

### ✅ Literatur — Deutsche Artikel-Aufbereitung + Obsidian-Sync (18.06.2026)

`sections_de` (4 Felder) bereits in Supabase + LiteraturCard Desktop. Neu: Mobile MLiteratur zeigt dieselben Tabs, Obsidian-Write pro Artikel bei Cron-Lauf (Montag 07:00 UTC).

### 00a. AI-Chat im Dashboard — Plan steht (17.06.2026)

Chat-Fenster direkt in `/m/chat` (Mobile-first, Desktop später) mit Drei-Schichten-Memory:
- **Working Memory** — Nachrichten nur im React State, nichts live in DB
- **Episodic Memory** — `chat_sessions` Tabelle: kompakter Summary (~200 Wörter) nach Session-Ende
- **Semantic Memory** — `user_memory` Tabelle: atomare Fakten + pgvector-Embedding

**Phasen:**
1. Chat-Grundgerüst + Streaming + Model-Selector (Claude Sonnet / GLM 5.2 / Haiku) + Compact-Button → `chat_sessions`
2. Memory-System: Auto-Fact-Extraktion → `user_memory`, About-Me hinterlegen, System-Prompt aus Memory zusammengesetzt
3. Daten-Tools: `get_training_data` (Garmin), `search_knowledge` (RAG), `get_today_habits`, `web_search` (Tavily Free)
4. Modi: `general` / `lernpartner` (Skill-Prompt 1:1 übernommen) / `training` (Coach-Prompt + Garmin-Kontext) / `research`
5. Erweitert: Bildgenerierung (CogView/Flux), Telegram-Bridge aus Chat heraus

**Kosten:** GLM Lite ~3-6$/Monat + bestehender Anthropic Key (pay-per-use) + Tavily Free (1000 Req/Monat)
**Wartet auf:** Z.ai API-Key (öffnet KW 25/26, Juni 2026)

### 00. Personal-OS-Plugin (Cowork) — Plan steht
Bestehende Abläufe (Tagesabschluss, Health-Review, Wissen-Sync, Briefing, Krankenblatt, Lernpartner)
als ein Plugin mit Slash-Commands bündeln. Detaillierter 4-Phasen-Plan: [plan-personal-os-plugin.md](plan-personal-os-plugin.md).
Wartet auf Phase-0-Entscheidungen.

### 0. Terminal — Obsidian-Integration Phase 2+3 (nächste Session)

**Phase 2 — Datei-Picker im Terminal:**
- Browse `Literatur/Wissen/` direkt im Terminal (Ordner expandieren, Dateien auswählen)
- Ausgewählte `.md`-Dateien per Obsidian Local API in den Chat-Kontext laden
- Ersetzt den Lernfach-Selektor für gezielte Lern-Sessions

**Phase 3 — Obsidian-Dateien aus Terminal schreiben:**
- Chat-Antwort als neue Notiz in Obsidian speichern (Ordner wählen)
- Bestehende Datei öffnen, editieren, direkt zurückspeichern

---

### 1. `/finanzen` ausbauen

- Erledigt: Monatsvergleich, Grundlast und Einmaliges, Kategorien, Fixkosten, Marktsignale.
- Offen: Töpfe für das Gehalt und „frei verfügbar bis Monatsende“, sinnvoll ab dem ersten Gehalt.

---

### 2. Vokabel-Lernansicht im Dashboard (optional)

- Einfache Ansicht: Übersicht über Decks, Anzahl Karten, Lernfortschritt.
- Aufbauend auf dem stabilen, deduplizierten Seed (IT↔DE).

**Ziel:** Lernfortschritt der Italienisch-Vokabeln auch im Dashboard sichtbar, nicht nur via Telegram.

---

### 3. Zahnarzt-Module — Praxisbürokratie & Abrechnungs-Analytics (später)

Bewusst vertagt bis Famulatur/PJ bzw. Assistenzzeit. Gerüst (Python-Infrastruktur, Supabase-Tabellen, Dashboard-Pattern) entsteht mit den Finanz- und Gesundheitsmodulen; die Zahnarzt-Module sind dann ein weiteres Plugin auf derselben Basis.

#### Kontext

Als angestellter Zahnarzt oder Praxisinhaber in Deutschland: zwei Abrechnungssysteme —
- **BEMA** (Bewertungsmaßstab zahnärztlicher Leistungen) — GKV-Patienten, quartalsweise über die KZV
- **GOZ** (Gebührenordnung für Zahnärzte) — PKV/Selbstzahler, nach Steigerungsfaktor (1,0–3,5fach)

Dazu: Quartalsabrechnung, Hygienedokumentation, Behandlungspläne, Röntgenaufzeichnungen, QM-Pflichten.
Datenquelle: CSV/XML-Export aus der Praxissoftware (Dampsoft, DS-Win, Evident etc.).
Prinzip: **Python verarbeitet → Claude interpretiert → Dashboard/Obsidian zeigt.**

#### Module

**Modul A — GOZ/BEMA Abrechnungs-Analyse**
- Import der Quartalsdaten als CSV.
- Häufigste Leistungsziffern (GOZ/BEMA), Umsatz pro Ziffer, Steigerungsfaktor-Verteilung bei GOZ.
- Ist-Abrechnung vs. theoretisches Potenzial (z.B. GOZ 4 immer 2,3fach obwohl 3,5fach möglich?).
- KZV-Plausibilitätsprüfung: Auffälligkeiten finden, bevor die KZV sie findet.

**Modul B — Recall & Terminauslastung**
- Recall-Rate, No-Show-Analyse (Wochentag/Uhrzeit), Auslastungskurve, Ø-Behandlungszeit pro Leistungsart.

**Modul C — Hygiene & Compliance-Checker**
- Röntgenaufzeichnungen vollständig (Indikation + Befund)? Behandlungspläne unterschrieben?
- DSGVO-Aufbewahrungsfristen, QM-Audits. Output: wöchentlicher Compliance-Report per Telegram.

**Modul D — Monatlicher Praxis-Report (Claude)**
- Python aggregiert KPIs, Claude schreibt Monatsbericht (Umsatz GKV vs. PKV, Top-5 Leistungen, Recall, Ausfälle, 1 Empfehlung). Landet in Obsidian + Telegram.

#### Supabase-Tabellen (geplant)

```sql
-- Abrechnungsdaten (Import aus Praxissoftware)
CREATE TABLE practice_billing (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quarter TEXT,              -- '2027-Q1'
  patient_id TEXT,           -- anonymisiert
  system TEXT,               -- 'GOZ' oder 'BEMA'
  ziffer TEXT,               -- Leistungsziffer z.B. '4' (GOZ) oder '01a' (BEMA)
  description TEXT,
  factor NUMERIC,            -- Steigerungsfaktor (nur GOZ)
  amount_eur NUMERIC,
  date DATE
);

-- Recall & Termine
CREATE TABLE practice_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date TIMESTAMPTZ,
  type TEXT,                 -- 'ZE', 'PA', 'KFO', 'Prophylaxe', 'Notfall', ...
  duration_min INT,
  showed_up BOOLEAN,
  patient_type TEXT          -- 'GKV' oder 'PKV'
);

-- Monatliche KPIs (vorberechnet)
CREATE TABLE practice_kpis (
  month TEXT PRIMARY KEY,    -- '2027-03'
  revenue_gkv NUMERIC,
  revenue_goz NUMERIC,
  appointments_total INT,
  no_show_rate NUMERIC,
  recall_rate NUMERIC,
  top_ziffern JSONB,
  computed_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Verbindung zum bestehenden System

| Bestehend | Neu (Zahnarzt) | Verbindung |
|---|---|---|
| HealthReview (monatlich) | Praxis-Report (monatlich) | Selbes Format, selber Cron-Mechanismus |
| `health_analysis_results` | `practice_kpis` | Selbes Prinzip: Python rechnet, Claude interpretiert |
| Telegram-Digest | Compliance-Report | Selber Telegram-Bot, neue Nachrichtenart |
| Obsidian Gesundheit/ | Obsidian Praxis/ | Selber Vault, neuer Unterordner |

**Wichtig:** Patientendaten kommen **anonymisiert** rein — nur Patient-ID (intern), keine Namen. DSGVO-konform von Anfang an.

#### Wann relevant
- **Ab Famulatur/PJ**: Recall-Analyse und Terminauslastung lassen sich schon üben.
- **Ab Assistenzzeit**: Abrechnungs-Analyse sofort nutzbar (CSV-Export aus Praxissoftware).
- **Praxiseröffnung/-kauf**: Alle Module produktiv.

---

## ✅ Erledigt (Archiv)

> Umgesetzt am 04.–05.06.2026. Details im Session-Log in [`STATUS.md`](STATUS.md).

### Laktattest & Leistungsdiagnostik in HealthReview ✅
Neuesten `health_labs`-Eintrag (Laktattest/Leistungsdiagnostik) zeitraum-unabhängig laden; HFmax, LT1/LT2, FTP, Critical Power extrahieren; im Report ausgeben und Trainingsdaten relativ zu diesen Schwellen auswerten (ergänzend zu Karvonen-HF-Zonen). → healthReview Phase 1.

### SER, Ernährung & Gewohnheiten ins HealthReview ✅
SER (Stress:Erholungs-Ratio) in `lib/healthReview.ts`; Warnlogik (SER > 2, HRV < Baseline ≥ 3 Tage, RHR +5 bpm, Body Battery < 30, ≥ 3 Nächte < 6 h); wöchentliche Kalorien/Protein aus `nutrition_logs`; `daily_habits`-Erfüllungsquoten. → healthReview Phase 2.

### Dashboard `/analyse` mit HealthReview verbinden ✅
`/api/analyse/recent` lädt letzte Reviews (`source LIKE 'health_review_%'`); Block „Letzte Reviews" auf `/analyse` mit Obsidian-Pfad; Button „Monatsbericht jetzt" (`/api/health-review/run`). → healthReview Phase 3.

### Korrelationen im HealthReview verfeinern ✅
ACWR > 1.4 + negativer HRV-Trend als Überlastungs-Cluster; Prüfungswochen (Kalender) × Schlaf × Stress × Trainingsvolumen; `fetchCalendarEvents`/`isExamEvent` wiederverwendet. → healthReview Phase 4.

### Italienisch-Vokabeln — Feinschliff ✅
Unique-Constraint + Deduplizierung (`front` + `deck_id`), bidirektional IT↔DE, Seed prüft beide Richtungen separat und ergänzt fehlende ohne Claude-Call. (Dashboard-Lernansicht → siehe „Offen 2".)

### Python-Analyseebene — Schritt 1–7 ✅
- **1** Migration 0010 (`revolut_transactions`, `expense_summaries`, `health_analysis_results`).
- **2** `analysis/revolut/sync.py` — CSV-Import + Claude-Kategorisierung → Supabase.
- **3** Dashboard `/finanzen` (Grundgerüst; Ausbau → „Offen 1").
- **4** Telegram Monats-Cron für Finanzen.
- **5** `analysis/health/correlations.py` — scipy Korrelationen (HRV↔ACWR etc.) → Supabase.
- **6** Korrelations-Block auf `/analyse` (numerische r-Werte ergänzen Claude-Text).
- **7** Enable Banking OAuth — automatischer Revolut-Sync (Production/Restricted). Re-Auth alle ~90 Tage manuell (ngrok + `setup_oauth.py`).

- [ ] Minijob-Karte: Karoglan, proBite und Steinborn/Doyé (Kieferorthopädie, Dachau) haben keine E-Mail/Website, bei Karoglan fehlt auch das Telefon; Umkreis München Nord und Olching/Gröbenzell gezielter absuchen. Nicht aufgenommen (keine belegte Zusatzqualifikation): Wachter, KOKO, Ender.
