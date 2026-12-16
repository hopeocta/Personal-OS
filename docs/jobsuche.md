# Karte (Startseite `/`)

Weltkarte im GTA-6-Stil, Startansicht München: die nächsten zwei Wochen mit Terminen, Praxen, Zuhause, FitX und eigene Orte, dazu Bewerbungsstatus und Mails.
Stand: 14.12.2026. Entwurf: `docs/entwuerfe/gta-style.html`.

## Bedienung

| Taste | Aktion |
|---|---|
| `E` | Nachrichten der gewählten Praxis (Mail lesen und senden) |
| `B` | Infos bearbeiten |
| `R` | Route von Zuhause setzen oder entfernen |
| `T` | Neuer Termin |
| `V` | 2D-/3D-Ansicht |
| `C` | Karte zentrieren |
| `X` | Menü öffnen oder schließen |
| `Esc` | Banner und Nachrichten schließen |

- **Nächste 2 Wochen** (Startansicht): alle Termine nach Tagen, auf der Karte als Schild mit Datum und Uhrzeit am Ort. Ohne gespeicherten Ort oder ohne Punkt auf der Karte stehen sie am Zuhause. Die Karte zoomt so, dass alle Orte mit Terminen und alle Praxen mit `Pending` oder `Angebot` im Bild sind. Ein Schild zeigt höchstens sieben Zeilen, Antippen zeigt alle. Sind es höchstens zwei Tage bis zum Termin, sitzt eine kleine Uhr am Symbol. Einzelne Tage wählt man im Kalender-Tab, nicht auf der Karte. Orte ohne Termin sind blass, Fahrzeiten gibt es für heute. Dazu Tagesquests, Erholungswerte (neuester Stand aus Garmin, mit Datum, falls nicht von heute) und „Woche zusammenfassen“ (Claude Haiku, nur auf Klick).
- **Letzte 7 Tage:** Die Startansicht listet die Garmin-Aktivitäten und zeichnet ihre Strecken. Ohne GPS (Halle, Kraft) gibt es keine Linie. Ein Klick zoomt auf die Strecke.
- **Hobbys:** laufende Projekte mit nächstem Schritt. Projekte mit Ort stehen beschriftet auf der Karte. Bearbeitet wird unter `/hobbys`.
- **Welt:** Herausgezoomt erscheint ein Globus. 3D-Häuser gibt es nur im Raum München. Eigene Orte lassen sich weltweit per Adresse suchen, Praxen nur in Deutschland.
- **Ein- und Ausblenden (nur Handy):** In der Übersicht stehen oben fünf Knöpfe: Termine, Sport (FitX, Sporttermine, Strecken), Jobs (Praxen), Freunde, Orte. Die Wahl bleibt auf dem Gerät gespeichert. Zuhause bleibt immer, ein Ort mit sichtbarem Termin auch. Als Sport zählt alles aus Garmin und dem Trainingsplan, jeder Termin im FitX oder mit einem Sportwort im Titel (`ebenen.ts`).
- **Am Handy:** unten ein Griff, der das Menü aufzieht, darunter die Leiste mit „Start“. Klick auf einen Termin öffnet ihn zum Ändern.
- **Termine** liegen im Google Kalender, nirgends sonst. Serien: täglich, Montag bis Freitag, jede oder alle zwei Wochen, monatlich. Änderungen gelten wahlweise für einen Termin oder die ganze Serie. „Wichtig“ macht den Punkt größer. Garmin- und Trainingsplan-Einträge sowie mehrtägige Termine sind nur lesbar.
- **Anlegen und Ändern braucht `GOOGLE_SERVICE_ACCOUNT_KEY`.** Fehlt der Schlüssel (lokal ist das so), werden Termine nur gelesen, über `GOOGLE_CALENDAR_ICAL_URL`. Die Seite zeigt dann einen Hinweis.
- **Quests:** Missionen mit Schritten zum Abhaken, optional mit Frist, Link und Ort auf der Karte. Ist der letzte Schritt abgehakt, erscheint „Mission erfüllt“. Beim Ändern behält ein Schritt Haken und Link nur, wenn sein Text gleich bleibt. Darunter stehen als Tagesquests höchstens drei fällige Aufgaben aus `recurring_tasks`.
- **Praxis anklicken** öffnet alle Infos zum Lesen: Fahrzeit mit Auto und Fahrrad, Leistungen, Öffnungszeiten, Kontakt, Termine, Notizen. Die Fahrzeiten sind Durchschnittswerte ohne aktuellen Verkehr.
- **Infos für alle Praxen:** „Infos für … Praxen holen“ unter „Bewerbungen“ recherchiert nacheinander alle Praxen ohne Infos, füllt nur leere Felder und speichert mit Quelle. Vorher zeigt eine Rückfrage Kosten und Dauer. Die Seite muss so lange offen bleiben.
- **Unterlagen:** Lebenslauf, Approbation und Zeugnis einmal hinterlegen („Bewerbung an mehrere“ → „Anhänge“). Bei der ersten Mail an eine Praxis sind sie automatisch angehakt, bei Antworten nicht. PDF, Word, JPG oder PNG, höchstens 10 MB pro Datei und 18 MB pro Mail.
- **Bewerbung an mehrere:** ein Entwurf, der sich selbst speichert, dazu Anhänge und angehakte Praxen. Jede Praxis bekommt eine eigene Mail, niemand sieht andere Empfänger. Gesendet wird erst nach einer zweiten Bestätigung. Der Entwurf füllt auch die erste Mail an eine einzelne Praxis vor.
- **Status:** `Offen` → `Beworben` → `Pending` → `Absage` / `Angebot`. Eine Antwort der Praxis setzt automatisch `Pending`, eine versendete Mail setzt `Offen` auf `Beworben`. `Pending` ist ein grüner Zahn, `Angebot` ein grünes Dollarzeichen, beide werden nie blass.
- **Supermärkte:** Typ `markt`, helles Feld mit Einkaufskorb wie „Grocery Store“ in GTA 6, immer farbig. Anlegen über „Ort hinzufügen“ → „Symbol auf der Karte“ → „Supermarkt“. Am Handy gehören sie zum Knopf „Orte“.
- **Freunde:** eigener Typ `freund`, rosa Feld mit den Anfangsbuchstaben. Unter „Persönlich“ → „Freund hinzufügen“, oder bei einem eigenen Ort unter „Symbol auf der Karte“ umstellen.
- **Praxen anlegen:** von Hand („Neue Praxis“) oder per Google-Takeout-Datei („Google Maps Import“, ZIP/JSON/CSV/KML). Die Datei wird im Browser gelesen, gespeichert werden nur die angehakten Orte. Bereits importierte Orte werden übersprungen. Fehlen Koordinaten in der Datei, berechnet `lib/takeout.ts` sie aus der S2-Zelle im Google-Link, ohne fremden Dienst. Erst wenn auch das nicht geht, fragt der Import OpenStreetMap. Ein Zuhause wird erkannt, aber nie automatisch angehakt.
- **Mails:** täglicher Cron um 06:00 UTC, dazu Abruf bei offener Seite (höchstens alle 10 Minuten) und per Knopf. Gesendet wird nur per Klick.
- **„Postfach“** zeigt alle Praxis-Mails, die jemand an dich geschrieben hat: ein Eintrag pro Praxis, neueste oben, Punkt = ungelesen. Absender ohne angelegte Praxis sind mit „unbekannt“ markiert. Anfragen über das Portal der Kammer (Absender `@blzk.de`) legen beim Abruf automatisch eine Praxis an (`lib/blzk.ts`): Name, E-Mail, Telefon und Website aus dem Text, der Standort nur bei eindeutigem Treffer auf OpenStreetMap. Kein Claude-Aufruf. Eine bekannte Praxis wird über ihre eingetragene E-Mail-Adresse erkannt. Eigene Bewerbungen an noch nicht angelegte Praxen stehen unter „Bewerbungen“ → „Gesendet, Praxis fehlt noch“.
- **„Infos recherchieren“** (im Fenster einer Praxis): Claude sucht Website, E-Mail, Telefon, Ansprechpartner, Adresse, Leistungen und Öffnungszeiten. Es füllt nur leere Felder und speichert nichts, du prüfst und klickst „Speichern“. Kosten etwa 4 bis 7 Cent pro Klick (Sonnet 5.5 mit Websuche).

## Dateien

| Datei | Zweck |
|---|---|
| `app/page.tsx`, `app/jobsuche/page.tsx` | Laden die Daten aus Supabase. `/` leitet Handys auf `/m` |
| `components/jobsuche/Erholung.tsx`, `Tagesquests.tsx`, `app/api/heute` | Bereich „Heute“ |
| `components/jobsuche/Jobsuche.tsx` | Zustand, Menü, Tastenkürzel |
| `components/jobsuche/JobKarte.tsx` | MapLibre-Karte, Pins, Infokarte, Route |
| `components/jobsuche/TerminFenster.tsx`, `woche.ts` | Termin anlegen und ändern, Zuordnung Termin → Ort |
| `components/jobsuche/Quests.tsx`, `lib/quests.ts`, `app/api/quests/**` | Quests anzeigen, prüfen, speichern (Tabelle `quests`) |
| `components/jobsuche/PraxisInfo.tsx` | Alle Infos einer Praxis zum Lesen |
| `components/jobsuche/ebenen.ts` | Ebenen der Handy-Karte zum Ein- und Ausblenden |
| `components/jobsuche/wege.ts` | Fahrzeiten und Routen (Auto, Fahrrad) |
| `components/jobsuche/BewerbungFenster.tsx`, `Unterlagen.tsx` | Bewerbung an mehrere, hinterlegte Dateien |
| `components/jobsuche/OrtFenster.tsx` | Ort anlegen, bearbeiten, löschen |
| `components/jobsuche/ImportFenster.tsx` | Takeout-Import |
| `components/jobsuche/MailHandy.tsx` | Mailverlauf und Versand |
| `components/jobsuche/icons.tsx`, `daten.ts`, `jobsuche.css` | Icons, API-Helfer, Stil (alles unter `.gta` / `g-*`) |
| `lib/takeout.ts` | Liest Takeout-Exporte |
| `lib/jobsuche.ts`, `lib/gmail.ts` | Server: Daten laden und prüfen, Gmail-Abruf und Versand |
| `lib/mailFormat.ts` | Baut die E-Mail (Umlaute, Absätze, Anhänge) |
| `lib/unterlagen.ts` | Dateien im privaten Bucket `documents` unter `bewerbung/` |
| `lib/termine.ts`, `app/api/termine/**` | Termine lesen, anlegen, ändern, löschen |
| `app/api/jobs/**`, `app/api/cron/job-mails` | API und Cron |

Die Kopfzeile mit den Tabs liegt für Karte und alle Bereiche in `components/gta/Rahmen.tsx`. Neue Tabs kommen nur dort hinein.

## Was an fremde Dienste geht

| Dienst | Daten | Wann |
|---|---|---|
| OpenFreeMap | Kartenausschnitt | beim Öffnen der Karte |
| Google Fonts | Abruf der Schriften | beim Öffnen der Seite |
| OpenStreetMap (Adresssuche) | Adresse oder Name des Ortes | Klick auf „Adresse suchen“, beim Import nur für Orte ohne Standort und ohne berechenbare Lage (nie für Zuhause) |
| Anthropic (Claude mit Websuche) | Name, Adresse, Website und Koordinaten der Praxis | Klick auf „Infos recherchieren“ |
| routing.openstreetmap.de | Koordinaten von Zuhause und Ziel, keine Namen | Route, Praxis öffnen oder Tag mit Terminen öffnen, nach einmaliger Zustimmung |
| Google Kalender | Titel, Zeit, Notiz und Ort des Termins (bei Zuhause nur das Wort) | Termin speichern |

## Einrichtung

1. Gmail verbinden, im Projektordner: `node scripts/gmail-login.mjs`. Im Browser das private Konto wählen, über das die Bewerbungen laufen. Solange die Google-App im Status „Test“ ist, muss das alle 7 Tage wiederholt werden.
2. Praxen importieren: Takeout-Export aus dem Konto mit den markierten Praxen, siehe Anleitung im Import-Fenster. Aus einem großen Export reichen die Ordner `Gespeichert` und `Maps (Meine Orte)`.
3. Zuhause eintragen: Menüpunkt „Persönlich“.

**See:** Typ `see`, hellblaues Feld mit Wellen, in der Ebene „Orte“. **Infokarten:** FitX mit Wochenzähler, Freunde mit Notiz-Beschreibung.

## Minijob-Ebene

Typ `minijob` in `jobsuche_orte` (Migration 0032). Pins: grüne Blase, „MJ“, $-Plakette (`.g-pin.mj`, `.g-ic.mj`). Eigene Ebene „Minijob“ (`ebenen.ts`). Verhalten wie Praxis (Infokarte, Status, Mailfenster, Gmail-Zuordnung), aber `MailHandy` nutzt eine eigene Vorlage (Zeile `me:minijob` in `jobsuche_vorlage`, `vorlageMinijob` in `JobDaten`) und hakt beim ersten Kontakt nur Dateien mit „Approbation“ im Namen an. Der Text wird pro Praxis im Mailfenster angepasst, die Vorlage selbst ist nur in Supabase änderbar. Nicht im Bewerbungsfenster (`praxen` filtert nur `praxis`). Mailfenster einer Praxis mit eingegangener Nachricht: Knopf „Neue Bewerbung an <Adresse> schreiben“ (`neu` in `MailHandy.tsx`) lässt die Vorlage laden und sendet ohne `antwort_auf` an die hinterlegte Adresse. Kam die letzte Nachricht von einer anderen Domain als die Praxis-Adresse (z. B. BLZK-Anzeigen-Weiterleitung), ist diese Bewerbung beim Öffnen schon vorbereitet (Vorlage plus Unterlagen), der Knopf stellt dann auf Antwort um. Quelle der Einträge: eigene Praxis-Website, E-Mails nur, wenn sie dort stehen.
