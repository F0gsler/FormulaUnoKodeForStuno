// Kurser og stier. Lektionerne ligger i kurser/<fil>.txt - formatet er beskrevet i README.md.
const KURSER = [
  { id: 'py', fil: 'python', navn: 'Lær Python', kort: 'Python', sprog: 'py', om: 'Variabler, funktioner, valg, løkker og samlinger. Begynd her, hvis du aldrig har kodet.' },
  { id: 'oop', fil: 'oop', navn: 'Objekter i Python', kort: 'Objekter', sprog: 'py', om: 'Klasser, indkapsling, arv og polymorfi. Lær at holde styr på større programmer.' },
  { id: 'fp', fil: 'fp', navn: 'Funktionel Python', kort: 'Funktioner', sprog: 'py', om: 'Rene funktioner, comprehensions og closures. Skriv kode med færre overraskelser.' },
  { id: 'al', fil: 'algo', navn: 'Algoritmer', kort: 'Algoritmer', sprog: 'py', om: 'Big O, søgning, sortering, rekursion, stakke og grafer.' },
  { id: 'js', fil: 'js', navn: 'Lær JavaScript', kort: 'JavaScript', sprog: 'js', om: 'Sproget i browseren: funktioner, arrays, objekter og async.' },
  { id: 'ht', fil: 'http', navn: 'HTTP og API’er', kort: 'HTTP', sprog: 'js', om: 'Hvordan programmer taler sammen over nettet. Kræver lidt JavaScript.' },
  { id: 'cs', fil: 'csharp', navn: 'Lær C#', kort: 'C#', sprog: 'cs', om: 'Typer, metoder, klasser, null, LINQ og async. Sproget bag .NET, her i en simulator.' },
  { id: 'ef', fil: 'efcore', navn: 'EF Core', kort: 'EF Core', sprog: 'cs', om: 'Gem C#-objekter i en database: DbContext, LINQ til SQL, relationer, tracking og migrationer. Kræver C# og gerne SQL.' },
  { id: 'sq', fil: 'sql', navn: 'Lær SQL', kort: 'SQL', sprog: 'sql', om: 'Spørg, saml, forbind og design data i en rigtig database.' },
];
const STIER = [
  { id: 'backend', navn: 'Backend', om: 'Byg det, brugeren ikke ser: logik, data og servere.', kurser: ['py', 'oop', 'al', 'sq', 'js', 'ht'] },
  { id: 'dotnet', navn: '.NET', om: 'Byg med C#, og gem data med EF Core.', kurser: ['cs', 'sq', 'ef'] },
  { id: 'web', navn: 'Web', om: 'Få sider til at reagere og hente data.', kurser: ['js', 'ht', 'sq'] },
  { id: 'data', navn: 'Data', om: 'Find svar i tal med Python og SQL.', kurser: ['py', 'sq', 'fp'] },
];
const SQL_DATA = `
CREATE TABLE vikinger (id INTEGER PRIMARY KEY, navn TEXT, hjem TEXT, alder INTEGER, guld INTEGER);
INSERT INTO vikinger VALUES (1,'Astrid','Ribe',27,120),(2,'Leif','Hedeby',41,300),(3,'Bo','Ribe',19,15),
 (4,'Gudrun','Hedeby',30,210),(5,'Ulf','Jelling',52,80),(6,'Signe',NULL,35,175),(7,'Harald','Hedeby',24,60);
CREATE TABLE togter (id INTEGER PRIMARY KEY, viking_id INTEGER, maal TEXT, aar INTEGER, bytte INTEGER);
INSERT INTO togter VALUES (1,1,'Paris',845,90),(2,2,'York',866,140),(3,2,'Dublin',871,40),
 (4,4,'York',866,75),(5,4,'Lindisfarne',855,200),(6,1,'London',872,55),(7,1,'York',867,30),(8,6,'Dublin',841,20);`;

// Gør en kursusfil til kapitler og lektioner.
function laesKursus(tekst) {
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
