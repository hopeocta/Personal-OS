// Auto-populated by Garmin cron
export type GarminActivity = {
  id: string;
  user_id: string;
  activity_id: number | null;
  date: string;
  type: string | null;
  duration_min: number | null;
  distance_km: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  calories: number | null;
  elevation_m: number | null;
  avg_pace: string | null;
  avg_power: number | null;
  max_power: number | null;
  norm_power: number | null;
  name: string | null;
  created_at: string;
};

export type GarminSleep = {
  id: string;
  user_id: string;
  date: string;
  sleep_score: number | null;
  hrv_nightly: number | null;
  total_sleep_min: number | null;
  deep_sleep_min: number | null;
  rem_sleep_min: number | null;
  light_sleep_min: number | null;
  awake_min: number | null;
  resting_hr: number | null;
  hrv_status: string | null;
  hrv_baseline_low: number | null;
  hrv_baseline_high: number | null;
  hrv_weekly_avg: number | null;
  rhr_7day_avg: number | null;
  created_at: string;
};

export type GarminBodyBattery = {
  id: string;
  user_id: string;
  date: string;
  morning_score: number | null;
  evening_score: number | null;
  stress_avg: number | null;
  stress_min_low: number | null;
  stress_min_med: number | null;
  stress_min_high: number | null;
  rest_min: number | null;
  created_at: string;
};

export type GarminTraining = {
  id: string;
  user_id: string;
  date: string;
  vo2max: number | null;
  atl: number | null;
  ctl: number | null;
  acwr: number | null;
  acwr_status: string | null;
  training_status: number | null;
  status_phrase: string | null;
  created_at: string;
};

// Triathlon-Wettkämpfe als Benchmarks (eine Zeile pro Rennen).
// Detail-Zeitreihen via scripts/garmin-activity-hr.mjs aus garmin_activity_id reproduzierbar.
export type TriathlonRace = {
  id: string;
  user_id: string;
  date: string;
  name: string | null;
  location: string | null;
  garmin_activity_id: number | null;
  total_duration_min: number | null;
  total_distance_km: number | null;
  total_elev_gain_m: number | null;
  swim_distance_km: number | null;
  swim_duration_min: number | null;
  swim_avg_hr: number | null;
  swim_max_hr: number | null;
  swim_pace_per_100m: string | null;
  t1_min: number | null;
  t2_min: number | null;
  bike_distance_km: number | null;
  bike_duration_min: number | null;
  bike_avg_hr: number | null;
  bike_max_hr: number | null;
  bike_avg_speed_kmh: number | null;
  bike_elev_gain_m: number | null;
  run_distance_km: number | null;
  run_duration_min: number | null;
  run_avg_hr: number | null;
  run_max_hr: number | null;
  run_avg_pace_min_km: string | null;
  run_elev_gain_m: number | null;
  hrv_morning: number | null;
  rhr_morning: number | null;
  body_battery_morning: number | null;
  sleep_score: number | null;
  notes: string | null;
  created_at: string;
};

// Geplante Trainingseinheiten (Trainingsplan) — Quelle für "Nächste 7 Tage".
export type TrainingPlanSession = {
  id: string;
  user_id: string;
  date: string;
  sport: 'swim' | 'bike' | 'run' | 'strength' | 'brick' | 'rest';
  session_type: string | null;
  title: string;
  is_easy: boolean;
  hf_zone: string | null;
  hf_range: string | null;
  pace_speed: string | null;
  watts_indoor: string | null;
  duration_min: number | null;
  distance_km: number | null;
  details: string | null;
  source: string;
  sort_order: number;
  created_at: string;
  is_optional: boolean;
  is_event: boolean;
  outdoor_alt: string | null;
  intensity_kind: 'interval' | 'endurance' | 'technique' | 'rest' | null;
  completed_at: string | null;
};

// Manual entries via dashboard
export type StrengthSession = {
  id: string;
  user_id: string;
  date: string;
  intensity: 1 | 2 | 3;
  session_type: string | null;
  notes: string | null;
  created_at: string;
};

export type DailyHabit = {
  id: string;
  user_id: string;
  date: string;
  habit_name: string;
  completed: boolean;
  created_at: string;
};

// Wiederkehrende Aufgaben (fälligkeits-basiert, statt täglicher Checkliste).
export type RecurringTask = {
  id: string;
  name: string;
  interval_days: number;
  last_done: string | null; // YYYY-MM-DD
  active: boolean;
  sort_order: number;
  created_at: string;
};

// Aufgabe + berechneter Fälligkeits-Status (API-Antwort).
export type RecurringTaskStatus = RecurringTask & {
  due: boolean;
  days_until: number; // 0 = heute fällig, >0 = in N Tagen fällig
};

export type NutritionLog = {
  id: string;
  user_id: string;
  date: string;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  notes: string | null;
  created_at: string;
};

// Knowledge and research
export type KnowledgeEntry = {
  id: string;
  user_id: string;
  raw_text: string;
  category: string | null;
  summary: string | null;
  tags: string[] | null;
  source: string;
  created_at: string;
};

// Health documents — ausgelesene Werte aus Blutbild / Leistungsdiagnostik
export type HealthLab = {
  id: string;
  user_id: string;
  date: string;
  source_type: "blutbild" | "laktattest" | "befund";
  test_name: string;
  value: number | null;
  unit: string | null;
  reference_min: number | null;
  reference_max: number | null;
  status: "normal" | "low" | "high" | "unknown" | null;
  storage_path: string | null;
  notes: string | null;
  created_at: string;
};

// Music production
export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  description: string | null;
  location: string | null;
  source?: string;   // 'training' für eingemischte Plan-Einheiten
  sport?: string;    // run | bike | swim | strength | brick (für Farbcodierung)
};

// Karte: Termine aus dem Google Kalender, Garmin und dem Trainingsplan
export type Wiederholung = '' | 'taeglich' | 'werktags' | 'woechentlich' | 'zweiwoechentlich' | 'monatlich';

export type Termin = {
  id: string;
  titel: string;
  tag: string;            // erster Tag, JJJJ-MM-TT in Berliner Zeit
  bisTag: string;         // letzter Tag, eingeschlossen
  von: string | null;     // HH:MM, null = ganztägig
  bis: string | null;
  ort: string | null;     // Text aus dem Kalender
  ortId: string | null;   // jobsuche_orte.id
  wichtig: boolean;
  notiz: string | null;
  quelle: 'google' | 'garmin' | 'training';
  aenderbar: boolean;
  serieId: string | null; // gesetzt, wenn der Termin Teil einer Serie ist
};

export type TerminEingabe = Pick<Termin, 'titel' | 'tag' | 'von' | 'bis' | 'ort' | 'ortId' | 'wichtig' | 'notiz'> & {
  wiederholung: Wiederholung;
  serieBis: string | null;
};

export type TerminWoche = { termine: Termin[]; schreibbar: boolean; hinweis: string | null };

// Finanzen — Revolut-Import
export type RevolutTransaction = {
  id: string;
  date: string;
  description: string;
  merchant: string | null;
  amount_eur: number;
  currency: string;
  original_amount: number | null;
  original_currency: string | null;
  type: string | null;
  state: string | null;
  category: string | null;
  raw_category: string | null;
  month: string;
  created_at: string;
};

export type ExpenseSummary = {
  id: string;
  month: string;
  category: string;
  total_eur: number;
  transaction_count: number;
  computed_at: string;
};

export type HealthAnalysisResult = {
  id: string;
  type: string;
  period_start: string;
  period_end: string;
  results: Record<string, number>;
  computed_at: string;
};

export type LiteraturSectionsDe = {
  hintergrund: string;
  methodik_ergebnisse: string;
  schlussfolgerung: string;
  fortschritt: string;
};

export type LiteraturEntry = {
  id: string;
  user_id: string;
  kw: number;
  jahr: number;
  title: string;
  summary: string | null;
  source_url: string | null;
  source_name: string | null;
  category: string | null;
  tags: string[] | null;
  sections_de: LiteraturSectionsDe | null;
  created_at: string;
};

export type MarktSignal = {
  id: string;
  signal_id: string;
  date: string;
  ticker: string;
  company: string;
  tier: string;
  confidence: string;
  status: string | null;
  entry_price: number | null;
  delta_pct: number | null;
  thesis: string | null;
  main_risk: string | null;
  review_date: string | null;
};

export type JobOrtTyp = 'praxis' | 'fitx' | 'zuhause' | 'ort' | 'freund' | 'markt' | 'see' | 'minijob';
export type JobStatus = 'Offen' | 'Beworben' | 'Pending' | 'Angebot' | 'Absage';

export type JobOrt = {
  id: string;
  typ: JobOrtTyp;
  name: string;
  adresse: string | null;
  lat: number | null;
  lng: number | null;
  website: string | null;
  email: string | null;
  telefon: string | null;
  ansprechpartner: string | null;
  fahrtweg: string | null;
  leistungen: string | null;
  status: JobStatus;
  notizen: string | null;
  interview_am: string | null;
  google_url: string | null;
  oeffnungszeiten: string | null;
  quelle: string | null;           // Seite, von der die recherchierten Infos stammen
  recherchiert_am: string | null;
};

export type JobMail = {
  id: string;
  thread_id: string;
  praxis_id: string | null;
  richtung: 'ein' | 'aus';
  von_name: string | null;
  von_email: string | null;
  an_email: string | null;
  betreff: string | null;
  text: string | null;
  gesendet_am: string;
  gelesen: boolean;
};

export type GmailStatus = {
  email: string;
  letzter_sync: string | null;
  fehler: string | null;
} | null;

/** Ergebnis der Web-Recherche zu einer Praxis. */
export type JobRecherche = Pick<JobOrt, 'website' | 'email' | 'telefon' | 'ansprechpartner' | 'adresse' | 'leistungen' | 'oeffnungszeiten' | 'quelle'>;

/** Hinterlegte Bewerbungsunterlage (Lebenslauf, Approbation, Zeugnis). */
export type Unterlage = { name: string; groesse: number };
export type JobVorlage = { betreff: string; text: string };

export type JobDaten = {
  orte: JobOrt[];
  mails: JobMail[];
  gmail: GmailStatus;
  vorlage: JobVorlage;
  vorlageMinijob: JobVorlage;
  unterlagen: Unterlage[] | null; // null = Speicher gerade nicht erreichbar
};

/** Neueste Erholungswerte für den Bereich „Heute“. */
export type HeuteDaten = {
  schlaf: Pick<GarminSleep, 'date' | 'sleep_score' | 'hrv_nightly' | 'total_sleep_min' | 'deep_sleep_min'> | null;
  batterie: Pick<GarminBodyBattery, 'date' | 'morning_score'> | null;
  belastung: Pick<GarminTraining, 'date' | 'acwr'> | null;
};

export type SportArt = 'schwimmen' | 'rad' | 'laufen' | 'kraft';
export type SportFaehigkeit = {
  art: SportArt;
  name: string;
  level: number;
  /** Fortschritt zum nächsten Level, 0 bis 1 */
  anteil: number;
  fehltMin: number;
  zuletzt: string | null;
};
/** `am` ist der Tag, an dem der Erfolg erreicht wurde, sonst null. */
export type SportErfolg = { id: string; titel: string; am: string | null; anteil: number };
export type Wochenquest = { titel: string; einheit: string; stand: number; ziel: number };
/** Bereich „Sport“ auf der Karte, komplett aus Garmin-Daten berechnet. */
export type SportDaten = {
  faehigkeiten: SportFaehigkeit[];
  erfolge: SportErfolg[];
  wochenquests: Wochenquest[];
  /** Grund, warum heute Ruhe sinnvoll ist */
  ruhe: string | null;
  geplant: Pick<TrainingPlanSession, 'id' | 'date' | 'title' | 'duration_min'>[];
  letzte: { id: number; tag: string; typ: string | null; name: string | null; min: number | null; km: number | null }[];
  /** Indoor-Fahrten ab 20 Minuten mit Watt und Puls, älteste zuerst */
  rad: { tag: string; min: number; watt: number; puls: number }[];
};
/** linie: [lng, lat] */
export type SportStrecke = { id: number; tag: string; art: SportArt | null; linie: [number, number][] };
export type StreckenAntwort = { strecken: SportStrecke[]; fehlend: number };

export type QuestSchritt = { text: string; erledigt: boolean; url: string | null };
/** Einmalige Aufgabe mit Schritten. Wiederkehrendes steht in recurring_tasks. */
export type Quest = {
  id: string;
  titel: string;
  notiz: string | null;
  schritte: QuestSchritt[];
  ort_id: string | null; // Ort auf der Karte
  faellig: string | null; // YYYY-MM-DD
  wichtig: boolean; // Hauptmission
  erledigt_am: string | null;
};

export const BESTWERT_EINHEITEN = ['kg', 'kg pro Seite', 'Wdh', 'Sek', 'Watt'] as const
/** Eine Übung an einem Tag. */
export type Bestwert = { id: string; uebung: string; wert: number; einheit: (typeof BESTWERT_EINHEITEN)[number]; wdh: number | null; datum: string };
/** trainings: Krafttrainings von Garmin, Zuordnung über das Datum */
export type KraftDaten = { werte: Bestwert[]; trainings: { tag: string; min: number | null; puls: number | null }[] };

export type Hobby = 'musik' | 'foto' | 'sonstiges';
/** Hobby-Projekt mit fünf Phasen (0 bis 4, 4 = fertig). */
export type HobbyProjekt = {
  id: string;
  hobby: Hobby;
  titel: string;
  phase: number;
  naechster_schritt: string | null;
  notiz: string | null;
  link: string | null; // FL-Studio-Export, Lightroom-Album, ...
  bpm: number | null;
  tonart: string | null;
  ort_id: string | null; // Ort auf der Karte
  woche: string | null; // Montag der gewählten Woche
  geparkt: boolean;
  fertig_am: string | null;
};
export type Rezept = {
  id: string;
  titel: string;
  zutaten: string[];
  zubereitung: string | null;
  portionen: number | null;
  link: string | null;
  bewertung: number | null; // 1 bis 5
  gekocht: number;
  gekocht_am: string | null;
  geplant_am: string | null;
};
export type Einkauf = { id: string; text: string };
