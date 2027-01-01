// Kører elevens kode i en baggrundstråd. Siden stopper tråden, hvis koden kører for længe.
const hentet = {};
const hent = (...f) => { for (const x of f) if (!hentet[x]) { importScripts(x); hentet[x] = 1; } };
const MAKS = 20000;
const lavUd = () => { let s = ''; return { skriv(t) { if (s.length < MAKS) { s += t; if (s.length >= MAKS) s += '\n… (resten er skåret væk)\n'; } }, get tekst() { return s; } }; };

// ---------- Python ----------
async function koerPy(kode, skriv) {
  hent('vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js');
  Sk.configure({
    output: skriv, __future__: Sk.python3,
    read: f => { if (!Sk.builtinFiles || Sk.builtinFiles.files[f] === undefined) throw 'Filen findes ikke: ' + f; return Sk.builtinFiles.files[f]; },
    inputfun: () => { throw new Error('input() kan ikke bruges her. Giv værdien direkte i koden.'); },
  });
  Sk.builtin.quit = undefined;
  try {
    await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, kode, true));
  } catch (e) {
    const linje = e.traceback && e.traceback.length ? e.traceback[0].lineno : null;
    const tekst = e.toString().replace(/ on line \d+$/, '');
    return { tekst, linje: linje || +(/line (\d+)/.exec(e.toString()) || [])[1] || null };
  }
}
async function py(m) {
  const ud = lavUd(), fejl = await koerPy(m.kode, t => ud.skriv(t));
  const r = { ud: ud.tekst, fejl };
  if (fejl || !m.test) return r;
  let k = m.kode + '\n\n__pf = None\n';
  if (m.prep) k += 'try:\n' + m.prep.split('\n').map(x => '    ' + x).join('\n') + '\nexcept Exception as __e:\n    __pf = type(__e).__name__ + ": " + str(__e)\n';
  m.test.forEach((t, i) => {
    k += `try:\n    __v = (${t.udtryk})\n    __x = (${t.svar})\n    print("\\n@@T|${i}|" + ("1" if __v == __x and (type(__v) is bool) == (type(__x) is bool) else "0") + "|" + repr(__v).replace("\\n", " "))\n`
      + `except Exception as __e:\n    print("\\n@@T|${i}|E|" + (__pf or type(__e).__name__ + ": " + str(__e)).replace("\\n", " "))\n`;
  });
  let s = '';
  const f2 = await koerPy(k, t => { s += t; });
  r.test = m.test.map((t, i) => {
    const h = new RegExp(`^@@T\\|${i}\\|(.)\\|(.*)$`, 'm').exec(s);
    return { ...t, ok: !!h && h[1] === '1', fik: h ? h[2] : f2 ? f2.tekst : 'intet svar', fejl: !h || h[1] === 'E' };
  });
  return r;
}

// ---------- JavaScript ----------
const vis = (v, inde) => {
  if (typeof v === 'string') return inde ? JSON.stringify(v) : v;
  if (typeof v === 'function') return '[funktion ' + (v.name || 'uden navn') + ']';
  if (v instanceof Error) return v.name + ': ' + v.message;
  if (v instanceof Promise) return '[object Promise]';
  if (Array.isArray(v)) return '[' + v.map(x => vis(x, 1)).join(', ') + ']';
  if (v instanceof Map) return 'Map ' + vis([...v]); if (v instanceof Set) return 'Set ' + vis([...v]);
  if (v && typeof v === 'object') { const e = Object.entries(v); return e.length ? '{ ' + e.map(([k, x]) => k + ': ' + vis(x, 1)).join(', ') + ' }' : '{}'; }
  return Object.is(v, -0) ? '-0' : String(v);
};
const ens = (a, b) => {
  if (Object.is(a, b) || a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = Object.keys(a), y = Object.keys(b);
  return x.length === y.length && x.every(k => k in b && ens(a[k], b[k]));
};
async function koerJs(kode, ud, navne = {}) {
  const log = (...a) => ud.skriv(a.map(x => vis(x)).join(' ') + '\n');
  const F = (async () => {}).constructor;
  const a = { console: { log, info: log, warn: log, error: log }, ...navne };
  try { await new F(...Object.keys(a), kode)(...Object.values(a)); }
  catch (e) {
    const l = /<anonymous>:(\d+):\d+\)?/.exec((e && e.stack) || '');
    const linje = l && !(e instanceof SyntaxError) ? +l[1] - 2 : null;
    return { tekst: e instanceof Error ? `${e.name}: ${e.message}` : 'Fejl: ' + vis(e), linje: linje > 0 ? linje : null };
  }
}
async function js(m) {
  const ud = lavUd(), fejl = await koerJs(m.kode, ud);
  const r = { ud: ud.tekst, fejl };
  if (fejl || !m.test) return r;
  const svar = {};
  const t = m.test.map((t, i) => `try { const __v = (${t.udtryk}); __t(${i}, __v, (${t.svar})); } catch (__e) { __t(${i}, __e, null, 1); }`).join('\n');
  const f2 = await koerJs(m.kode + '\n;\n' + m.prep + '\n;\n' + t, lavUd(), { __t: (i, v, x, f) => { svar[i] = { ok: !f && ens(v, x), fik: vis(v, 1), fejl: !!f }; } });
  r.test = m.test.map((t, i) => ({ ...t, ...(svar[i] || { ok: false, fejl: true, fik: f2 ? f2.tekst : 'intet svar' }) }));
  return r;
}

// ---------- SQL ----------
let SQL;
async function sql(m) {
  hent('vendor/sql-asm.js');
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
// ---------- C# (simuleret, se csharp.js) ----------
function cs(m) {
  hent('csharp.js');
  const ud = lavUd(), r = CS.koerProgram(m, ud);
  return { ...r, ud: r.fejl?.comp ? '' : ud.tekst }; // en compilerfejl betyder, at intet blev kørt
}
onmessage = async e => {
  const m = e.data;
  try {
    if (m.varm) { if (m.varm === 'py') hent('vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js'); if (m.varm === 'sql') hent('vendor/sql-asm.js'); if (m.varm === 'cs') hent('csharp.js'); postMessage({ klar: 1 }); return; }
    postMessage({ id: m.id, ...await { py, js, sql, cs }[m.sprog](m) });
  } catch (x) { postMessage({ id: m.id, ud: '', fejl: { tekst: 'Kunne ikke køre koden: ' + (x && x.message || x), linje: null } }); }
};
