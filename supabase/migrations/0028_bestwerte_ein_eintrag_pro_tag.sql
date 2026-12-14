-- Je Übung und Tag ein Eintrag. Nochmal speichern überschreibt ihn.
create unique index if not exists bestwerte_uebung_tag on bestwerte (user_id, uebung, datum);
