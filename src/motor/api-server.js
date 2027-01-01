// En øvelses-API, der findes i hukommelsen på https://api.kodegp.test. Intet sendes ud på nettet.
// Den svarer også med en gemt kopi af F1-stillingen på den adresse, hvor det rigtige API (Jolpica) har den.
// lavApi() -> { kald(metode, url, headers, tekst) -> { status, tekst, sek } eller { afbrudt }, log, nulstil() }
const lavApi = () => {
  const VAERT = 'https://api.kodegp.test', F1 = 'https://api.jolpi.ca', GAMMEL = 'https://api.kodesaga.test', NOEGLE = 'demo-123'; // GAMMEL: adressen, før siden skiftede navn. Gemt kode kan stadig bruge den.
  const KOERERE = [[1, 'Astrid', 'Ferrari', 27, 120], [2, 'Leif', 'McLaren', 41, 300], [3, 'Bo', 'Ferrari', 19, 15], [4, 'Selma', 'McLaren', 30, 210], [5, 'Ulf', 'Audi', 52, 80], [6, 'Signe', null, 35, 175], [7, 'Noor', 'McLaren', 24, 60]];
  const SEJRE = [[1, 1, 'Monaco', 90], [2, 2, 'Suzuka', 140], [3, 2, 'Spa', 40], [4, 4, 'Suzuka', 75], [5, 4, 'Silverstone', 200], [6, 1, 'Monza', 55], [7, 1, 'Suzuka', 30], [8, 6, 'Spa', 20]].map(([id, koerer_id, bane, praemie]) => ({ id, koerer_id, bane, praemie }));
  const VEJR = { Spa: [14, 12, 'NV', [16, 19, 11]], Monaco: [24, 3, 'S', [24, 26, 25]], Silverstone: [17, 8, 'V', [17, 15, 20]] };
  let koerere, ustabil; const log = [];
  const nulstil = () => { koerere = KOERERE.map(([id, navn, hold, alder, point]) => ({ id, navn, hold, alder, point })); ustabil = 0; log.length = 0; };
  nulstil();
  const svar = (status, data) => ({ status, tekst: data === undefined ? '' : JSON.stringify(data), sek: 0 });
  const fejl = (status, fejl) => svar(status, { fejl });

  function rute(metode, sti, q, headers, tekst) {
    let data; const [, navn, id] = sti.split('/');
    if (tekst) try { data = JSON.parse(tekst); } catch { return fejl(400, 'Indholdet er ikke gyldig JSON'); }
    const kun = (...m) => m.includes(metode) ? null : fejl(405, `${metode} er ikke tilladt her`);
    if (navn === 'koerere' && !id) {
      if (metode === 'GET') return svar(200, koerere.filter(p => (!q.has('hold') || p.hold === q.get('hold')) && (!q.has('min_point') || p.point >= +q.get('min_point'))));
      if (metode !== 'POST') return kun('GET', 'POST');
      if (typeof data?.navn !== 'string' || !data.navn.trim()) return fejl(400, 'Feltet navn mangler');
      const ny = { id: Math.max(0, ...koerere.map(p => p.id)) + 1, navn: data.navn, hold: data.hold ?? null, alder: data.alder ?? null, point: data.point ?? 0 };
      koerere.push(ny); return svar(201, ny);
    }
    if (navn === 'koerere') {
      const p = koerere.find(x => String(x.id) === id); if (!p) return fejl(404, 'Køreren findes ikke');
      if (metode === 'PUT' || metode === 'PATCH') { Object.assign(p, data, { id: p.id }); return svar(200, p); }
      if (metode === 'DELETE') { koerere = koerere.filter(x => x !== p); return svar(204); }
      return kun('GET') || svar(200, p);
    }
    const nej = kun('GET'); if (nej) return nej;
    if (navn === 'sejre') { const side = +(q.get('side') || 1); return svar(200, { side, sider: Math.ceil(SEJRE.length / 3), data: SEJRE.slice((side - 1) * 3, side * 3) }); }
    if (navn === 'vejr') { const v = VEJR[q.get('bane')]; return v ? svar(200, { bane: q.get('bane'), nu: { temperatur: v[0], vind: { styrke: v[1], retning: v[2] } }, prognose: v[3].map((temperatur, i) => ({ dag: ['mandag', 'tirsdag', 'onsdag'][i], temperatur })) }) : fejl(404, 'Banen er ukendt'); }
    if (navn === 'konto') return headers.authorization === 'Bearer ' + NOEGLE ? svar(200, { navn: 'Astrid', saldo: 120 }) : fejl(401, 'Nøglen mangler eller er forkert');
    if (navn === 'ustabil') return ++ustabil < 3 ? fejl(503, 'Overbelastet, prøv igen') : svar(200, { status: 'klar' });
    if (navn === 'nede') return fejl(503, 'Overbelastet, prøv igen');
    if (navn === 'langsom') return { ...svar(200, { status: 'endelig' }), sek: 10 };
    return fejl(404, 'Stien findes ikke');
  }

  const kald = (metode, url, headers = {}, tekst = '', timeout = null) => {
    let u; try { u = new URL(url); } catch { u = null; }
    if (u?.origin === F1) {
      const s = /^\/ergast\/f1\/2026\/driverstandings(\.json|\/)?$/i.test(u.pathname), r = s ? svar(200, F1_STILLING) : fejl(404, 'Øvelsesserveren har kun /ergast/f1/2026/driverstandings.json');
      log.push(`${metode} ${u.host}${u.pathname} → ${r.status}`); return { ...r, url: u.href };
    }
    if (!u || (u.origin !== VAERT && u.origin !== GAMMEL)) { log.push(`${metode} ${url} → ingen forbindelse`); return { afbrudt: u ? `Der er ingen server på ${u.host}. Her findes kun ${VAERT}` : `Ugyldig adresse: ${url}` }; }
    const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    const r = rute(metode, u.pathname.replace(/\/$/, ''), u.searchParams, h, tekst), vis = `${metode} ${decodeURIComponent(u.pathname + u.search.replace(/\+/g, ' '))}`;
    if (timeout !== null && r.sek > timeout) { log.push(`${vis} → timeout efter ${timeout} s`); return { timeout: 1 }; }
    log.push(`${vis} → ${r.status}`); return { ...r, url: u.href };
  };
  return { kald, log, nulstil };
};
