# Mobile-App `/m`

PWA-fähige Handy-Oberfläche unter `/m`. Auto-Redirect für mobile User-Agents (Ausstieg via `?desktop=1`).

---

## Architektur

| Schicht | Details |
|---|---|
| Route | `app/m/`: Start (`/m`), Erfassen, Hermes |
| Layout | `app/m/layout.tsx`: GTA-Hintergrund und `HandyLeiste` aus `components/gta/Rahmen.tsx` |
| Leiste | Start, Karte, Erfassen, Hermes, Mehr (Sport, Finanzen, Hobbys, Kalender, Wissen). Dieselbe auf Karte und Bereichen bis 640 px Breite |
| PWA | `app/manifest.ts`, Icons `public/icon-192/512.png`, `apple-touch-icon.png` |

Die Startseite zeigt nur, was heute zählt. Rad-Form und Wochenauswertung liegen unter Sport, Marktsignale unter Finanzen, Literatur und Notizen unter Wissen.

---

## Komponenten

### `MNextTraining` — Nächste Trainings
- Fetcht parallel `/api/training/plan?days=14` (plan-Sessions, gescopt auf `user_id='me'`) + `/api/calendar?days=14` (Kalender-Events)
- **Struktur (aus Utes PWA übernommen)**: 2 Wochen als **Tag-Slots** (Mo–So, „Diese/Nächste Woche"), vergangene Tage ausgeblendet, „heute" markiert, leere Tage zeigen „frei" und sind Drop-Ziele. Eigene Theme-Farben (CSS-Variablen `--sport-*`), **nicht** Utes Mint/Creme.
- **Emoji-Icons** je Sport (🏊🚴🏃🏋) statt nur farbiger Punkt
- **Touch-Drag-and-Drop**: ☰-Greifgriff je Karte → Pointer Events + `setPointerCapture` (iOS-tauglich), schwebende Karten-Kopie, Ziel-Slot hervorgehoben, Auto-Scroll. Loslassen über anderem Tag → optimistisches Update + `PATCH /api/training/session` (Rollback bei Fehler). Ersetzt die alten `−1/+1`-Buttons.
- **Optional-Einheiten**: `is_optional`-Sessions zeigen `➕ optional`-Badge und sortieren ans Tagesende. `is_event` → `🏁`, `intensity_kind` → `⚡`/`🎯`.
- Kalender-Events werden auf Lauf-Keywords gefiltert (`run`, `lauf`, `jog`, `marathon`, `pace`, `easy`, `tempo run` …) → Runna-Läufe aus Garmin-iCal
- **RUNNA-Badge**: calendar-Läufe sind `locked: true` → kein Greifgriff, kein Verschieben
- **Datum-Fix**: AllDay-Events aus Garmin-iCal kommen als UTC-Mitternacht (z.B. `2026-06-16T22:00Z` für DE-Termin am 17.6.) → `toLocaleDateString('en-CA')` gibt korrektes Berliner Datum
- **Details aus Runna-Titeln**: `description` ist im iCal null → Distanz per Regex `\((\d+[,.]\d*) km\)` extrahiert, Workout-Typ aus Titelformat `… - <Typ> (<Distanz>)` als Fallback
- **Rad Indoor/Outdoor-Toggle**: zeigt `watts_indoor` vs. HF/Tempo je nach Modus; `outdoor_alt` (Freitext) wird zusätzlich angezeigt

### `MTermine`, `MTagesquests` (`MStart.tsx`)
- Termine der nächsten sieben Tage aus `/api/termine`, zuerst vier, dann alle auf Klick
- Tagesquests, Erholung und Kraft sind dieselben Bausteine wie auf der Karte

### `MLetztesTraining`
- Letzte Garmin-Aktivität mit Werten, Strecke und Coach-Feedback auf Klick, startet zugeklappt

### `MCard`
- Kasten wie in den Bereichen, mit `zu` auf- und zuklappbar

---

## API-Routen

### `GET /api/training/plan?days=N`
- Liest `training_plan_sessions` ab heute für N Tage
- Sortiert nach `date`, `sort_order`

### `PATCH /api/training/session`
- Body: `{ id: string, date: string }` (YYYY-MM-DD)
- Verschiebt `training_plan_sessions.date` für eine Einheit
- Nur für plan-Sessions, nicht für Runna/Kalender-Events

### `GET /api/training/summary?days=N`
- Liest `garmin_activities` + `triathlon_races` parallel
- `multi_sport`-Aktivitäten: Splits aus `triathlon_races` (gleiche Date) → swim/bike/run getrennt
- Gibt `{ swimKm, bikeKm, runKm, totalHours, activities }` zurück

---

## Datenquellen für Trainingsplan

| Quelle | Sport | Wie |
|---|---|---|
| `training_plan_sessions` (source=plan) | swim, bike, strength, rest | `/api/training/plan` |
| Garmin-iCal (`GARMIN_ICAL_URL`) via `/api/calendar` | run (Runna) | Lauf-Keyword-Filter, `locked: true` |
| `triathlon_races` | swim/bike/run splits | Nur für multi_sport-Summary-Berechnung |

---

## Hinweise
- Garmin-iCal AllDay-Events: UTC-Mitternacht = Berliner Datum vom Folgetag → immer `toLocaleDateString('en-CA')` statt `.slice(0,10)` für allDay-Events
- Runna sendet keine `description` im iCal — Details kommen aus Titel-Parsing
- `multi_sport` in `garmin_activities` hat nur Gesamtdistanz; Splits kommen aus `triathlon_races` (muss manuell befüllt sein)
