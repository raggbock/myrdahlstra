-- Varje förfrågan och varje meddelande från hemsidan sparas här innan
-- mejlet skickas, se functions/api/bestallning.js. Går mejlet inte fram
-- finns förfrågan ändå kvar, med status 'misslyckad'.
-- Körs en gång mot den skarpa databasen:
--   npx wrangler d1 execute myrdahls-klick --remote --file=db/forfragan.sql
-- och mot den lokala, för npm run preview:
--   npx wrangler d1 execute myrdahls-klick --local --file=db/forfragan.sql

CREATE TABLE IF NOT EXISTS forfragan (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  tid    TEXT NOT NULL,             -- 2026-12-02T19:40:12Z
  amne   TEXT NOT NULL,             -- Förfrågan: bräda efter mått
  falt   TEXT NOT NULL,             -- alla ifyllda fält som JSON
  status TEXT NOT NULL DEFAULT 'ny' -- ny, mejlad eller misslyckad
);

CREATE INDEX IF NOT EXISTS forfragan_status ON forfragan (status);
