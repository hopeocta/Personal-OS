alter table jobsuche_orte drop constraint if exists jobsuche_orte_typ_check;
alter table jobsuche_orte add constraint jobsuche_orte_typ_check check (typ in ('praxis', 'fitx', 'zuhause', 'ort', 'freund', 'markt', 'see'));
-- Karlsfelder See (Koordinaten aus OpenStreetMap), als Markierung auf der Karte
insert into jobsuche_orte (typ, name, adresse, lat, lng, status) values ('see', 'Karlsfelder See', 'Karlsfeld', 48.2370282, 11.4686971, 'Offen');
