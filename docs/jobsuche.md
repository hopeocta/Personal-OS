# Jobsuche (`/jobsuche`)

Karte von München und Umland im GTA-6-Stil: Praxen, Zuhause und FitX, dazu Bewerbungsstatus und Mails.
Stand: 14.12.2026. Entwurf: `docs/entwuerfe/gta-style.html`.

## Bedienung

| Taste | Aktion |
|---|---|
| `E` | Nachrichten der gewählten Praxis (Mail lesen und senden) |
| `B` | Infos bearbeiten |
| `R` | Route von Zuhause setzen oder entfernen |
| `V` | 2D-/3D-Ansicht |
| `C` | Karte zentrieren |
| `X` | Menü öffnen oder schließen |
| `Esc` | Banner und Nachrichten schließen |

- **Status:** `Offen` → `Beworben` → `Pending` → `Absage` / `Angebot`. Eine Antwort der Praxis setzt automatisch `Pending`, eine versendete Mail setzt `Offen` auf `Beworben`.
- **Praxen anlegen:** von Hand („Neue Praxis“) oder per Google-Takeout-Datei („Google Maps Import“, ZIP/JSON/CSV/KML). Die Datei wird im Browser gelesen, gespeichert werden nur die angehakten Orte. Bereits importierte Orte werden übersprungen. Fehlen Koordinaten in der Datei, berechnet `lib/takeout.ts` sie aus der S2-Zelle im Google-Link, ohne fremden Dienst. Erst wenn auch das nicht geht, fragt der Import OpenStreetMap. Ein Zuhause wird erkannt, aber nie automatisch angehakt.
- **Mails:** täglicher Cron um 06:00 UTC, dazu Abruf bei offener Seite (höchstens alle 10 Minuten) und per Knopf. Gesendet wird nur per Klick.
- **„Postfach“** zeigt alle Praxis-Mails, die jemand an dich geschrieben hat: ein Eintrag pro Praxis, neueste oben, Punkt = ungelesen. Absender ohne angelegte Praxis sind mit „unbekannt“ markiert. Eine bekannte Praxis wird über ihre eingetragene E-Mail-Adresse erkannt. Eigene Bewerbungen an noch nicht angelegte Praxen stehen unter „Bewerbungen“ → „Gesendet, Praxis fehlt noch“.
- **„Infos recherchieren“** (im Fenster einer Praxis): Claude sucht Website, E-Mail, Telefon, Ansprechpartner, Adresse und Leistungen. Es füllt nur leere Felder und speichert nichts, du prüfst und klickst „Speichern“. Kosten etwa 4 bis 7 Cent pro Klick (Sonnet 5.5 mit Websuche).

## Dateien

| Datei | Zweck |
|---|---|
| `app/jobsuche/page.tsx` | Lädt die Daten aus Supabase |
| `components/jobsuche/Jobsuche.tsx` | Zustand, Menü, Tastenkürzel |
| `components/jobsuche/JobKarte.tsx` | MapLibre-Karte, Pins, Infokarte, Route |
| `components/jobsuche/OrtFenster.tsx` | Ort anlegen, bearbeiten, löschen |
| `components/jobsuche/ImportFenster.tsx` | Takeout-Import |
| `components/jobsuche/MailHandy.tsx` | Mailverlauf und Versand |
| `components/jobsuche/icons.tsx`, `daten.ts`, `jobsuche.css` | Icons, API-Helfer, Stil (alles unter `.gta` / `g-*`) |
| `lib/takeout.ts` | Liest Takeout-Exporte |
| `lib/jobsuche.ts`, `lib/gmail.ts` | Server: Daten laden und prüfen, Gmail-Abruf und Versand |
| `app/api/jobs/**`, `app/api/cron/job-mails` | API und Cron |

Die Seite hat eine eigene Kopfzeile statt `TopRail`. Neue Tabs müssen deshalb in `TopRail.tsx` **und** `Jobsuche.tsx` eingetragen werden.

## Was an fremde Dienste geht

| Dienst | Daten | Wann |
|---|---|---|
| OpenFreeMap | Kartenausschnitt | beim Öffnen der Karte |
| Google Fonts | Abruf der Schriften | beim Öffnen der Seite |
| OpenStreetMap (Adresssuche) | Adresse oder Name des Ortes | Klick auf „Adresse suchen“, beim Import nur für Orte ohne Standort und ohne berechenbare Lage (nie für Zuhause) |
| Anthropic (Claude mit Websuche) | Name, Adresse, Website und Koordinaten der Praxis | Klick auf „Infos recherchieren“ |
| router.project-osrm.org | Koordinaten von Zuhause und Praxis | Route setzen, nach einmaliger Zustimmung |

## Einrichtung

1. Gmail verbinden, im Projektordner: `node scripts/gmail-login.mjs`. Im Browser das private Konto wählen, über das die Bewerbungen laufen. Solange die Google-App im Status „Test“ ist, muss das alle 7 Tage wiederholt werden.
2. Praxen importieren: Takeout-Export aus dem Konto mit den markierten Praxen, siehe Anleitung im Import-Fenster. Aus einem großen Export reichen die Ordner `Gespeichert` und `Maps (Meine Orte)`.
3. Zuhause eintragen: Menüpunkt „Persönlich“.
