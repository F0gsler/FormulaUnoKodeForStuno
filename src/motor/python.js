// Python med Skulpt.
let pyApi; // øvelses-API'en, som requests kalder. Hver kørsel får en ny.
async function koerPy(kode, skriv) {
  hent(...FILER.py);
  pyApi = lavApi();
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
  const r = { ud: ud.tekst, fejl, kald: [...pyApi.log] };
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
