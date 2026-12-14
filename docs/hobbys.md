# Hobbys: Plan und Bedienung

Stand: 14.12.2026. Gebaut: Projekte (`/hobbys`), Kochen (`/hobbys/kochen`), Bereich „Hobbys“ auf der Karte.

## Wofür das OS da ist, und wofür nicht

FL Studio, Lightroom und Photoshop bleiben die Werkzeuge. Das OS merkt sich nur, **woran du gerade bist und was der nächste kleine Schritt ist**. So kannst du nach drei Wochen Pause ohne langes Suchen weitermachen.

Bewusst nicht gebaut: Streaks, Strafen, Ranglisten, Pflichttermine und Zeiterfassung.

## Der Ablauf

1. **Einfall:** in einem Satz festhalten. Unterwegs per Telegram (Text schicken, „Musik“ tippen), am PC unter `/hobbys`.
2. **Einmal pro Woche:** ein Projekt mit „Diese Woche“ auswählen. Ein Tag muss nicht feststehen. Am Wochenende verfällt die Auswahl ohne Folgen.
3. **Hinsetzen:** den nächsten Schritt lesen, machen, den folgenden notieren. „Weiter zu …“ setzt die nächste Phase und schlägt ihren ersten Schritt vor.
4. **Höchstens drei offen:** Ab vier laufenden Projekten kommt ein Hinweis. Gesperrt wird nichts. Was gerade nicht passt, kommt auf „Parken“.
5. **Fertig:** Das Projekt wandert in die Liste „Fertig“. Link zum Export eintragen, dann findest du es wieder.

## Phasen

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **Musik** | Idee | Beat und Text | Aufnahme | Mix | Fertig |
| **Foto** | Idee | Geplant | Fotografiert | Bearbeitung | Fertig |
| **Anderes** | Idee | Begonnen | Mittendrin | Feinschliff | Fertig |

Die Vorschläge je Phase stehen in `components/hobbys/daten.ts` und lassen sich dort ändern.

## Anwendungsfälle

**Musik und Rap**
- *Zeile im Zug eingefallen:* per Telegram schicken, sie liegt als Projekt in „Idee“.
- *Abend am PC:* Projekt öffnen, Referenztrack als Link, BPM und Tonart eintragen, Loop bauen. Texte stehen im Feld „Text und Notizen“.
- *Alter Track liegt herum:* heute nur exportieren und als „Fertig“ markieren, auch wenn er nicht perfekt ist.
- In FL Studio mit „Save new version“ arbeiten und am Ende als „Zipped loop package“ sichern, damit keine Samples fehlen.

**Fotografie**
- *Motiv gesehen:* Idee anlegen und den Ort auf der Karte verknüpfen. Er muss dort unter „Persönlich“ angelegt sein.
- *Shooting:* Phase „Geplant“, Licht und fünf Motive notieren.
- *Danach:* importieren, die besten 20 markieren, einen Look auf alle übertragen, Album exportieren und den Link eintragen.
- Im Bereich „Hobbys“ steht das Projekt an seinem Ort auf der Karte, fertige Fotoprojekte bleiben dort sichtbar. Das ist die Vorstufe der Fotoalben.

**Kochen**
- *Rezept sammeln:* Name, Zutaten (eine pro Zeile), Link.
- *Einkaufen:* „Auf die Einkaufsliste“ schreibt die Zutaten auf dieselbe Liste, die der Telegram-Bot mit `/liste` zeigt. Was schon daraufsteht, kommt nicht doppelt dazu. Mehrere Artikel mit Komma oder in mehreren Zeilen werden einzeln eingetragen, hier und im Bot (`lib/einkauf.ts`). Antippen hakt einen Artikel ab und löscht ihn von der Liste.
- *Gekocht:* Knopf drücken, Bewertung geben. So siehst du, was sich lohnt.

**Anderes:** alles mit Anfang und Ende, zum Beispiel ein Regal bauen oder eine Reise planen.

## Warum so

| Entscheidung | Grundlage |
|---|---|
| Wenige offene Projekte, immer ein nächster Schritt, lieber fertig als perfekt | Ratgeber zum Fertigstellen von Tracks: [Native Instruments](https://blog.native-instruments.com/finish-your-track/), [MusicRadar](https://www.musicradar.com/tuition/tech/9-ways-to-get-better-at-finishing-tracks-640305), [Sound On Sound](https://www.soundonsound.com/sound-advice/q-how-can-learn-finish-my-projects), [Splice](https://splice.com/blog/tips-getting-tracks-over-the-finish-line) |
| Alte Projekte einfach exportieren | [MusicRadar](https://musicradar.com/tutorials/music-production-tutorials/if-you-do-nothing-else-today-go-into-your-working-folder-open-that-old-track-and-just-hit-export-want-to-get-those-unfinished-projects-finally-finished-let-us-help) |
| Idee in einem Satz, Referenztrack, Hook zuerst grob | [BeatsToRapOn](https://beatstorapon.com/blog/how-to-write-a-rap-song/), [eMastered](https://emastered.com/blog/how-to-write-a-rap-song), [Pirate](https://pirate.com/en/blog/how-to-make-music/) |
| Versionen und Zip-Sicherung | [FL-Studio-Handbuch](https://www.image-line.com/fl-studio-learning-content/fl-studio-online-manual/html/menu_file.htm) |
| Foto: planen, aussortieren, ein Look für alle | [SLR Lounge](https://www.slrlounge.com/how-to-plan-a-photoshoot/), [Shotkit](https://shotkit.com/photography-workflow/), [Fstoppers](https://fstoppers.com/originals/two-recommended-workflows-curate-your-photos-every-photoshoot-666264) |
| Kleines Fotothema statt Großprojekt | [PetaPixel](https://petapixel.com/2025/01/23/creating-a-personal-photography-project-from-concept-to-execution), [Digital Photography School](https://digital-photography-school.com/tips-for-creating-a-personal-photography-project/) |
| „Diese Woche“ statt fester Uhrzeit | Laut einer Auswertung von 13 Studien machen fest eingeplante Freizeitaktivitäten weniger Spaß, grobe Zeitfenster schaden kaum: [WashU](https://source.washu.edu/2016/03/scheduling-takes-fun-free-time), [Ohio State](https://news.osu.edu/leisure-activities/) |
| Keine Streaks und Ranglisten | [Preprint der Lancaster University](https://eprints.lancs.ac.uk/236648/1/manuscript.pdf), [Mekler 2017](https://glassmanlab.seas.harvard.edu/annotated_works/mekler17.pdf) |
| Rezept und Einkaufsliste verbunden | üblich bei Rezept-Apps, z. B. [Plan to Eat](https://apps.apple.com/us/app/plan-to-eat/id1215348056) |

**Wie belastbar das ist:** Grundlage sind Zusammenfassungen aus der Websuche, die Seiten und Studien wurden nicht vollständig gelesen. Die Musik- und Fototipps sind Erfahrungswerte. Eine Studie, ob Hobby-Tracker überhaupt helfen, wurde nicht gefunden. Deshalb: vier Wochen benutzen, dann streichen, was nicht hilft.

**Prüfung nach vier Wochen:** Ist mindestens ein Projekt fertig? Hast du den nächsten Schritt wirklich gelesen? Wenn beides nein ist, sind die Phasen zu viel und eine einfache Ideenliste reicht.

## Noch offen

- [ ] Fotoalben mit Bildern auf der Weltkarte (bisher nur Punkt und Link)
- [ ] Mengen zusammenrechnen, wenn zwei Rezepte dieselbe Zutat haben
- [ ] Level für Musik, Foto und Kochen (erst sinnvoll, wenn Daten da sind)

## Technik

| Teil | Wo |
|---|---|
| Tabellen | `hobby_projekte`, `rezepte` (Migration `0026_hobbys.sql`). Einkaufsliste: `knowledge_entries` mit `source='einkauf'` |
| Prüfung der Eingaben | `lib/hobbys.ts` |
| API | `/api/hobbys`, `/api/rezepte` (je mit `/[id]`), `/api/einkauf` |
| Oberfläche | `components/hobbys/` |
| Telegram | Knopf „Musik“ legt ein Projekt in `hobby_projekte` an. Die alte Tabelle `music_projects` war leer und wird nicht mehr benutzt |

Änderungen an der Liste über die Website erscheinen sofort im Bot. Die Kopie in Obsidian (`Einkauf/Aktuelle-Liste.md`) schreibt nur der Bot.
