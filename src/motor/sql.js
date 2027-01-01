// SQL med sql.js (SQLite).
let SQL;
async function sql(m) {
  hent(...FILER.sql);
  SQL = SQL || await initSqlJs();
  const koer = (kode) => { const db = new SQL.Database(); db.run(m.data); try { const r = db.exec(kode); return { r, c: m.check && db.exec(m.check) }; } finally { db.close(); } };
  let mit;
  try { mit = koer(m.kode); } catch (e) { return { ud: '', fejl: { tekst: e.message, linje: null } }; }
  const r = { ud: '', tabeller: [...mit.r, ...(mit.c || [])].map(t => ({ kolonner: t.columns, raekker: t.values.slice(0, 100), ialt: t.values.length })) };
  if (!m.sol) return r;
  const facit = koer(m.sol), j = JSON.stringify;
  if (m.check) { r.test = [{ navn: 'Databasen ser rigtig ud bagefter', ok: j(mit.c) === j(facit.c), fik: 'noget andet end forventet' }]; return r; }
  const a = mit.r[mit.r.length - 1] || { columns: [], values: [] }, b = facit.r[0];
  const sort = v => v.map(x => j(x)).sort().join();
  const T = (navn, ok, fik) => ({ navn, ok, fik });
  r.test = [T('Antal kolonner', a.columns.length === b.columns.length, `${a.columns.length}, forventede ${b.columns.length}`)];
  if (m.cols) r.test.push(T('Kolonnernes navne', j(a.columns).toLowerCase() === j(b.columns).toLowerCase(), a.columns.join(', ') || 'ingen'));
  r.test.push(T('Antal rækker', a.values.length === b.values.length, `${a.values.length}, forventede ${b.values.length}`));
  r.test.push(T('Indholdet af rækkerne', sort(a.values) === sort(b.values), 'andre værdier end forventet'));
  if (m.ordered) r.test.push(T('Rækkefølgen', j(a.values) === j(b.values), 'en anden rækkefølge'));
  return r;
}
