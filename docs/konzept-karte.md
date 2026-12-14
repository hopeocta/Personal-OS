# Konzept: Die Karte als Hauptfenster

Stand: 14.12.2026. **Vorschlag, noch nichts davon gebaut** (außer: Tab heißt „Karte“, Jobsuche läuft).

## Leitidee

Die Karte ist der Hintergrund, alles andere liegt als Fenster darüber. Auf die Karte kommt nur, was einen Ort hat
(Arbeit, Gym, Treffen, Praxen, Fotospots). Rezepte, Geld und Musik haben keinen Ort und öffnen sich als Fenster links.

Drei Regeln, damit es leicht bleibt:
1. **Ein Blick:** Was steht heute an, wo, wann muss ich los?
2. **Zwei Klicks:** Jede häufige Aktion braucht höchstens zwei Klicks.
3. **Eine Quelle:** Jede Information wird einmal eingetragen. Termine leben im Google Kalender, das OS zeigt und ändert sie.

## Was andere gut machen

| Vorbild | Idee | Übernahme |
|---|---|---|
| CalendarMap, Google Maps | Termine als Punkte auf der Karte | Termine mit Ort erscheinen für den gewählten Tag |
| Apple Kalender | Wegzeit und „Zeit zum Losgehen“ | Wegzeit ab Zuhause am Termin |
| Structured | Der Tag als eine senkrechte Zeitleiste | Ansicht „Heute“ am Handy |
| Sunsama | Kurze geführte Planung | Sonntags die Woche in zwei Minuten prüfen |
| Mealie, Tandoor | Rezepte direkt auf die Einkaufsliste, Mengen zusammengezählt | Mehrfachauswahl mit Portionen |
| Orange Slice, Enveloop | Gehalt am Zahltag in Töpfe verteilen, „frei verfügbar“ zeigen | Geld-Fenster |

Grundlage sind Suchergebnisse und App-Beschreibungen, die Apps wurden nicht selbst getestet.

## Aufbau am PC

- **Links:** sechs Bereiche: Heute, Woche, Arbeit, Essen, Geld, Freizeit
- **Mitte:** Karte mit den Orten des gewählten Tages
- **Unten:** Leiste mit den nächsten sieben Tagen. Klick auf einen Tag zeigt dessen Orte
- **Oben rechts:** eine Zahl, die zum Bereich passt (mögliche Jobs, frei verfügbares Geld)
- Analyse, Terminal und Wissen bleiben erreichbar, aber unter „Mehr“

## Aufbau am Handy (`/m`)

Vier Tabs und ein Plus: **Heute, Karte, (+), Einkauf, Mehr**.
- **Heute:** Zeitleiste mit Terminen, Sport, Aufgaben. Schlaf klein darüber
- **Karte:** gleiche Karte, Infos als Blatt von unten
- **Plus:** Termin, Essen, Notiz, Einkauf, auch per Sprache (Spracheingabe gibt es schon)
- **Einkauf:** Liste zum Abhaken im Laden
- **Mehr:** Hermes, Geld, Training, Literatur, Marktsignale

Die lange Startseite wird damit kurz. Es geht nichts verloren, es zieht nur nach „Mehr“ um.

## Bereiche

### Woche und Termine
- Termine anlegen, ändern und löschen, dazu Serien („Gym, jeden Samstag 9 Uhr, FitX …“)
- Jeder Termin kann einen gespeicherten Ort haben. „Wichtig“ macht den Punkt auf der Karte größer
- Speicherort ist der Google Kalender, dadurch kommen Erinnerungen am iPhone ohne eigene Technik
- Vorhanden: Termine lesen (iCal) und anlegen (`createCalendarEvent`). Fehlt: Serien, Ändern, Löschen, Ort

### Essen
- Rezepte mit Zutaten, Mengen, Portionen und Schlagworten
- Mehrere Rezepte anklicken, Portionen einstellen, „Auf die Einkaufsliste“
- Gleiche Zutaten werden per Code addiert, sortiert nach Supermarkt-Bereich. Keine KI, keine Kosten
- Liste kommt per Telegram aufs Handy und steht im Tab „Einkauf“ zum Abhaken
- Vorhanden: Einkaufsliste per Telegram (`knowledge_entries`, `source='einkauf'`), sie wird weiterverwendet
- Optional: Rezept aus Link oder Foto einlesen (Claude Haiku, nur auf Klick)

### Arbeit
- Heute: Jobsuche. Mit einer Zusage wird aus der Praxis dein Arbeitsplatz
- Arbeitszeiten als Serie oder Dienstplan, Wegzeit, Stunden pro Woche, Urlaubstage

### Geld
- Am Zahltag das Gehalt auf selbst festgelegte Töpfe verteilen (z.B. Miete, Sparen, Freizeit)
- Eine große Zahl: frei verfügbar bis Monatsende
- Ausgaben kommen aus der vorhandenen Revolut-Anbindung. Das OS überweist nichts
- Einschränkung: Die Bankverbindung muss etwa alle 90 Tage erneuert werden

### Freizeit
- Sport: letzter Gym-Besuch, Garmin-Strecken der letzten sieben Tage, geplante Einheiten
- Fotografie: Fotospots auf der Karte mit Notiz und bester Tageszeit
- Musik: aktuelle Projekte als Fenster (vorhanden)

## Reihenfolge

| Stufe | Inhalt | Warum an dieser Stelle |
|---|---|---|
| 1 | Woche auf der Karte, Serien, Orte an Terminen | Arbeit, Sport und Treffen bauen darauf auf |
| 2 | Rezepte und Einkaufsliste | Unabhängig, sofort im Alltag nützlich |
| 3 | Handy: neue Tabs, Heute als Zeitleiste, Karte | Braucht Stufe 1 und 2 als Inhalt |
| 4 | Sport und Fotospots auf der Karte | Daten sind größtenteils da |
| 5 | Arbeit und Geld | Erst sinnvoll mit Job und Gehalt |

Nach jeder Stufe: testen und eine Woche benutzen, dann entscheiden, ob die nächste noch passt.

## Laufende Kosten

Stufen 1 bis 5 brauchen im Betrieb keine KI. Kosten entstehen nur auf Klick: Praxis-Recherche (4 bis 7 Cent)
und später eventuell Rezept-Import (geschätzt unter 1 Cent). Alles andere nutzt vorhandene Dienste.

## Offene Entscheidungen

- [ ] Mit welcher Stufe anfangen?
- [ ] In welchem FitX samstags um 9 Uhr?
- [ ] Soll die Handy-Version den dunklen GTA-Stil der Karte bekommen oder hell bleiben?
