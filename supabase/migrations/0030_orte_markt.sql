-- Supermärkte auf der Karte, mit Einkaufswagen als Symbol
alter table jobsuche_orte drop constraint if exists jobsuche_orte_typ_check;
alter table jobsuche_orte add constraint jobsuche_orte_typ_check check (typ in ('praxis', 'fitx', 'zuhause', 'ort', 'freund', 'markt'));
