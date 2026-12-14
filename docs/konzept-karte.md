# Konzept: Dein Leben als Karte

Stand: 14.12.2026. Gebaut: Jobsuche, Woche auf der Karte, Praxis-Infos, Bewerbung an mehrere (siehe [jobsuche.md](jobsuche.md)).
Alles Weitere hier ist **Planung**.

## Leitidee

Die Karte ist die Startseite und der Ausgangspunkt für alles. Das alte Dashboard geht darin auf, alles im GTA-Stil.
Dinge mit Ort stehen auf der Karte (Praxen, Gym, Strecken, Fotos, Treffen), alles andere öffnet sich als Fenster darüber.

1. **Ein Blick:** Was steht heute an, wo, wann muss ich los?
2. **Zwei Klicks:** Jede häufige Aktion braucht höchstens zwei Klicks.
3. **Eine Quelle:** Jede Information wird einmal eingetragen. Termine leben im Google Kalender.
4. **Das Spiel zählt selbst:** Quests haken sich aus echten Daten ab. Kein zusätzliches Eintragen für Punkte.

## Was aus dem alten Dashboard wird

| Bisher | Künftig auf der Karte |
|---|---|
| Home: Briefing, Aufgaben, Schlaf | Bereich „Heute“ |
| Kalender | Wochenleiste (gebaut), Monatsansicht als Fenster |
| Training, Analyse | Bereich „Sport“ mit Strecken auf der Karte, Analyse als Fenster |
| Finanzen | Bereich „Geld“, große Zahl oben rechts |
| Musik | Bereich „Hobbys“ |
| Literatur, Marktsignale, Wissen | unter „Mehr“ |
| Home: Ernährung, Schnellerfassung, Athleten-Übersicht | noch nicht festgelegt. Vorschlag: „Essen“, Plus-Knopf, „Sport“ |
| Terminal | ausgeblendet (14.12.2026), Seite und Verbindung bleiben |

Die alten Seiten bleiben erreichbar, bis ihr Inhalt umgezogen ist. Erst dann wird die Karte zur Startseite `/`.

## Quests, Level, Erfolge

| Baustein | Beispiel | Woher die Daten kommen |
|---|---|---|
| **Tagesquest** (höchstens 3) | „Gym um 19 Uhr“, „Etwas Neues kochen“ | Kalender, Trainingsplan, Aufgaben |
| **Wochenquest** | „2 Krafteinheiten“, „3 Praxen anschreiben“ | Garmin, gesendete Bewerbungen |
| **Hauptmission** | „Job finden“, „Triathlon“ mit Etappen | Bewerbungsstatus, Trainingsplan |
| **Fähigkeiten mit Level** | Ausdauer, Kraft, Kochen, Fotografie, Musik, Karriere | Summe der erledigten Dinge |
| **Erfolge** | „100 km geschwommen“, „10 Gerichte gekocht“, „Erste Zusage“ | einmalig, mit Banner wie bei „Job klar“ |

**Sport:** Strecken der letzten sieben Tage als Linien auf der Karte, letzter Gym-Besuch am Studio.
Dazu „Gebiete aufdecken“: Wo du gelaufen oder gefahren bist, färbt sich die Karte.
Bei schlechter Erholung (HRV, Schlaf) ist Ruhe die Quest, damit das Spiel nicht zum Übertraining treibt.

**Bewusst weggelassen:** Strafen, Ranglisten, Streaks, die bei einem freien Tag auf null fallen, und Punkte fürs bloße Öffnen der App.

### Woher die Ideen stammen
- [LifeUp](https://www.androidauthority.com/best-life-rpg-apps-1037041/): eigene Fähigkeiten und Belohnungen statt fester Regeln
- Habitica: Alltagsaufgaben als Quests
- [Stride](https://apps.apple.com/us/app/stride-walking-running-game/id1526274172) und [Tiles](https://apps.apple.com/us/app/-/id6753957721): Karte durch Bewegung aufdecken
- [Preprint der Lancaster University](https://eprints.lancs.ac.uk/236648/1/manuscript.pdf): negative Effekte einer Wettbewerbs-App fielen bei einer Variante zum Selbst-Erkunden geringer aus
- [GTA 6](https://allthings.how/gta-6-activities-and-minigames-everything-you-can-do-in-leonida/): Fitness und Freizeit als Aktivitäten in der Welt (Presseberichte)

Grundlage sind Suchergebnisse und App-Beschreibungen, die Apps wurden nicht getestet und die Studie nur in der Zusammenfassung der Suche gesehen.

## Weltkarte und 3D

- **3D-Gebäude:** gibt es schon. Ab nahem Zoom erscheinen Häuser als Silhouetten mit ungefähr echter Höhe
- **Ganze Welt:** Die Kartendaten decken bereits die ganze Welt ab, nur eine Abdeckung blendet alles außerhalb von München aus. Sie muss weg
- Die 3D-Häuser kämen dann weltweit mit. Nur für München einschalten ist möglich und spart am Handy Leistung
- Einzelne Wahrzeichen als echte 3D-Modelle wären möglich, sind aber viel Aufwand für wenig Nutzen. Vorerst nicht
- Weit herausgezoomt kann die Karte als Globus erscheinen (MapLibre ab Version 5)

## Fotoalben und Adobe

- Ein Album ist ein Punkt auf der Karte („Rom 2025“), ein Klick öffnet die Bilder. Nah herangezoomt sitzen Fotos an ihrem Aufnahmeort
- **Automatische Verbindung zu Lightroom: voraussichtlich nein.** Die Schnittstelle ist laut [Adobe](https://developer.adobe.com/lightroom/lightroom-api-docs/getting-started/authenticate-customers) nur für registrierte Partner, für private Projekte ist die Freigabe unklar
- **Stattdessen:** Album in Lightroom als JPG mit Ortsdaten exportieren, im Dashboard hineinziehen. Der Standort wird aus dem Bild gelesen. Bilder ohne Standort setzt man per Klick auf die Karte
- Gespeichert werden nur verkleinerte Bilder in einem privaten Speicher, Originale bleiben in Lightroom
- Photoshop braucht keine Anbindung. Fotografie zählt als Fähigkeit: Album angelegt, Fotospot besucht

## Weitere Bereiche

### Essen
- Rezepte mit Zutaten, Mengen, Portionen. Mehrere anklicken, Portionen einstellen, „Auf die Einkaufsliste“
- Gleiche Zutaten werden per Code addiert, keine KI, keine Kosten. Die Liste kommt per Telegram und steht am Handy zum Abhaken
- Vorhanden: Einkaufsliste per Telegram (`knowledge_entries`, `source='einkauf'`)

### Arbeit
- Mit einer Zusage wird aus der Praxis dein Arbeitsplatz: Arbeitszeiten als Serie, Wegzeit, Stunden, Urlaubstage

### Geld
- Am Zahltag das Gehalt auf selbst festgelegte Töpfe verteilen, dazu eine große Zahl: frei verfügbar bis Monatsende
- Ausgaben kommen aus der Revolut-Anbindung (Anmeldung etwa alle 90 Tage erneuern). Das OS überweist nichts

### Handy (`/m`)
- Vier Tabs und ein Plus: **Heute, Karte, (+), Einkauf, Mehr**. Heute ist eine Zeitleiste mit Terminen und Quests

## Reihenfolge

| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | Woche auf der Karte, Termine, Serien, Praxis-Infos, Bewerbungen | gebaut |
| 2 | Karte wird Startseite: Bereich „Heute“, ganze Welt, alte Seiten umziehen | offen |
| 3 | Sport und Quests: Strecken, Level, Erfolge | Quest-Liste gebaut, Rest offen |
| 4 | Rezepte und Einkaufsliste | offen |
| 5 | Fotoalben auf der Weltkarte | offen |
| 6 | Handy im neuen Stil | offen |
| 7 | Arbeit und Geld | sinnvoll mit Job und Gehalt |

Nach jeder Stufe: testen, benutzen, dann entscheiden, ob die nächste noch passt.

## Laufende Kosten

Alle Stufen laufen ohne KI. Kosten entstehen nur auf Klick: Praxis-Recherche (4 bis 7 Cent pro Praxis), später eventuell Rezept-Import.

## Offene Entscheidungen

- [ ] Welches FitX ist dein Stammstudio?
- [ ] Welche Fähigkeiten sollen ein Level haben?
- [ ] Handy ebenfalls dunkel im GTA-Stil? („alles im GTA-Stil“ spricht dafür)
