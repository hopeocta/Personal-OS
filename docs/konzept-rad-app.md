# Konzept: Rad-App „München in 3D“ (Rollentrainer)

Stand: 16.12.2026. Geplant, noch nichts gebaut. Wartet auf das OK für Stufe 1.

Eigene virtuelle Radwelt wie Zwift, aber mit echten Strecken in und um München. Läuft als Website, auch für andere Nutzer.

## Entschieden (Wunsch von Christoph)

- Anzeige wie bei Zwift: Watt, Trittfrequenz, Tempo. Steigung und Gewicht des Fahrers bestimmen das Tempo.
- 10 bis 15 Strecken in ganz München und Umland, auch bis Tegernsee und Starnberger See.
- Andere sollen sie ohne guten PC nutzen können, und sie darf Christophs PC nicht stark belasten.
- Trainer: Wahoo KICKR CORE (ob alter CORE oder CORE 2, ist offen).
- Erste Strecke: Karlsfeld nach Ismaning, von Tür zu Tür. Adressen stehen absichtlich nicht im Repo.

## Vorgeschlagen, noch nicht bestätigt

- **Eigenes Projekt** in einem eigenen Ordner, getrennt vom Personal OS (private Daten).
- Eigener Name, nicht „GTA“ oder „Zwift“.
- Gewicht und Fahrten zuerst nur im Browser des Nutzers, ohne Konten.
- In der öffentlichen Version Start und Ziel ein paar Straßen versetzen.
- Weitere Werte: Puls, Steigung, Distanz, Höhenmeter, Zeit, W/kg, Wattzone.
- Später: Intervalle, Geisterfahrer, Missionen im GTA-Stil, Speichern im Dashboard.

## Technik

- **Trainer:** Web Bluetooth mit dem Standard FTMS. Nur Chrome und Edge (Windows, Mac, Android), nicht auf iPhone und iPad.
- **Physik:** Tempo aus Watt, Gesamtgewicht, Steigung, Roll- und Luftwiderstand, dazu Schwung.
- **Welt:** Nur ein Streifen entlang der Strecke, einmal vorberechnet, beim Fahren stückweise geladen. Stilisierter Look, drei Qualitätsstufen.
- **Daten:** Straßen aus OpenStreetMap, Gebäude (LoD2) und Höhen (DGM1) von der Bayerischen Vermessungsverwaltung. Quellenangaben sind nötig, die genaue Lizenz von DGM1 vor der Veröffentlichung prüfen.
- **Hosting:** statische Dateien. Bei vielen Nutzern können Kosten für Speicher und Datenverkehr entstehen.

## Geprüft

- KICKR CORE: bis 16 % simulierte Steigung. Der alte CORE schätzt die Trittfrequenz ohne Sensor und sendet sie nur per Bluetooth, Firmware aktuell halten.
- Strecke: rund 21 km von Ortsmitte zu Ortsmitte, grob 490 bis 520 m Höhe, etwa 45 Minuten bei 130 W. Die vorgeschlagene Route führt 3,4 km über den Frankfurter Ring.
- PC: RTX 2070 Super. Bluetooth wurde nicht gefunden.

## Nicht geprüft

- Ob sich der KICKR CORE direkt aus dem Browser steuern lässt (größtes Risiko, deshalb Stufe 1).
- Schönere Route über Schleißheim und Garching, noch nicht gemessen.
- Ob es auf einem schwachen Laptop flüssig läuft.

## Stufen

1. **Verbindung:** Trainer koppeln, Watt, Trittfrequenz und Tempo live, Steigung per Regler. Dazu ein Simulator zum Testen ohne Trainer.
2. **Fahrgefühl:** Physik mit Gewicht und echtem Höhenprofil.
3. **3D-Welt:** die ersten 2 km ab Karlsfeld, Test auch auf einem schwachen Laptop.
4. **Ganze Strecke** bis Ismaning.
5. **Weitere Strecken** und Veröffentlichung.

## Streckenideen

Karlsfeld–Ismaning (erste), Olympiapark mit Olympiaberg, Englischer Garten, Altstadt, Nymphenburg, Isar Innenstadt–Grünwald, Isar Grünwald–Wolfratshausen, Isar München–Freising, Karlsfeld–Dachau, Regattastrecke Oberschleißheim, Perlach–Tegernsee, München–Starnberger See, Runde um den Starnberger See, Starnberg–Andechs, Perlacher Forst.

## Offene Fragen an Christoph

- [ ] OK für Stufe 1 im neuen Projektordner?
- [ ] Bluetooth: USB-Stick für den PC oder ein Laptop?
- [ ] Gewicht von Fahrer und Rad?
- [ ] Route über Schleißheim und Garching oder direkt durch die Stadt?

## Andere Ideen aus der Recherche vom 16.12.2026

- GTA-Spiel im echten München ([Vorbild Luxemburg](https://github.com/donmutti/city)), könnte später auf derselben Welt aufbauen.
- Beats: Claude baut MIDI-Dateien für FL Studio (Drums, 808, Akkorde, Melodien), Klang und Mix macht Christoph. Die [direkte Verbindung](https://github.com/calvinw/fl-studio-mcp) läuft unter Windows nur teilweise.
- KI, die morgens anruft, virtuelle Patienten zum Üben, 3D-Kiefer aus DVT-Daten, eigene Garmin-App.
