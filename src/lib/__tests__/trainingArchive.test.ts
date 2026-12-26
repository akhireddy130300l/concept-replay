import { PGlite } from '@electric-sql/pglite';
import { it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
it('archives duplicates without deleting history and keeps both exports canonical',async()=>{
 const db=new PGlite();
 try {
 await db.exec(`CREATE TABLE swing_training_examples(id uuid PRIMARY KEY,ticker text,historical_date date,checked_date_et text,dataset_version text,training_source text,checked_at timestamptz);
 CREATE TABLE swing_training_outcomes(training_example_id uuid,label_10_session text);
 CREATE VIEW ml_training_dataset_v2 AS SELECT e.id,e.ticker FROM swing_training_examples e LEFT JOIN swing_training_outcomes o ON o.training_example_id=e.id;
 CREATE VIEW ml_training_dataset_v3 AS SELECT e.id,e.ticker FROM swing_training_examples e LEFT JOIN swing_training_outcomes o ON o.training_example_id=e.id;
 INSERT INTO swing_training_examples VALUES
 ('11111111-1111-4111-8111-111111111111','ARM','2026-12-01','2026-12-01','v1','historical','2026-12-01'),
 ('22222222-2222-4222-8222-222222222222','ARM','2026-12-01','2026-12-01','v1','live','2026-12-01');
 INSERT INTO swing_training_outcomes VALUES('11111111-1111-4111-8111-111111111111','positive'),('22222222-2222-4222-8222-222222222222','positive');`);
 await db.exec(readFileSync('drizzle/migrations/0012_archive_duplicate_training_snapshots.sql','utf8'));
 expect((await db.query('SELECT * FROM swing_training_examples')).rows).toHaveLength(2);
 expect((await db.query('SELECT id FROM ml_training_dataset_v3')).rows).toEqual([{id:'22222222-2222-4222-8222-222222222222'}]);
 expect((await db.query('SELECT id FROM ml_training_dataset_v2')).rows).toHaveLength(1);
 }finally{await db.close();}
},30000);
