// Kører elevens kode i en baggrundstråd. Siden stopper tråden, hvis koden kører for længe.
// Hvert sprog har sin egen fil med en funktion, der tager { kode, test, … } og giver { ud, fejl, test, kald }.
importScripts('python.js', 'javascript.js', 'sql.js', 'csharp.js');
// Hentes først, når sproget bliver brugt. Stierne er relative til denne fil.
const FILER = {
  py: ['../../vendor/skulpt.min.js', '../../vendor/skulpt-stdlib.js', 'f1-stilling.js', 'api-server.js', 'python-moduler.js'],
  js: [],
  sql: ['../../vendor/sql-asm.js'],
  cs: ['f1-stilling.js', 'api-server.js', 'csharp-simulator.js'],
};
const hentet = {};
const hent = (...f) => { for (const x of f) if (!hentet[x]) { importScripts(x); hentet[x] = 1; } };
const MAKS = 20000;
const lavUd = () => { let s = ''; return { skriv(t) { if (s.length < MAKS) { s += t; if (s.length >= MAKS) s += '\n… (resten er skåret væk)\n'; } }, get tekst() { return s; } }; };

onmessage = async e => {
  const m = e.data;
  try {
    if (m.varm) { hent(...FILER[m.varm]); postMessage({ klar: 1 }); return; }
    postMessage({ id: m.id, ...await { py, js, sql, cs }[m.sprog](m) });
  } catch (x) { postMessage({ id: m.id, ud: '', fejl: { tekst: 'Kunne ikke køre koden: ' + (x && x.message || x), linje: null } }); }
};
