import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
let pg = new PGlite();
await pg.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;`);
await pg.exec(readFileSync("supabase.sql", "utf8"));
let u = (i) => "00000000-0000-0000-0000-00000000000" + i;
await pg.exec(
  `insert into auth.users values('${u(1)}'),('${u(2)}');insert into denge_private.members values('${u(1)}','admin'),('${u(2)}','viewer');set role authenticated;set test.uid='${u(1)}'`,
);
const save = () =>
  pg.query(`select denge_save(0,'{"salt":"a","iv":"b","body":"c"}','test')`);
await save();
await assert.rejects(save(), /conflict/);
assert.equal((await pg.query("select denge_load() as r")).rows[0].r.rev, 1);
let day = (await pg.query("select denge_dates() as r")).rows[0].r[0];
assert.equal(
  (await pg.query("select denge_backup($1) as r", [day])).rows[0].r.body,
  "c",
);
await pg.exec(`set test.uid='${u(2)}'`);
await assert.rejects(save(), /write denied/);
await pg.exec(`set test.uid='${u(3)}'`);
await assert.rejects(pg.query("select denge_load()"), /denied/);
await pg.exec("reset role;set role anon");
await assert.rejects(pg.query("select denge_load()"), /denied/);
console.log("SQL OK");
await pg.close();
