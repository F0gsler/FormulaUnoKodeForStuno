// Gør en kursusfil til kapitler og lektioner.
export function laesKursus(tekst) {
  const kapitler = [];
  let l = null, del = null;
  for (const linje of tekst.replace(/\r/g, '').split('\n')) {
    let m;
    if (!(l && del === 'start') && (m = /^## (\S+) \| (.+) \| (\d+)$/.exec(linje)) || (m = /^## (\S+) \| (.+) \| (\d+)$/.exec(linje))) {
      l = { id: m[1], navn: m[2], xp: +m[3], del: { tekst: [] } };
      kapitler[kapitler.length - 1].lektioner.push(l);
      del = 'tekst';
    } else if ((m = /^# (.+)$/.exec(linje)) && (!l || del !== 'tekst' && !['start', 'sol', 'prep', 'foer'].includes(del))) {
      kapitler.push({ navn: m[1], lektioner: [] }); l = null;
    } else if (l && (m = /^--- (\w+)$/.exec(linje))) {
      del = m[1]; l.del[del] = [];
    } else if (l) l.del[del].push(linje);
  }
  const linjer = a => (a || []).filter(x => x.trim());
  const blok = a => a && a.join('\n').replace(/^\n+|\s+$/g, '');
  for (const k of kapitler) for (const x of k.lektioner) {
    const d = x.del;
    x.tekst = blok(d.tekst); x.start = d.start && d.start.join('\n').replace(/\s+$/, '\n'); x.sol = blok(d.sol);
    x.prep = blok(d.prep) || ''; x.foer = blok(d.foer) || ''; x.out = blok(d.out); x.check = blok(d.check);
    x.ordered = !!d.ordered; x.cols = !!d.cols; x.hint = linjer(d.hint);
    x.test = linjer(d.test).map(t => { const p = t.split(' :: '); return p.length === 3 ? { navn: p[0], udtryk: p[1], svar: p[2] } : { udtryk: p[0], svar: p[1] }; });
    x.need = linjer(d.need).map(t => t.split(' :: ')); x.forbid = linjer(d.forbid).map(t => t.split(' :: '));
    x.quiz = d.quiz && linjer(d.quiz).map(t => { const [s, f] = t.slice(2).split(' :: '); return { ok: t[0] === '*', svar: s, fordi: f }; });
    delete x.del;
  }
  return kapitler;
}
