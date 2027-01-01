// JavaScript, kørt direkte i tråden.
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
