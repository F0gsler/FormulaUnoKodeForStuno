// Sender kode til baggrundstråden i motor/ og stopper den, hvis den kører for længe.
let W, nr = 0;
const nyW = () => { W = new Worker('src/motor/worker.js'); W.onerror = e => { e.preventDefault(); W.svar?.({ ud: '', fejl: { tekst: 'Kodemotoren kunne ikke starte. Genindlæs siden.' } }); W = null; }; W.onmessage = e => { if (e.data.klar) W && (W.klar = 1); else if (e.data.id === nr) W?.svar?.(e.data); }; };
export const varm = sprog => { if (!W) nyW(); W.postMessage({ varm: sprog }); };
export const koer = m => new Promise(ok => {
  if (!W) nyW();
  const w = W; m.id = ++nr; let ur;
  const slut = r => { clearTimeout(ur); w.svar = null; ok(r); };
  w.svar = slut;
  // Første kørsel henter også selve sproget, så den får længere tid.
  ur = setTimeout(() => { w.terminate(); W = null; varm(m.sprog); slut({ ud: '', stop: 1, fejl: { tekst: 'Programmet blev stoppet, fordi det kørte for længe.' } }); }, w['v' + m.sprog] ? 5000 : 25000);
  const f = w.svar; w.svar = r => { w['v' + m.sprog] = 1; f(r); };
  w.postMessage(m);
});
