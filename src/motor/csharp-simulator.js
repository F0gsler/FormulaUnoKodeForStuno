// En simulator til et udsnit af C# og EF Core, skrevet til undervisning. Den er IKKE .NET:
// koden bliver læst og fortolket i JavaScript, og databasen findes kun i hukommelsen.
// CS.koerProgram({ kode, foer, prep, test }, ud) -> { fejl, sql, kald, test }. HttpClient bruger lavApi() fra api-server.js.
const CS = (() => {
class CompFejl extends Error { constructor(kode, tekst, l) { super(`error ${kode}: ${tekst}`); this.l = l; this.comp = 1; } }
class Kast extends Error { constructor(o, l) { super(); this.o = o; this.l = l; } }
const komp = (k, t, l) => { throw new CompFejl(k, t, l || nu); };
let nu = 0; // linjen, der bliver kørt lige nu

// ===== Tokens =====
const OPS = ['??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '..'];
// {navn,-12} i en interpoleret tekst: bredden står efter et komma.
const medBredde = (s, l) => { const m = /,\s*(-?\d+)\s*$/.exec(s); return { tok: tokens(m ? s.slice(0, m.index) : s, l), bredde: m ? +m[1] : 0 }; };
function tokens(s, l = 1) {
  const r = []; let i = 0;
  const T = (k, v, x) => r.push({ k, v, l, ...x });
  const esc = c => ({ n: '\n', t: '\t', r: '\r', 0: '\0' })[c] ?? c;
  while (i < s.length) {
    const c = s[i]; let m;
    if (c === '\n') { l++; i++; } else if (/\s/.test(c)) i++;
    else if (s.startsWith('//', i) || c === '#') { while (i < s.length && s[i] !== '\n') i++; }
    else if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i); if (e < 0) komp('CS1035', "End-of-file found, '*/' expected", l); l += s.slice(i, e).split('\n').length - 1; i = e + 2; }
    else if (m = /^(\$@|@\$|\$|@)?"/.exec(s.slice(i, i + 3))) {
      const inter = (m[1] || '').includes('$'), ord = (m[1] || '').includes('@'), start = l; i += m[0].length;
      let t = ''; const dele = [];
      for (;;) {
        if (i >= s.length || (s[i] === '\n' && !ord)) komp('CS1010', 'Newline in constant', start);
        if (s[i] === '"') { if (ord && s[i + 1] === '"') { t += '"'; i += 2; continue; } i++; break; }
        if (s[i] === '\\' && !ord) { t += esc(s[i + 1]); i += 2; continue; }
        if (inter && (s[i] === '{' || s[i] === '}') && s[i + 1] === s[i]) { t += s[i]; i += 2; continue; }
        if (inter && s[i] === '{') {
          let d = 0, j = i + 1, q = false, kolon = -1;
          for (; j < s.length; j++) { const x = s[j]; if (x === '\n') komp('CS1010', 'Newline in constant', start); if (x === '"') q = !q; if (q) continue; if ('([{'.includes(x)) d++; else if (x === '}' && !d) break; else if (')]}'.includes(x)) d--; else if (x === ':' && !d && kolon < 0) kolon = j; }
          if (j >= s.length) komp('CS1513', '} expected', start);
          const slut = kolon < 0 ? j : kolon;
          dele.push(t, { ...medBredde(s.slice(i + 1, slut), l), fmt: kolon < 0 ? '' : s.slice(kolon + 1, j) }); t = ''; i = j + 1; continue;
        }
        if (s[i] === '\n') l++; t += s[i++];
      }
      inter ? T('inter', [...dele, t]) : T('str', t);
    }
    else if (c === "'") { const e = s[i + 1] === '\\'; if (s[i + (e ? 3 : 2)] !== "'") komp('CS1012', 'Too many characters in character literal', l); T('chr', e ? esc(s[i + 2]) : s[i + 1]); i += e ? 4 : 3; }
    else if (m = /^\d[\d_]*(\.\d[\d_]*)?([mMdDfFlL])?/.exec(s.slice(i, i + 40))) { T('num', m[0].replace(/[_a-z]/gi, ''), { suf: (m[2] || '').toLowerCase(), dec: m[1] }); i += m[0].length; }
    else if (m = /^@?[\p{L}_][\p{L}\p{N}_]*/u.exec(s.slice(i, i + 80))) { T('id', m[0].replace('@', '')); i += m[0].length; }
    else { const o = OPS.find(o => s.startsWith(o, i)) || c; if (!'+-*/%=<>!&|?:;,.(){}[]^~'.includes(o[0])) komp('CS1056', `Unexpected character '${c}'`, l); if (o === '?.' && /\d/.test(s[i + 2] || '')) { T('op', '?'); i++; } else { T('op', o); i += o.length; } }
  }
  r.push({ k: 'slut', v: '', l }); return r;
}

// ===== Parser =====
const INDB = { int: 1, long: 1, short: 1, byte: 1, double: 1, float: 1, decimal: 1, string: 1, bool: 1, char: 1, object: 1, void: 1 };
const NOEGLE = new Set('if else for foreach while do return break continue throw try catch finally using switch case default new class record enum interface struct public private protected internal static readonly const async await virtual override abstract sealed true false null this base is as in out ref typeof namespace int long double float decimal string bool char object void'.split(' '));
const MODS = new Set('public private protected internal static readonly const async virtual override abstract sealed partial required new'.split(' '));
class Parser {
  constructor(t) { this.t = t; this.i = 0; }
  get c() { return this.t[this.i]; }
  se(v, n = 0) { const t = this.t[this.i + n]; return t && (t.k === 'op' || t.k === 'id') && t.v === v; }
  tag(v) { if (this.se(v)) { this.i++; return true; } return false; }
  krav(v) {
    if (this.tag(v)) return;
    const f = this.t[this.i - 1] || this.c;
    ({ ';': () => komp('CS1002', '; expected', f.l), ')': () => komp('CS1026', ') expected', f.l), '}': () => komp('CS1513', '} expected', f.l), '{': () => komp('CS1514', '{ expected', f.l) }[v] || (() => komp('CS1003', `Syntax error, '${v}' expected`, f.l)))();
  }
  navn() { if (this.c.k === 'id' && !(NOEGLE.has(this.c.v))) return this.t[this.i++].v; komp('CS1001', 'Identifier expected', this.c.l); }
  proev(f) { const i = this.i; try { const r = f(); if (r) return r; } catch (e) { if (!e.comp) throw e; } this.i = i; return null; }

  type() {
    let t;
    if (this.tag('(')) { const a = []; do { a.push(this.type()); if (this.c.k === 'id') this.i++; } while (this.tag(',')); this.krav(')'); t = { n: 'tuple', a }; }
    else {
      if (this.c.k !== 'id' || (NOEGLE.has(this.c.v) && !INDB[this.c.v])) komp('CS1031', 'Type expected', this.c.l);
      t = { n: this.t[this.i++].v, a: [] };
      while (this.se('.') && this.t[this.i + 1].k === 'id') { this.i++; t.n = this.t[this.i++].v; }
      if (this.se('<')) { this.i++; if (!this.se('>')) do t.a.push(this.type()); while (this.tag(',')); this.krav('>'); }
    }
    for (;;) { if (this.se('?') ) { this.i++; t = { ...t, nul: 1 }; } else if (this.se('[') && this.se(']', 1)) { this.i += 2; t = { n: 'array', a: [t] }; } else return t; }
  }
  attr() { const r = []; while (this.se('[')) { this.i++; do { const n = this.navn(); let a = []; if (this.tag('(')) a = this.args(); r.push({ n, a }); } while (this.tag(',')); this.krav(']'); } return r; }
  mods() { const r = new Set(); while (this.c.k === 'id' && MODS.has(this.c.v) && !(this.se('new') && this.se('(', 1))) r.add(this.t[this.i++].v); return r; }
  typeParams() { const r = []; if (this.se('<')) { this.i++; do r.push(this.navn()); while (this.tag(',')); this.krav('>'); } return r; }
  where() { while (this.se('where')) { this.i++; this.navn(); this.krav(':'); do { if (this.tag('new')) { this.krav('('); this.krav(')'); } else if (this.se('class') || this.se('struct')) this.i++; else this.type(); } while (this.tag(',')); } }
  params() {
    const r = []; this.krav('(');
    if (!this.se(')')) do { this.attr(); const ext = this.tag('this'); if (this.se('out') || this.se('ref') || this.se('params')) komp('CS8000', 'out, ref og params i egne metoder findes ikke i simulatoren', this.c.l); const t = this.type(), n = this.navn(); r.push({ t, n, ext, std: this.tag('=') ? this.udtryk() : null }); } while (this.tag(','));
    this.krav(')'); return r;
  }
  fil() {
    const typer = [], st = [];
    while (this.c.k !== 'slut') {
      if (this.se('using') && !this.se('var', 1) && !this.se('(', 1)) { const p = this.i; this.i++; this.tag('static'); let ok = false; while (this.c.k === 'id' || this.se('.')) { this.i++; ok = true; } if (ok && this.tag(';')) continue; if (!this.se('=')&&this.t[this.i-1].k!=='id') this.krav(';'); if (this.c.l > this.t[this.i - 1].l) this.krav(';'); this.i = p; }
      if (this.tag('namespace')) { while (this.c.k === 'id' || this.se('.')) this.i++; if (this.tag(';')) continue; this.krav('{'); while (!this.se('}')) { if (this.c.k === 'slut') this.krav('}'); typer.push(this.typeDekl() || komp('CS1022', 'Type or namespace definition, or end-of-file expected', this.c.l)); } this.i++; continue; }
      const d = this.typeDekl();
      if (d) typer.push(d); else { if (typer.length) komp('CS8803', 'Top-level statements must precede namespace and type declarations.', this.c.l); st.push(this.saetning()); }
    }
    return { typer, st };
  }
  typeDekl() {
    const p = this.i, a = this.attr(), m = this.mods();
    const slags = ['class', 'record', 'enum', 'interface', 'struct'].find(x => this.se(x));
    if (!slags) { this.i = p; return null; }
    const l = this.c.l; this.i++; if (slags === 'record') this.tag('class') || this.tag('struct');
    const d = { slags, l, navn: this.navn(), m, a, med: [], base: [], tp: slags === 'enum' ? [] : this.typeParams() };
    if (slags === 'enum') { if (this.tag(':')) this.type(); this.krav('{'); d.vaerdier = []; while (!this.se('}')) { const n = this.navn(); d.vaerdier.push({ n, v: this.tag('=') ? this.udtryk() : null }); if (!this.tag(',')) break; } this.krav('}'); this.tag(';'); return d; }
    if (this.se('(')) d.prim = this.params();
    if (this.tag(':')) do { const t = this.type(); if (this.tag('(')) t.args = this.args(); d.base.push(t); } while (this.tag(','));
    this.where();
    if (this.tag(';')) return d;
    this.krav('{'); while (!this.se('}')) { if (this.c.k === 'slut') this.krav('}'); d.med.push(this.medlem(d)); } this.i++; this.tag(';'); return d;
  }
  medlem(d) {
    const a = this.attr(), p0 = this.i, m = this.mods(), l = this.c.l;
    if (['class', 'record', 'enum', 'interface', 'struct'].some(x => this.se(x))) { this.i = p0; return { k: 'type', d: this.typeDekl() }; }
    if (this.se(d.navn) && this.se('(', 1)) { this.i++; const x = { k: 'ctor', m, l, p: this.params(), init: null }; if (this.tag(':')) { x.init = { hvad: this.t[this.i++].v, args: (this.krav('('), this.args()) }; } x.b = this.krop(); return x; }
    const t = this.type(), n = this.navn(), x = { m, a, t, n, l };
    if (this.se('(') || this.se('<')) { x.k = 'metode'; x.tp = this.typeParams(); x.p = this.params(); this.where(); x.b = this.tag(';') ? null : this.krop(); if (!x.b && !m.has('abstract') && d.slags !== 'interface') komp('CS0501', `'${d.navn}.${n}(...)' must declare a body because it is not marked abstract, extern, or partial`, l); return x; }
    if (this.tag('=>')) { x.k = 'prop'; x.get = { k: 'ret', v: this.udtryk(), l }; this.krav(';'); return x; }
    if (this.tag('{')) {
      x.k = 'prop'; x.auto = 1;
      while (!this.tag('}')) {
        const am = this.mods(), w = this.c.v; if (!['get', 'set', 'init'].includes(w)) komp('CS1014', 'A get or set accessor expected', this.c.l); this.i++;
        const b = this.tag(';') ? null : this.krop(); if (b) x.auto = 0;
        if (w === 'get') x.get = b || 1; else { x.set = b || 1; x.setM = am; x.initO = w === 'init'; }
      }
      if (this.tag('=')) { x.init = this.udtryk(); this.krav(';'); } return x;
    }
    x.k = 'felt'; if (this.tag('=')) x.init = this.udtryk(); this.krav(';'); return x;
  }
  krop() { const l = this.c.l; if (this.tag('=>')) { const v = this.se('throw') ? null : this.udtryk(); if (!v) { this.i++; const t = { k: 'throw', v: this.udtryk(), l }; this.krav(';'); return t; } this.krav(';'); return { k: 'pil', v, l }; } return this.blok(); }
  blok() { const l = this.c.l; this.krav('{'); const s = []; while (!this.se('}')) { if (this.c.k === 'slut') this.krav('}'); s.push(this.saetning()); } this.i++; return { k: 'blok', s, l }; }
  erDekl() { return this.proev(() => { const i = this.i, t = this.type(), n = this.c.k === 'id' && !NOEGLE.has(this.c.v) && this.navn(); const ok = n && (this.se('=') || this.se(';') || this.se(',') || this.se('in') || this.se('(') || this.se('<') || this.c.l > this.t[this.i - 1].l); this.i = i; return ok ? { ja: 1 } : null; }); }
  dekl() { const l = this.c.l, t = this.type(), v = []; do { const n = this.navn(); v.push({ n, init: this.tag('=') ? t.n === 'array' && this.se('{') ? this.N('nyarr', { t: t.a[0], e: this.init().map(x => x.v) }, l) : this.udtryk() : null }); } while (this.tag(',')); return { k: 'dekl', t, v, l }; }
  saetning() {
    const l = this.c.l, S = (k, x) => ({ k, l, ...x });
    if (this.se('{')) return this.blok();
    if (this.tag(';')) return S('tom');
    if (this.tag('if')) { this.krav('('); const c = this.udtryk(); this.krav(')'); const a = this.saetning(); return S('if', { c, a, b: this.tag('else') ? this.saetning() : null }); }
    if (this.tag('while')) { this.krav('('); const c = this.udtryk(); this.krav(')'); return S('while', { c, b: this.saetning() }); }
    if (this.tag('do')) { const b = this.saetning(); this.krav('while'); this.krav('('); const c = this.udtryk(); this.krav(')'); this.krav(';'); return S('do', { c, b }); }
    if (this.tag('for')) { this.krav('('); let a = null; if (!this.se(';')) a = this.erDekl() ? this.dekl() : { k: 'udt', v: this.udtryk(), l }; this.krav(';'); const c = this.se(';') ? null : this.udtryk(); this.krav(';'); const s = []; if (!this.se(')')) do s.push(this.udtryk()); while (this.tag(',')); this.krav(')'); return S('for', { a, c, s, b: this.saetning() }); }
    if (this.se('foreach') || (this.se('await') && this.se('foreach', 1))) { this.tag('await'); this.i++; this.krav('('); const t = this.type(); let n; if (this.se('(')) { this.i++; n = []; do n.push(this.navn()); while (this.tag(',')); this.krav(')'); } else n = this.navn(); this.krav('in'); const v = this.udtryk(); this.krav(')'); return S('foreach', { t, n, v, b: this.saetning() }); }
    if (this.tag('return')) { const v = this.se(';') ? null : this.udtryk(); this.krav(';'); return S('ret', { v }); }
    if (this.tag('break')) { this.krav(';'); return S('break'); }
    if (this.tag('continue')) { this.krav(';'); return S('continue'); }
    if (this.tag('throw')) { const v = this.se(';') ? null : this.udtryk(); this.krav(';'); return S('throw', { v }); }
    if (this.tag('try')) { const b = this.blok(), c = []; while (this.tag('catch')) { const x = { t: null, n: null }; if (this.tag('(')) { x.t = this.type(); if (this.c.k === 'id') x.n = this.navn(); this.krav(')'); } if (this.tag('when')) { this.krav('('); x.naar = this.udtryk(); this.krav(')'); } x.b = this.blok(); c.push(x); } const f = this.tag('finally') ? this.blok() : null; if (!c.length && !f) komp('CS1524', 'Expected catch or finally', this.c.l); return S('try', { b, c, f }); }
    if (this.se('using') || (this.se('await') && this.se('using', 1))) { this.tag('await'); this.i++; if (this.tag('(')) { const d = this.erDekl() ? this.dekl() : { k: 'udt', v: this.udtryk(), l }; this.krav(')'); return S('using', { d, b: this.saetning() }); } const d = this.dekl(); this.krav(';'); return { ...d, using: 1 }; }
    if (this.tag('switch')) {
      this.krav('('); const v = this.udtryk(); this.krav(')'); this.krav('{'); const c = [];
      while (!this.tag('}')) { const x = { p: [], s: [] }; while (this.se('case') || (this.se('default') && this.se(':', 1))) { if (this.tag('default')) x.p.push(null); else { this.i++; x.p.push({ p: this.moenster(), naar: this.tag('when') ? this.udtryk() : null }); } this.krav(':'); } if (!x.p.length) komp('CS1513', '} expected', this.c.l); while (!this.se('case') && !this.se('default') && !this.se('}')) { if (this.c.k === 'slut') this.krav('}'); x.s.push(this.saetning()); } c.push(x); }
      return S('switch', { v, c });
    }
    this.tag('const');
    const p = this.i, as = this.tag('static') | this.tag('async') | this.tag('static'); if (!as) this.i = p;
    if (as || this.erDekl()) {
      const f = this.proev(() => { const t = this.type(), n = this.navn(); if (!this.se('(') && !this.se('<')) return null; const tp = this.typeParams(), pa = this.params(); return { t, n, p: pa, tp }; });
      if (f) { this.where(); return S('funk', { f: { k: 'metode', m: new Set(this.t.slice(p, this.i).filter(x => x.v === 'async').map(() => 'async')), l, ...f, b: this.krop() } }); }
      const d = this.dekl(); this.krav(';'); return d;
    }
    const v = this.udtryk();
    if (!['kald', 'tildel', 'inc', 'await', 'new'].includes(v.k) && !(v.k === 'maaske' && v.i.k === 'kald')) { if (!this.se(';')) this.krav(';'); komp('CS0201', 'Only assignment, call, increment, decrement, await, and new object expressions can be used as a statement', l); }
    this.krav(';'); return S('udt', { v });
  }

  // ----- Udtryk -----
  N(k, x, l) { return { k, l: l || this.c.l, ...x }; }
  udtryk() {
    const l = this.c.l, lam = this.lambda(); if (lam) return lam;
    if (this.tag('throw')) return this.N('kast', { v: this.udtryk() }, l);
    const a = this.tern();
    for (const o of ['=', '+=', '-=', '*=', '/=', '%=', '??=']) if (this.se(o)) { this.i++; if (!['id', 'med', 'idx'].includes(a.k)) komp('CS0131', 'The left-hand side of an assignment must be a variable, property or indexer', l); return this.N('tildel', { o, a, b: this.udtryk() }, l); }
    return a;
  }
  lambda() {
    const l = this.c.l;
    return (this.se('(') || this.se('async') || this.c.k === 'id') ? (() => {
      const p = this.i, asyn = this.tag('async'); let ps = null;
      if (this.c.k === 'id' && this.se('=>', 1) && !NOEGLE.has(this.c.v)) ps = [{ n: this.t[this.i++].v }];
      else if (this.se('(')) ps = this.proev(() => { this.i++; const r = []; if (!this.se(')')) do { if (this.c.k === 'id' && (this.se(',', 1) || this.se(')', 1))) r.push({ n: this.t[this.i++].v }); else { const t = this.type(); r.push({ t, n: this.navn() }); } } while (this.tag(',')); this.krav(')'); return this.se('=>') ? r : null; });
      if (!ps) { this.i = p; return null; }
      this.krav('=>'); return this.N('lam', { p: ps, asyn, b: this.se('{') ? this.blok() : null, v: this.t[this.i - 1].v === '}' && this.t[this.i - 1].k === 'op' ? null : this.udtryk() }, l);
    })() : null;
  }
  tern() { const l = this.c.l, c = this.coal(); if (this.se('?')) { this.i++; const a = this.udtryk(); this.krav(':'); return this.N('tern', { c, a, b: this.udtryk() }, l); } return c; }
  coal() { const l = this.c.l, a = this.bin(0); if (this.tag('??')) return this.N('coal', { a, b: this.se('throw') ? this.udtryk() : this.coal() }, l); return a; }
  bin(n) {
    const LAG = [['||'], ['&&'], ['|'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
    if (n === LAG.length) return this.unaer();
    let a = this.bin(n + 1);
    for (;;) {
      const l = this.c.l;
      if (n === 5 && this.tag('is')) { a = this.N('is', { a, p: this.moenster() }, l); continue; }
      if (n === 5 && this.tag('as')) { a = this.N('as', { a, t: this.type() }, l); continue; }
      const o = this.c.k === 'op' && LAG[n].find(o => o === this.c.v); if (!o) return a;
      this.i++; a = this.N('bin', { o, a, b: this.bin(n + 1) }, l);
    }
  }
  unaer() {
    const l = this.c.l;
    if (this.tag('!')) return this.N('ikke', { a: this.unaer() }, l);
    if (this.tag('-')) return this.N('neg', { a: this.unaer() }, l);
    if (this.tag('+')) return this.unaer();
    if (this.tag('await')) return this.N('await', { a: this.unaer() }, l);
    if (this.se('++') || this.se('--')) { const o = this.t[this.i++].v; return this.N('inc', { o, foer: 1, a: this.unaer() }, l); }
    if (this.se('(')) {
      const c = this.proev(() => { this.i++; const ind = INDB[this.c.v], t = this.type(); this.krav(')'); const n = this.c; if (ind ? !(n.k === 'op' && !'(-'.includes(n.v)) : (n.k === 'id' && !['is', 'as', 'and', 'or', 'in', 'when', 'with', 'switch'].includes(n.v)) || n.k === 'str' || n.k === 'num') return t; return null; });
      if (c) return this.N('cast', { t: c, a: this.unaer() }, l);
    }
    return this.postfix(this.prim());
  }
  args() { const r = []; if (!this.se(')')) do { const l = this.c.l; let navn = null; if (this.c.k === 'id' && this.se(':', 1)) { navn = this.navn(); this.i++; } if (this.tag('out')) { let n; if (this.se('_')) { this.i++; n = null; } else if (this.erUd()) { this.type(); n = this.navn(); r.push({ k: 'out', n, ny: 1, l }); continue; } else n = this.navn(); r.push({ k: 'out', n, l }); continue; } const v = this.udtryk(); r.push(navn ? { k: 'navngivet', n: navn, v, l } : v); } while (this.tag(',')); this.krav(')'); return r; }
  erUd() { return this.c.k === 'id' && this.t[this.i + 1].k === 'id'; }
  postfix(a) {
    for (;;) {
      const l = this.c.l;
      if (this.tag('.')) a = this.N('med', { a, n: this.navn(), ta: this.gen() }, l);
      else if (this.tag('?.')) { const p = { k: 'pladsholder', l }; let i = this.N('med', { a: p, n: this.navn(), ta: this.gen() }, l); i = this.postfix(i); return this.N('maaske', { a, p, i }, l); }
      else if (this.tag('(')) a = this.N('kald', { a, args: this.args() }, l);
      else if (this.tag('[')) { const i = this.se('^') ? (this.i++, this.N('fra', { v: this.udtryk() }, l)) : this.udtryk(); this.krav(']'); a = this.N('idx', { a, i }, l); }
      else if (this.se('++') || this.se('--')) a = this.N('inc', { o: this.t[this.i++].v, a }, l);
      else if (this.se('!') && !this.se('=', 1) ) this.i++;
      else if (this.se('with') && this.se('{', 1)) { this.i++; a = this.N('with', { a, init: this.init() }, l); }
      else if (this.se('switch') && this.se('{', 1)) { this.i += 2; const c = []; while (!this.se('}')) { const p = this.moenster(), naar = this.tag('when') ? this.udtryk() : null; this.krav('=>'); c.push({ p, naar, v: this.udtryk() }); if (!this.tag(',')) break; } this.krav('}'); a = this.N('sw', { a, c }, l); }
      else return a;
    }
  }
  gen() { if (!this.se('<')) return null; return this.proev(() => { this.i++; const r = []; do r.push(this.type()); while (this.tag(',')); this.krav('>'); return this.se('(') ? r : null; }); }
  init() { this.krav('{'); const r = []; while (!this.se('}')) { if (this.c.k === 'id' && this.se('=', 1)) { const n = this.navn(); this.i++; r.push({ n, v: this.se('{') ? { k: 'liste', e: this.init().map(x => x.v), l: this.c.l } : this.udtryk() }); } else if (this.se('[')) { this.i++; const kn = this.udtryk(); this.krav(']'); this.krav('='); r.push({ kn, v: this.udtryk() }); } else if (this.tag('{')) { const kn = this.udtryk(); this.krav(','); r.push({ kn, v: this.udtryk() }); this.krav('}'); } else r.push({ v: this.udtryk() }); if (!this.tag(',')) break; } this.krav('}'); return r; }
  prim() {
    const t = this.c, l = t.l, K = (v) => { this.i++; return this.N('konst', { v }, l); };
    if (t.k === 'num') return K(t.suf === 'm' ? new D(+t.v, 'decimal', (t.dec || '.').length - 1) : t.dec || t.suf === 'd' || t.suf === 'f' ? new D(+t.v, 'double') : +t.v);
    if (t.k === 'str') return K(t.v); if (t.k === 'chr') return K(new Ch(t.v));
    if (t.k === 'inter') { this.i++; return this.N('inter', { d: t.v.map(x => { if (typeof x === 'string') return x; const p = new Parser(x.tok), v = p.udtryk(); if (p.c.k !== 'slut') komp('CS1003', "Syntax error, '}' expected", l); return { v, fmt: x.fmt, bredde: x.bredde }; }) }, l); }
    if (this.tag('(')) { const v = this.udtryk(); if (this.se(',')) { const e = [v]; while (this.tag(',')) e.push(this.udtryk()); this.krav(')'); return this.N('tuple', { e }, l); } this.krav(')'); return this.N('par', { v }, l); }
    if (this.tag('[')) { const e = []; while (!this.se(']')) { e.push(this.tag('..') ? { k: 'spred', v: this.udtryk() } : this.udtryk()); if (!this.tag(',')) break; } this.krav(']'); return this.N('liste', { e }, l); }
    if (t.k === 'id') {
      switch (t.v) {
        case 'true': return K(true); case 'false': return K(false); case 'null': return K(null);
        case 'this': this.i++; return this.N('this', {}, l); case 'base': this.i++; return this.N('base', {}, l);
        case 'default': this.i++; if (this.tag('(')) { const x = this.type(); this.krav(')'); return this.N('def', { t: x }, l); } return this.N('def', { t: null }, l);
        case 'typeof': case 'nameof': { this.i++; this.krav('('); const v = this.udtryk(); this.krav(')'); return this.N('konst', { v: v.n || '' }, l); }
        case 'new': {
          this.i++;
          if (this.se('{')) { const r = []; this.i++; while (!this.se('}')) { if (this.c.k === 'id' && this.se('=', 1)) { const n = this.navn(); this.i++; r.push({ n, v: this.udtryk() }); } else { const v = this.udtryk(); if (v.k !== 'med' && v.k !== 'id') komp('CS0746', 'Invalid anonymous type member declarator.', l); r.push({ n: v.n, v }); } if (!this.tag(',')) break; } this.krav('}'); return this.N('anon', { f: r }, l); }
          if (this.tag('[')) { this.krav(']'); return this.N('nyarr', { t: null, e: this.init().map(x => x.v) }, l); }
          if (this.tag('(')) return this.N('new', { t: null, args: this.args(), init: this.se('{') ? this.init() : null }, l);
          let ty = this.type();
          if (this.tag('[')) { const n = this.udtryk(); this.krav(']'); return this.N('nyarr', { t: ty, n }, l); }
          if (ty.n === 'array') return this.N('nyarr', { t: ty.a[0], e: this.init().map(x => x.v) }, l);
          let a = [], har = this.tag('('); if (har) a = this.args(); else if (!this.se('{')) komp('CS1526', 'A new expression requires an argument list or (), [], or {} after type', l);
          return this.N('new', { t: ty, args: a, init: this.se('{') ? this.init() : null }, l);
        }
      }
      if (INDB[t.v]) { this.i++; return this.N('id', { n: t.v }, l); }
      if (NOEGLE.has(t.v)) komp('CS1525', `Invalid expression term '${t.v}'`, l);
      this.i++; return this.N('id', { n: t.v, ta: this.gen() }, l);
    }
    komp('CS1525', `Invalid expression term '${t.v}'`, l);
  }
  moenster() { let a = this.moOg(); while (this.tag('or')) a = { k: 'or', a, b: this.moOg() }; return a; }
  moOg() { let a = this.mo1(); while (this.tag('and')) a = { k: 'and', a, b: this.mo1() }; return a; }
  mo1() {
    if (this.tag('not')) return { k: 'not', a: this.mo1() };
    for (const o of ['<=', '>=', '<', '>']) if (this.tag(o)) return { k: 'rel', o, v: this.bin(6) };
    if (this.se('_')) { this.i++; return { k: 'alt' }; }
    if (this.tag('(')) { const m = this.moenster(); this.krav(')'); return m; }
    if (this.se('{')) return this.moProp(null);
    if (this.c.k === 'id' && !['null', 'true', 'false'].includes(this.c.v)) { const r = this.proev(() => { const t = this.type(); if (this.se('{')) return this.moProp(t); let n = null; if (this.c.k === 'id' && !NOEGLE.has(this.c.v) && !['and', 'or', 'when'].includes(this.c.v)) n = this.navn(); return this.se('.') || this.se('(') ? null : { k: 'type', t, n }; }); if (r && (r.k !== 'type' || r.n || INDB[r.t.n] || !this.t[this.i - 2] || this.t[this.i - 2].v !== '.')) return r; if (r) { this.i -= 1; while (this.t[this.i - 1].v === '.') this.i -= 2; } }
    return { k: 'v', v: this.bin(6) };
  }
  moProp(t) { this.krav('{'); const f = []; while (!this.se('}')) { const n = this.navn(); this.krav(':'); f.push({ n, p: this.moenster() }); if (!this.tag(',')) break; } this.krav('}'); let n = null; if (this.c.k === 'id' && !NOEGLE.has(this.c.v) && !['and', 'or', 'when'].includes(this.c.v)) n = this.navn(); return { k: 'prop', t, f, n }; }
}

// ===== Værdier =====
class D { constructor(v, k, s) { this.k = k; this.s = k === 'decimal' ? Math.min(s ?? ((String(v).split('.')[1] || '').length), 28) : 0; this.v = k === 'decimal' ? +v.toFixed(Math.min(this.s, 15)) : v; } }
class Ch { constructor(v) { this.v = v; } }
class L { constructor(a, slags = 'seq', t = null) { this.a = a; this.slags = slags; this.t = t; } }     // List, array og IEnumerable
class Dict { constructor(kt, vt) { this.m = new Map(); this.kt = kt; this.vt = vt; } }
class Obj { constructor(c) { this.c = c; this.f = {}; } }
class En { constructor(c, n, v) { this.c = c; this.n = n; this.v = v; } }
class Task { constructor(v) { this.v = v; } }
class KlasseRef { constructor(c) { this.c = c; } }
class Tup { constructor(e) { this.e = e; } }
const nogle = v => v instanceof D ? 'n' + v.v : typeof v === 'number' ? 'n' + v : typeof v === 'string' ? 's' + v : v instanceof Ch ? 'c' + v.v : v instanceof En ? 'e' + v.c.navn + v.n : v instanceof Obj && (v.c.anon || v.c.slags === 'record') ? 'r' + v.c.navn + Object.entries(v.f).map(([k, x]) => k + nogle(x)).join('|') : v instanceof Tup ? 't' + v.e.map(nogle).join('|') : v;
const tal = v => typeof v === 'number' ? v : v instanceof D ? v.v : v instanceof Ch ? v.v.charCodeAt(0) : v instanceof En ? v.v : null;
const lig = (a, b) => { a ??= null; b ??= null; if (a === b) return true; if (a === null || b === null) return false; const x = nogle(a), y = nogle(b); return x === y; };
const enTal = (v, s) => { if (s === undefined) { if (Number.isNaN(v)) return 'NaN'; if (!isFinite(v)) return v > 0 ? '∞' : '-∞'; return String(v).replace(/e([+-])(\d)$/, 'E$10$2').replace('e', 'E'); } return v.toFixed(s); };
const fmt = (v, f) => {
  if (v === null || v === undefined) return '';
  const n = typeof v === 'number' || v instanceof D ? tal(v) : null;
  if (f && n !== null) { const m = /^([FNPDC])(\d*)$/i.exec(f.trim()); if (m) { const k = m[1].toUpperCase(), d = m[2] === '' ? 2 : +m[2], g = (x, d) => { const e = Math.round((Math.abs(x) + 1e-12) * 10 ** d) / 10 ** d; return (x < 0 && e ? '-' : '') + e.toFixed(d); }; if (k === 'D') return String(n).padStart(+m[2] || 0, '0'); if (k === 'F') return g(n, d); const t = g(k === 'P' ? n * 100 : n, d).replace(/\B(?=(\d{3})+(?!\d))/g, (x, y, i, s) => s.lastIndexOf('.', i) >= 0 ? '' : ','); return k === 'P' ? t + ' %' : k === 'C' ? '¤' + t : t; } if (/^[0#.,]+$/.test(f)) { const d = (f.split('.')[1] || ''); let t = n.toFixed(d.length); for (let i = d.length; i-- > 0 && d[i] === '#' && t.endsWith('0');) t = t.slice(0, -1); return t.replace(/\.$/, ''); } }
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number' || typeof v === 'string') return String(v);
  if (v instanceof D) return v.k === 'decimal' ? enTal(v.v, v.s) : enTal(v.v);
  if (v instanceof Ch) return v.v; if (v instanceof En) return v.n;
  if (v instanceof Tup) return '(' + v.e.map(x => fmt(x)).join(', ') + ')';
  if (v instanceof Task) return `System.Threading.Tasks.Task\`1[${tnavn(v.v, 1)}]`;
  if (v instanceof L) return v.slags === 'array' ? tnavn(v, 1) : `System.Collections.Generic.List\`1[${v.t ? sysNavn(v.t.n) : v.a.length ? tnavn(v.a[0], 1) : 'System.Object'}]`;
  if (v instanceof Dict) return 'System.Collections.Generic.Dictionary`2[System.String,System.Object]';
  if (v instanceof Q) return 'Microsoft.EntityFrameworkCore.Query.Internal.EntityQueryable`1[' + v.ent.navn + ']';
  if (v instanceof Obj) {
    const m = findM(v.c, 'ToString', 0); if (m) return kaldM(v, m, []);
    if (v.c.anon) return '{ ' + Object.entries(v.f).map(([k, x]) => `${k} = ${fmt(x)}`).join(', ') + ' }';
    if (v.c.slags === 'record') return `${v.c.navn} { ${Object.entries(v.f).map(([k, x]) => `${k} = ${fmt(x)}`).join(', ')} }`;
    if (erA(v.c, 'Exception')) return `${exNavn(v.c)}: ${v.f.Message}`;
    return v.c.navn;
  }
  return String(v);
};
const sysNavn = n => ({ int: 'System.Int32', string: 'System.String', double: 'System.Double', decimal: 'System.Decimal', bool: 'System.Boolean' })[n] || n;
const tnavn = (v, sys) => { const n = v?.tn ? v.tn : v === null ? '<null>' : typeof v === 'number' ? 'int' : typeof v === 'string' ? 'string' : typeof v === 'boolean' ? 'bool' : v instanceof D ? v.k : v instanceof Ch ? 'char' : v instanceof Obj ? (v.c.anon ? '<anonymous type>' : v.c.navn) : v instanceof En ? v.c.navn : v instanceof Task ? (v.v === undefined ? 'Task' : `Task<${tnavn(v.v)}>`) : v instanceof L ? (v.slags === 'array' ? `${v.t ? tstr(v.t) : v.a.length ? tnavn(v.a[0]) : 'object'}[]` : `${v.slags === 'list' ? 'List' : 'IEnumerable'}<${v.t ? tstr(v.t) : v.a.length ? tnavn(v.a[0]) : 'T'}>`) : v instanceof Dict ? `Dictionary<${tstr(v.kt)}, ${tstr(v.vt)}>` : v instanceof Q ? `${v instanceof DbSet ? 'DbSet' : 'IQueryable'}<${v.ent.navn}>` : typeof v === 'function' ? 'method group' : v instanceof KlasseRef ? v.c.navn : v === undefined ? 'void' : v.ty || 'object'; return sys ? sysNavn(n) : n; };
const tstr = t => !t ? 'object' : t.n === 'array' ? tstr(t.a[0]) + '[]' : t.n + (t.a?.length ? `<${t.a.map(tstr).join(', ')}>` : '') + (t.nul ? '?' : '');
const HELTAL = { int: 1, long: 1, short: 1, byte: 1 };
const standard = t => { if (!t || t.nul) return null; if (HELTAL[t.n]) return 0; if (t.n === 'double' || t.n === 'float') return new D(0, 'double'); if (t.n === 'decimal') return new D(0, 'decimal', 0); if (t.n === 'bool') return false; if (t.n === 'char') return new Ch('\0'); const c = kl[t.n]; if (c && c.slags === 'enum') return c.v[0]; return null; };
const vaerditype = t => HELTAL[t.n] || ['double', 'float', 'decimal', 'bool', 'char'].includes(t.n) || kl[t.n]?.slags === 'enum';
const LISTER = ['IEnumerable', 'ICollection', 'IList', 'IReadOnlyList', 'IReadOnlyCollection'];
function tving(v, t, l) { // implicit konvertering til en erklæret type
  if (!t || t.n === 'var' || t.n === 'object' || t.n === 'dynamic') return v;
  const nej = (k = 'CS0029') => komp(k, `Cannot implicitly convert type '${tnavn(v)}' to '${tstr(t)}'${k === 'CS0266' ? '. An explicit conversion exists (are you missing a cast?)' : ''}`, l);
  if (v === undefined) nej();
  if (v === null) { if (vaerditype(t) && !t.nul) komp('CS0037', `Cannot convert null to '${tstr(t)}' because it is a non-nullable value type`, l); return v; }
  if (v instanceof Task) { if (t.n !== 'Task' && t.n !== 'ValueTask') nej(); return v; }
  if (HELTAL[t.n]) { if (typeof v === 'number') return v; if (v instanceof Ch) return tal(v); return nej(v instanceof D ? 'CS0266' : undefined); }
  if (t.n === 'double' || t.n === 'float') { if (v instanceof D) return v.k === 'double' ? v : nej('CS0266'); return typeof v === 'number' ? new D(v, 'double') : nej(); }
  if (t.n === 'decimal') { if (v instanceof D) return v.k === 'decimal' ? v : nej('CS0266'); return typeof v === 'number' ? new D(v, 'decimal', 0) : nej(); }
  if (t.n === 'string') return typeof v === 'string' ? v : nej(); if (t.n === 'bool') return typeof v === 'boolean' ? v : nej(); if (t.n === 'char') return v instanceof Ch ? v : nej();
  if (t.n === 'array') { if (!(v instanceof L)) nej(); if (v.slags === 'coll') return new L(v.a.map(x => tving(x, t.a[0], l)), 'array', t.a[0]); if (v.slags !== 'array') nej(v.slags === 'seq' ? 'CS0266' : undefined); return v; }
  if (t.n === 'List' || t.n === 'HashSet') { if (v instanceof Q) nej('CS0266'); if (!(v instanceof L)) nej(); const s = t.n === 'List' ? 'list' : 'set'; if (v.slags === 'coll') return new L(v.a.map(x => tving(x, t.a[0], l)), s, t.a[0]); if (v.slags !== s) nej(v.slags === 'seq' ? 'CS0266' : undefined); if (v.t && t.a[0] && tstr(v.t) !== tstr(t.a[0]) && !v.t.nul && !t.a[0].nul) nej(); return v; }
  if (LISTER.includes(t.n)) { if (v instanceof L) { if (v.slags === 'coll') return new L(v.a.map(x => tving(x, t.a[0], l)), 'list', t.a[0]); if (v.slags === 'seq' && t.n !== 'IEnumerable') nej('CS0266'); return v; } return v instanceof Q || v instanceof Dict ? v : nej(); }
  if (t.n === 'IQueryable') return v instanceof Q ? v : nej(v instanceof L ? 'CS0266' : undefined);
  const c = kl[t.n]; if (c) { if (c.slags === 'enum') return v instanceof En && v.c === c ? v : nej(); if (!(v instanceof Obj) || !erA(v.c, c.navn)) nej(v instanceof Obj && erA(c, v.c.navn) ? 'CS0266' : undefined); }
  return v;
}

// ===== Klasser =====
let kl, ud, sqlLog, lagre, kaldDybde;
const erA = (c, n) => { for (; c; c = c.far) if (c.navn === n || c.ifc?.includes(n)) return true; return false; };
const EXC = { Exception: null, SystemException: 'Exception', InvalidOperationException: 'Exception', NotSupportedException: 'Exception', NotImplementedException: 'Exception', ObjectDisposedException: 'InvalidOperationException', ArgumentException: 'Exception', ArgumentNullException: 'ArgumentException', ArgumentOutOfRangeException: 'ArgumentException', FormatException: 'Exception', DivideByZeroException: 'Exception', NullReferenceException: 'Exception', IndexOutOfRangeException: 'Exception', KeyNotFoundException: 'Exception', InvalidCastException: 'Exception', DbUpdateException: 'Exception', DbUpdateConcurrencyException: 'DbUpdateException', SqliteException: 'Exception', JsonException: 'Exception', HttpRequestException: 'Exception', TaskCanceledException: 'Exception' };
const exNavn = c => ({ KeyNotFoundException: 'System.Collections.Generic.KeyNotFoundException', DbUpdateException: 'Microsoft.EntityFrameworkCore.DbUpdateException', DbUpdateConcurrencyException: 'Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException', SqliteException: 'Microsoft.Data.Sqlite.SqliteException', JsonException: 'System.Text.Json.JsonException', HttpRequestException: 'System.Net.Http.HttpRequestException', TaskCanceledException: 'System.Threading.Tasks.TaskCanceledException' })[c.navn] || (c.navn in EXC ? 'System.' : '') + c.navn;
const kast = (n, tekst, inner) => { const o = new Obj(kl[n]); o.f.Message = tekst; o.f.InnerException = inner || null; throw new Kast(o, nu); };
const nyKl = (navn, slags = 'class') => ({ navn, slags, far: null, ifc: [], medl: {}, felter: [], ctor: [], stat: {}, m: new Set(['public']) });
const grundKl = () => { kl = {}; for (const n in EXC) { kl[n] = nyKl(n); kl[n].medl.Message = { k: 'felt', n: 'Message', m: new Set(['public']), t: { n: 'string', a: [] } }; kl[n].medl.InnerException = { k: 'felt', n: 'InnerException', m: new Set(['public']), t: { n: 'Exception', nul: 1, a: [] } }; } for (const n in EXC) if (EXC[n]) kl[n].far = kl[EXC[n]]; kl.HttpRequestException.medl.StatusCode = { k: 'felt', n: 'StatusCode', m: new Set(['public']), t: { n: 'HttpStatusCode', nul: 1, a: [] } }; kl.DbContext = nyKl('DbContext'); const h = kl.HttpStatusCode = nyKl('HttpStatusCode', 'enum'); h.v = Object.entries(HTTPKODER).map(([v, n]) => new En(h, n, +v)); };
function erklaer(typer, glob) {
  const flad = []; const saml = d => { flad.push(d); d.med.forEach(x => x.k === 'type' && saml(x.d)); }; typer.forEach(saml);
  for (const d of flad) { if (kl[d.navn]) komp('CS0101', `The namespace '<global namespace>' already contains a definition for '${d.navn}'`, d.l); const c = kl[d.navn] = nyKl(d.navn, d.slags); c.d = d; c.m = d.m; c.tp = d.tp; c.glob = glob; }
  for (const d of flad) {
    const c = kl[d.navn];
    if (d.slags === 'enum') { let n = -1; c.v = d.vaerdier.map(x => new En(c, x.n, n = x.v ? tal(ev(x.v, glob)) : n + 1)); continue; }
    for (const b of d.base) { const bc = kl[b.n]; if (!bc) { if (/^I[A-Z]/.test(b.n)) { c.ifc.push(b.n); continue; } komp('CS0246', `The type or namespace name '${b.n}' could not be found (are you missing a using directive or an assembly reference?)`, d.l); } if (bc.slags === 'interface') { c.ifc.push(b.n, ...bc.ifc); (c.ifcK ??= []).push(bc); } else { if (bc.m.has('sealed')) komp('CS0509', `'${c.navn}': cannot derive from sealed type '${bc.navn}'`, d.l); c.far = bc; c.farArgs = b.args; } }
    if (d.prim) { c.prim = d.prim; if (d.slags === 'record') for (const p of d.prim) { const f = { k: 'prop', auto: 1, get: 1, set: 1, initO: 1, setM: new Set(), n: p.n, t: p.t, a: [], m: new Set(['public']), l: d.l }; c.medl[p.n] = f; c.felter.push(f); } }
    for (const x of d.med) {
      if (x.k === 'type') continue; if (x.k === 'ctor') { c.ctor.push(x); continue; }
      if (d.slags === 'interface') x.m.add('public');
      x.c = c;
      if (x.k === 'metode') { if (c.medl[x.n] && c.medl[x.n].k !== 'metoder') komp('CS0102', `The type '${c.navn}' already contains a definition for '${x.n}'`, x.l); (c.medl[x.n] ??= { k: 'metoder', a: [] }).a.push(x); }
      else { if (c.medl[x.n]) komp('CS0102', `The type '${c.navn}' already contains a definition for '${x.n}'`, x.l); if (x.n === c.navn) komp('CS0542', `'${c.navn}': member names cannot be the same as their enclosing type`, x.l); c.medl[x.n] = x; if (x.k === 'felt' || x.auto) c.felter.push(x); }
      tjekType(x.t, c, x.tp, x.l); x.p?.forEach(p => tjekType(p.t, c, x.tp, x.l));
    }
  }
  for (const d of flad) { // regler på tværs af klasser
    const c = kl[d.navn];
    for (const i of c.ifcK || []) for (const n in i.medl) { const m = findMedl(c, n); if (!m && !(i.medl[n].a?.[0].b)) komp('CS0535', `'${c.navn}' does not implement interface member '${i.navn}.${n}${i.medl[n].k === 'metoder' ? '(...)' : ''}'`, d.l); const x = m?.k === 'metoder' ? m.a[0] : m; if (m && !x.m.has('public')) komp('CS0737', `'${c.navn}' does not implement interface member '${i.navn}.${n}'. '${c.navn}.${n}' cannot implement an interface member because it is not public.`, d.l); }
    for (const x of d.med || []) if (x.m?.has('override') && x.n !== 'ToString' && x.n !== 'Equals' && x.n !== 'GetHashCode' && !(erA(c, 'DbContext') && /^On/.test(x.n))) { const f = c.far && findMedl(c.far, x.n), y = f?.a?.[0] || f; if (!y) komp('CS0115', `'${c.navn}.${x.n}': no suitable method found to override`, x.l); if (!['virtual', 'abstract', 'override'].some(q => y.m.has(q))) komp('CS0506', `'${c.navn}.${x.n}': cannot override inherited member '${c.far.navn}.${x.n}' because it is not marked virtual, abstract, or override`, x.l); }
    if (!c.m.has('abstract') && d.slags !== 'interface') for (let f = c.far; f; f = f.far) for (const n in f.medl) { const y = f.medl[n].a?.[0] || f.medl[n]; if (y.m.has('abstract') && f.medl[n] === findMedl(c, n)) komp('CS0534', `'${c.navn}' does not implement inherited abstract member '${f.navn}.${n}'`, d.l); }
    if (d.slags !== 'enum') for (const f of c.felter) if (f.m.has('static') || f.m.has('const')) c.stat[f.n] = f.init ? tving(ev(f.init, scope(glob, { c }), f.t), f.t, f.l) : standard(f.t);
  }
}
const KENDTE = new Set('var dynamic List Dictionary HashSet IEnumerable ICollection IList IReadOnlyList IReadOnlyCollection IQueryable Task ValueTask Func Action Predicate DbSet DbContextOptions DbContextOptionsBuilder ModelBuilder DateTime Guid array tuple IDisposable HttpClient HttpResponseMessage HttpContent Uri TimeSpan JsonSerializerOptions'.split(' '));
function tjekType(t, c, tp, l) { if (!t) return; if (!INDB[t.n] && !KENDTE.has(t.n) && !kl[t.n] && !c?.tp?.includes(t.n) && !tp?.includes(t.n)) komp('CS0246', `The type or namespace name '${t.n}' could not be found (are you missing a using directive or an assembly reference?)`, l); t.a?.forEach(x => tjekType(x, c, tp, l)); }
const findMedl = (c, n) => { for (; c; c = c.far) if (Object.hasOwn(c.medl, n)) return c.medl[n]; return null; };
const findM = (c, n, antal) => { let ifc = []; for (; c; c = c.far) { const m = Object.hasOwn(c.medl, n) && c.medl[n]; if (m && m.k === 'metoder') { const r = antal === undefined ? m.a[0] : m.a.find(x => x.b && antal <= x.p.length && antal >= x.p.filter(p => !p.std).length); if (r) return r; } ifc.push(...(c.ifcK || [])); } for (const i of ifc) { const r = findM(i, n, antal); if (r?.b) return r; } return null; };
const scope = (far, x) => ({ v: Object.create(null), far, c: far?.c, ths: far?.ths, ...x });
const erklaerVar = (s, n, v, t, l) => { if (Object.hasOwn(s.v, n) || (!s.v[n] && !s.top && findLokal(s, n))) komp('CS0128', `A local variable or function named '${n}' is already defined in this scope`, l); s.v[n] = { v, t }; };
const findLokal = (s, n) => { for (; s && !s.top; s = s.far) if (n in s.v) return s.v[n]; return null; };
const findVar = (s, n) => { for (; s; s = s.far) if (n in s.v) return s.v[n]; return null; };
const typeAf = v => typeof v === 'number' ? { n: 'int', a: [] } : typeof v === 'string' ? { n: 'string', a: [] } : typeof v === 'boolean' ? { n: 'bool', a: [] } : v instanceof D ? { n: v.k, a: [] } : v instanceof Ch ? { n: 'char', a: [] } : v instanceof L && v.slags === 'list' && v.t ? { n: 'List', a: [v.t] } : v instanceof Obj && !v.c.anon ? { n: v.c.navn, a: [] } : v instanceof Q ? { n: 'IQueryable', a: [] } : null;

const gener = (t, tp) => !!tp?.length && (tp.includes(t.n) || !!t.a?.some(a => a && gener(a, tp)));
function bind(m, args, s, navn) { // parametre -> scope
  const p = m.p, brugt = {}; let i = 0;
  for (const a of args) if (a && a.navngivet) { if (!p.some(x => x.n === a.navngivet)) komp('CS1739', `The best overload for '${navn}' does not have a parameter named '${a.navngivet}'`); brugt[a.navngivet] = a.v; } else { if (i >= p.length) komp('CS1501', `No overload for method '${navn}' takes ${args.length} arguments`); brugt[p[i++].n] = a; }
  for (const x of p) {
    let v; if (x.n in brugt) v = brugt[x.n]; else if (x.std) v = x.std.k === 'def' ? standard(x.t) : ev(x.std, s); else komp('CS7036', `There is no argument given that corresponds to the required parameter '${x.n}' of '${navn}'`);
    if (!gener(x.t, m.tp) && !gener(x.t, s.c?.tp) && typeof v !== 'function') try { v = tving(v, x.t); } catch (e) { if (!e.comp) throw e; komp('CS1503', `Argument ${p.indexOf(x) + 1}: cannot convert from '${tnavn(v)}' to '${tstr(x.t)}'`); }
    s.v[x.n] = { v, t: x.t };
  }
}
function koerKrop(m, s) {
  if (++kaldDybde > 1500) { kaldDybde = 0; const e = new Error('Stack overflow.'); e.stak = 1; throw e; }
  const l = nu; let r;
  try {
    const asyn = m.m.has('async'), t = m.t, tom = !t || t.n === 'void' || (asyn && t.n === 'Task' && !t.a.length), rt = asyn ? t.a?.[0] : t;
    if (asyn && t && !['Task', 'ValueTask', 'void'].includes(t.n)) komp('CS1983', 'The return type of an async method must be void, Task, Task<T>, a task-like type, IAsyncEnumerable<T>, or IAsyncEnumerator<T>', m.l);
    if (m.b.k === 'pil') { r = ev(m.b.v, s); if (tom) r = undefined; }
    else { const x = koer(m.b, s); if (x && x.ret) { if (tom && x.v !== undefined) komp('CS0127', `Since '${m.n}' returns void, a return keyword must not be followed by an object expression`, x.l); if (!tom && x.v === undefined) komp('CS0126', `An object of a type convertible to '${tstr(rt)}' is required`, x.l); r = x.v; } else if (!tom) komp('CS0161', `'${m.n}(${(m.p || []).map(p => tstr(p.t)).join(', ')})': not all code paths return a value`, m.l); }
    if (!tom && !gener(rt, m.tp) && !gener(rt, s.c?.tp)) r = tving(r, rt, m.b.k === 'pil' ? m.b.l : undefined);
    return asyn ? new Task(r) : r;
  } finally { kaldDybde = Math.max(0, kaldDybde - 1); nu = l; }
}
const kaldM = (o, m, args) => { const s = scope(m.c?.glob, { c: m.c, ths: m.m.has('static') ? null : o }); if (o instanceof Obj) primScope(o, m.c, s); bind(m, args, s, m.n); return koerKrop(m, scope(s)); };
const primScope = (o, c, s) => { const p = o.prim?.[c?.navn]; if (p) s.far = { v: p, far: s.far, c }; };
function nyt(t, args, init, s, l) {
  const n = t.n;
  if (n === 'List' || n === 'HashSet') { const r = new L([], n === 'List' ? 'list' : 'set', t.a[0]); if (args[0] !== undefined && typeof args[0] !== 'number') r.a = [...arr(args[0])]; for (const x of init || []) kald(r, 'Add', [tving(ev(x.v, s, t.a[0]), t.a[0], l)], s); return r; }
  if (n === 'Dictionary') { const r = new Dict(t.a[0], t.a[1]); for (const x of init || []) { if (!x.kn) komp('CS7036', "There is no argument given that corresponds to the required parameter 'value' of 'Dictionary.Add'", l); r.m.set(nogle(tving(ev(x.kn, s), t.a[0], l)), [ev(x.kn, s), tving(ev(x.v, s, t.a[1]), t.a[1], l)]); } return r; }
  if (n === 'DbContextOptionsBuilder') return new Bygger();
  if (HTTPTYPER[n]) { const o = HTTPTYPER[n](...args); for (const x of init || []) o.saet(x.n, ev(x.v, s, x.n === 'BaseAddress' ? { n: 'Uri', a: [] } : null)); return o; }
  const c = kl[n]; if (!c) komp('CS0246', `The type or namespace name '${n}' could not be found (are you missing a using directive or an assembly reference?)`, l);
  if (c.m.has('abstract') || c.slags === 'interface') komp('CS0144', `Cannot create an instance of the abstract type or interface '${n}'`, l);
  const o = new Obj(c); o.prim = {};
  konstruer(o, c, args, l);
  const sat = new Set();
  for (const x of init || []) { if (!x.n) komp('CS1922', `Cannot initialize type '${n}' with a collection initializer because it does not implement 'System.Collections.IEnumerable'`, l); const m = findMedl(c, x.n); if (!m) komp('CS0117', `'${n}' does not contain a definition for '${x.n}'`, x.v.l); if (x.v.k === 'liste' && x.v.e && o.f[x.n] instanceof L) { x.v.e.forEach(e => o.f[x.n].a.push(e.k === 'spred' ? null : ev(e, s, m.t.a[0]))); } else saet(o, x.n, ev(x.v, s, m.t), s, x.v.l, 1); sat.add(x.n); }
  for (let k = c; k; k = k.far) for (const f of k.felter) if (f.m.has('required') && !sat.has(f.n)) komp('CS9035', `Required member '${n}.${f.n}' must be set in the object initializer or attribute constructor.`, l);
  return o;
}
function konstruer(o, c, args, l) {
  if (c.navn in EXC) { o.f.Message = args[0] ?? `Exception of type '${exNavn(c)}' was thrown.`; o.f.InnerException = args[1] ?? null; if (c.navn === 'ArgumentNullException') { o.f.Message = `Value cannot be null. (Parameter '${args[0]}')`; } return; }
  if (c.navn === 'DbContext') { efStart(o, args[0]); return; }
  const g = scope(c.glob, { c, ths: null });
  if (c.prim) { bind({ p: c.prim, tp: c.tp }, args, g, c.navn); o.prim[c.navn] = g.v; }
  for (const f of c.felter) { if (f.m.has('static') || f.m.has('const')) continue; o.f[f.n] = c.prim && c.slags === 'record' && g.v[f.n] ? g.v[f.n].v : f.init ? tving(ev(f.init, g, f.t), f.t, f.l) : standard(f.t); }
  let k = null;
  if (!c.prim) { k = c.ctor.find(x => args.length <= x.p.length && args.length >= x.p.filter(p => !p.std).length); if (!k && (c.ctor.length || args.length)) komp('CS1729', `'${c.navn}' does not contain a constructor that takes ${args.length} arguments`, l); }
  let s = g; if (k) { s = scope(c.glob, { c, ths: o }); bind(k, args, s, c.navn); }
  if (k?.init?.hvad === 'this') { konstruer(o, c, argV(k.init.args, s), l); } else if (c.far) konstruer(o, c.far, k?.init ? argV(k.init.args, s) : c.farArgs ? argV(c.farArgs, g) : [], l);
  if (k) koerKrop({ m: new Set(), t: null, n: c.navn, p: k.p, b: k.b, l: k.l }, scope(s));
}

// ===== Sætninger =====
const BRK = { brk: 1 }, CNT = { cnt: 1 };
const sand = (v, l) => typeof v === 'boolean' ? v : komp('CS0029', `Cannot implicitly convert type '${tnavn(v)}' to 'bool'`, l);
function koerAlle(st, s) {
  for (const x of st) if (x.k === 'funk') { if (Object.hasOwn(s.v, x.f.n)) komp('CS0128', `A local variable or function named '${x.f.n}' is already defined in this scope`, x.l); s.v[x.f.n] = { m: x.f, s }; }
  const frig = [];
  try { for (const x of st) { const r = koer(x, s); if (x.using && !s.top) frig.push(...x.v.map(q => s.v[q.n].v)); if (r) return r; } } finally { frig.reverse().forEach(luk); }
}
const luk = o => { if (o?.dispose) o.dispose(); else if (o instanceof Obj) { if (o.ef) o.ef.lukket = 1; const m = findM(o.c, 'Dispose', 0); if (m) kaldM(o, m, []); } };
function koer(x, s) {
  nu = x.l || nu;
  switch (x.k) {
    case 'blok': return koerAlle(x.s, scope(s));
    case 'funk': case 'tom': return;
    case 'udt': ev(x.v, s); return;
    case 'dekl': tjekType(x.t, s.c, s.tp || alleTp(s), x.l); for (const d of x.v) { let v; if (d.init) { v = ev(d.init, s, x.t.n === 'var' ? null : x.t); if (x.t.n === 'var') { if (v === null && d.init.k === 'konst') komp('CS0815', 'Cannot assign <null> to an implicitly-typed variable', x.l); if (v === undefined) komp('CS0815', 'Cannot assign void to an implicitly-typed variable', x.l); if (v instanceof L && v.slags === 'coll') komp('CS9176', 'There is no target type for the collection expression.', x.l); } else if (typeof v !== 'function') v = tving(v, x.t, x.l); } else { if (x.t.n === 'var') komp('CS0818', 'Implicitly-typed variables must be initialized', x.l); v = USAT; } erklaerVar(s, d.n, v, x.t.n === 'var' ? typeAf(v) : x.t, x.l); } return;
    case 'if': if (sand(ev(x.c, s), x.l)) return koer(x.a, scope(s)); return x.b ? koer(x.b, scope(s)) : undefined;
    case 'while': while (sand(ev(x.c, s), x.l)) { const r = koer(x.b, scope(s)); if (r === BRK) break; if (r && r !== CNT) return r; } return;
    case 'do': do { const r = koer(x.b, scope(s)); if (r === BRK) break; if (r && r !== CNT) return r; } while (sand(ev(x.c, s), x.l)); return;
    case 'for': { const g = scope(s); if (x.a) koer(x.a, g); while (!x.c || sand(ev(x.c, g), x.l)) { const r = koer(x.b, scope(g)); if (r === BRK) break; if (r && r !== CNT) return r; x.s.forEach(q => ev(q, g)); } return; }
    case 'foreach': { const v = ev(x.v, s); if (v === null) kast('NullReferenceException', 'Object reference not set to an instance of an object.'); const a = arr(v, x.l), n0 = a.length; for (let i = 0; i < a.length; i++) { const g = scope(s); if (Array.isArray(x.n)) { const e = a[i] instanceof Tup ? a[i].e : a[i].kv ? [a[i].f.Key, a[i].f.Value] : komp('CS8129', 'No suitable Deconstruct', x.l); x.n.forEach((n, j) => erklaerVar(g, n, e[j], null, x.l)); } else erklaerVar(g, x.n, tving(a[i], x.t, x.l), x.t.n === 'var' ? typeAf(a[i]) : x.t, x.l); const r = koer(x.b, g); if (v instanceof L && v.a.length !== n0) kast('InvalidOperationException', 'Collection was modified; enumeration operation may not execute.'); if (r === BRK) break; if (r && r !== CNT) return r; } return; }
    case 'ret': return { ret: 1, v: x.v ? ev(x.v, s, retType(s)) : undefined, l: x.l };
    case 'break': return BRK; case 'continue': return CNT;
    case 'throw': { if (!x.v) throw findVar(s, '$ex').v; const v = ev(x.v, s); if (!(v instanceof Obj) || !erA(v.c, 'Exception')) komp('CS0155', 'The type caught or thrown must be derived from System.Exception', x.l); throw new Kast(v, x.l); }
    case 'try': {
      let r;
      try { r = koer(x.b, s); }
      catch (e) {
        if (e.comp || e.stak || e instanceof RangeError || !(e instanceof Kast)) throw e;
        let ok = false; for (const c of x.c) { if (c.t && !kl[c.t.n]) komp('CS0246', `The type or namespace name '${c.t.n}' could not be found (are you missing a using directive or an assembly reference?)`, x.l); if (c.t && !erA(e.o.c, c.t.n)) continue; const g = scope(s); g.v.$ex = { v: e }; if (c.n) g.v[c.n] = { v: e.o, t: c.t }; if (c.naar && !sand(ev(c.naar, g))) continue; r = koer(c.b, g); ok = true; break; }
        if (!ok) throw e;
      } finally { if (x.f) { const q = koer(x.f, s); if (q) r = q; } }
      return r;
    }
    case 'using': { const g = scope(s); koer(x.d, g); try { return koer(x.b, g); } finally { if (x.d.k === 'dekl') x.d.v.forEach(q => luk(g.v[q.n].v)); } }
    case 'switch': { const v = ev(x.v, s); for (const c of x.c) { const g = scope(s); if (c.p.some(p => p && passer(p.p, v, g) && (!p.naar || sand(ev(p.naar, g))))) return kaldCase(c, g, x); } const d = x.c.find(c => c.p.includes(null)); return d ? kaldCase(d, scope(s), x) : undefined; }
  }
  throw new Error('Simulatoren mangler: ' + x.k);
}
const alleTp = s => { const r = []; for (; s; s = s.far) if (s.tp) r.push(...s.tp); return r; };
const retType = () => null;
const kaldCase = (c, g, x) => { const r = koerAlle(c.s, g); if (r === BRK) return; if (!r) komp('CS0163', 'Control cannot fall through from one case label to another', x.l); return r; };
const USAT = { usat: 1 };
function passer(p, v, s) {
  switch (p.k) {
    case 'alt': return true; case 'not': return !passer(p.a, v, s); case 'and': return passer(p.a, v, s) && passer(p.b, v, s); case 'or': return passer(p.a, v, s) || passer(p.b, v, s);
    case 'rel': return v !== null && bin(p.o, v, ev(p.v, s), p.v.l); case 'v': return lig(v, ev(p.v, s));
    case 'type': { if (p.t.n === 'var') { s.v[p.n] = { v, t: null }; return true; } if (v === null) return false; if (!p.n && !INDB[p.t.n] && !kl[p.t.n]) return lig(v, ev({ k: 'id', n: p.t.n, l: nu }, s)); const ok = v instanceof Obj ? erA(v.c, p.t.n) : p.t.n === 'object' || tnavn(v) === tstr(p.t); if (ok && p.n) s.v[p.n] = { v, t: p.t }; return ok; }
    case 'prop': { if (v === null || (p.t && !(v instanceof Obj && erA(v.c, p.t.n)))) return false; const ok = p.f.every(f => passer(f.p, hentM(v, f.n, s), s)); if (ok && p.n) s.v[p.n] = { v, t: null }; return ok; }
  }
}

// ===== Udtryk =====
const argV = (a, s) => a.map(x => x.k === 'out' ? x : x.k === 'navngivet' ? { navngivet: x.n, v: ev(x.v, s) } : ev(x, s));
function bin(o, a, b, l) {
  if (o === '==' || o === '!=') { if (a !== null && b !== null && !(a instanceof Obj) && !(b instanceof Obj)) { const n = tal(a) !== null && tal(b) !== null && !(a instanceof En) && !(b instanceof En); if (!n && tnavn(a) !== tnavn(b)) komp('CS0019', `Operator '${o}' cannot be applied to operands of type '${tnavn(a)}' and '${tnavn(b)}'`, l); if (n) return (tal(a) === tal(b)) === (o === '=='); } return lig(a, b) === (o === '=='); }
  if (o === '+' && (typeof a === 'string' || typeof b === 'string')) { if (a === undefined || b === undefined || typeof a === 'function' || typeof b === 'function') komp('CS0019', `Operator '+' cannot be applied to operands of type '${tnavn(a)}' and '${tnavn(b)}'`, l); return fmt(a) + fmt(b); }
  const talA = typeof a === 'number' || a instanceof D || a instanceof Ch, talB = typeof b === 'number' || b instanceof D || b instanceof Ch;
  if ((a === null || talA) && (b === null || talB) && (a === null || b === null)) return '<>'.includes(o[0]) ? false : null;
  if ((o === '&' || o === '|') && typeof a === 'boolean' && typeof b === 'boolean') return o === '&' ? a && b : a || b;
  if ('<>'.includes(o[0]) && a instanceof En && b instanceof En) return bin(o, a.v, b.v);
  if (!talA || !talB || (a instanceof D && b instanceof D && a.k !== b.k)) komp('CS0019', `Operator '${o}' cannot be applied to operands of type '${tnavn(a)}' and '${tnavn(b)}'`, l);
  const x = tal(a), y = tal(b);
  switch (o) { case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; }
  const k = a instanceof D ? a.k : b instanceof D ? b.k : null;
  if (y === 0 && (o === '/' || o === '%') && k !== 'double') kast('DivideByZeroException', 'Attempted to divide by zero.');
  const r = o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : o === '/' ? x / y : o === '%' ? x % y : komp('CS0019', `Operator '${o}' findes ikke i simulatoren`, l);
  if (!k) return Math.trunc(r);
  if (k === 'double') return new D(r, 'double');
  const sa = a.s || 0, sb = b.s || 0;
  if (o === '/') { const v = +r.toPrecision(15); return new D(v, 'decimal'); }
  return new D(r, 'decimal', o === '*' ? sa + sb : Math.max(sa, sb));
}
function ev(x, s, maal) {
  switch (x.k) {
    case 'konst': return x.v;
    case 'par': return ev(x.v, s, maal);
    case 'inter': return x.d.map(d => { if (typeof d === 'string') return d; const t = fmt(ev(d.v, s), d.fmt), b = d.bredde; return b > 0 ? t.padStart(b) : b ? t.padEnd(-b) : t; }).join('');
    case 'id': {
      const v = findVar(s, x.n);
      if (v) { if (v.m) return lavFunk(v, x.n, x.ta); if (v.v === USAT) komp('CS0165', `Use of unassigned local variable '${x.n}'`, x.l); return v.v; }
      if (s.c) { const m = findMedl(s.c, x.n); if (m) { const st = m.k === 'metoder' ? m.a[0].m.has('static') : m.m.has('static') || m.m.has('const'); if (st) return hentS(s.c, x.n, s, x.l); if (!s.ths) komp('CS0120', `An object reference is required for the non-static field, method, or property '${s.c.navn}.${x.n}'`, x.l); return hentM(s.ths, x.n, s, x.l); } if (s.ths?.ef && x.n in EFM) return hentM(s.ths, x.n, s, x.l); }
      if (kl[x.n]) return new KlasseRef(kl[x.n]); if (STAT[x.n]) return STAT[x.n];
      if (s.ths && x.n === 'Set') return hentM(s.ths, x.n, s, x.l);
      komp('CS0103', `The name '${x.n}' does not exist in the current context`, x.l);
    }
    case 'this': return s.ths || komp('CS0026', "Keyword 'this' is not valid in a static property, static method, or static field initializer", x.l);
    case 'def': return standard(x.t || maal);
    case 'med': { if (x.a.k === 'base') return hentBase(s, x.n); const o = typeNavn(x.a, x.n, s) || ev(x.a, s); nu = x.l; return o instanceof KlasseRef ? hentS(o.c, x.n, s, x.l) : hentM(o, x.n, s, x.l); }
    case 'maaske': { const o = ev(x.a, s); if (o === null) return null; x.p.v = o; return ev(x.i, scope(s, { ph: o })); }
    case 'pladsholder': for (let q = s; q; q = q.far) if ('ph' in q) return q.ph; return x.v;
    case 'idx': { const o = ev(x.a, s); nu = x.l; if (o === null) kast('NullReferenceException', 'Object reference not set to an instance of an object.'); return idx(o, x.i.k === 'fra' ? (o.a || o).length - ev(x.i.v, s) : ev(x.i, s), undefined, x.l); }
    case 'kald': return kaldNode(x, s);
    case 'lam': {
      const f = (...a) => { const g = scope(s); x.p.forEach((p, i) => { g.v[p.n] = { v: a[i], t: p.t }; }); const l = nu; let r; if (x.b) { const q = koer(x.b, g); r = q && q.ret ? q.v : undefined; } else r = ev(x.v, g); nu = l; return x.asyn ? new Task(r) : r; };
      f.ast = x; f.s = s; f.antal = x.p.length; return f;
    }
    case 'new': { const t = x.t || maal; if (!t || t.n === 'var') komp('CS8754', "There is no target type for 'new()'", x.l); nu = x.l; const a = argV(x.args, s); nu = x.l; return nyt(t, a, x.init, s, x.l); }
    case 'nyarr': { if (x.n) return new L(Array.from({ length: ev(x.n, s) }, () => standard(x.t)), 'array', x.t); const a = x.e.map(e => ev(e, s, x.t)), t = x.t || (a.length ? typeAf(a.find(q => q instanceof D) ?? a[0]) : null); return new L(t ? a.map(v => tving(v, t, x.l)) : a, 'array', t); }
    case 'liste': return new L(x.e.flatMap(e => e.k === 'spred' ? arr(ev(e.v, s)) : [ev(e, s, maal?.a?.[0])]), 'coll');
    case 'anon': { const c = nyKl('', 'record'); c.anon = 1; const o = new Obj(c); for (const f of x.f) o.f[f.n] = ev(f.v, s); return o; }
    case 'tuple': return new Tup(x.e.map(e => ev(e, s)));
    case 'with': { const a = ev(x.a, s), o = new Obj(a.c); o.prim = a.prim; o.f = { ...a.f }; for (const i of x.init) { if (!findMedl(a.c, i.n)) komp('CS0117', `'${a.c.navn}' does not contain a definition for '${i.n}'`, x.l); saet(o, i.n, ev(i.v, s), s, x.l, 1); } return o; }
    case 'sw': { const v = ev(x.a, s); for (const c of x.c) { const g = scope(s); if (passer(c.p, v, g) && (!c.naar || sand(ev(c.naar, g)))) return ev(c.v, g, maal); } return kast('InvalidOperationException', 'Non-exhaustive switch expression failed to match its input.'); }
    case 'tern': return sand(ev(x.c, s), x.l) ? ev(x.a, s, maal) : ev(x.b, s, maal);
    case 'coal': { const a = ev(x.a, s); return a === null || a === undefined ? ev(x.b, s, maal) : a; }
    case 'kast': { const v = ev(x.v, s); throw new Kast(v, x.l); }
    case 'ikke': { const v = ev(x.a, s); return typeof v === 'boolean' ? !v : komp('CS0023', `Operator '!' cannot be applied to operand of type '${tnavn(v)}'`, x.l); }
    case 'neg': { const v = ev(x.a, s); return typeof v === 'number' ? -v : v instanceof D ? new D(-v.v, v.k, v.s) : komp('CS0023', `Operator '-' cannot be applied to operand of type '${tnavn(v)}'`, x.l); }
    case 'await': { const v = ev(x.a, s); return v instanceof Task ? v.v : komp('CS1061', `'${tnavn(v)}' does not contain a definition for 'GetAwaiter' and no accessible extension method 'GetAwaiter' could be found`, x.l); }
    case 'bin': { if (x.o === '&&' || x.o === '||') { const a = ev(x.a, s); if (typeof a !== 'boolean') komp('CS0019', `Operator '${x.o}' cannot be applied to operands of type '${tnavn(a)}' and 'bool'`, x.l); if (a === (x.o === '||')) return a; const b = ev(x.b, s); return typeof b === 'boolean' ? b : komp('CS0019', `Operator '${x.o}' cannot be applied to operands of type 'bool' and '${tnavn(b)}'`, x.l); } const a = ev(x.a, s), b = ev(x.b, s); nu = x.l; return bin(x.o, a, b, x.l); }
    case 'is': return passer(x.p, ev(x.a, s), s);
    case 'as': { const v = ev(x.a, s); return v instanceof Obj && erA(v.c, x.t.n) ? v : null; }
    case 'cast': { const v = ev(x.a, s), n = tal(v); if (HELTAL[x.t.n]) return n === null ? komp('CS0030', `Cannot convert type '${tnavn(v)}' to '${x.t.n}'`, x.l) : Math.trunc(n); if (x.t.n === 'double' || x.t.n === 'float') return new D(n ?? komp('CS0030', `Cannot convert type '${tnavn(v)}' to '${x.t.n}'`, x.l), 'double'); if (x.t.n === 'decimal') return v instanceof D && v.k === 'decimal' ? v : new D(n ?? komp('CS0030', `Cannot convert type '${tnavn(v)}' to 'decimal'`, x.l), 'decimal'); const c = kl[x.t.n]; if (c?.slags === 'enum') return c.v.find(e => e.v === n) ?? n; if (c && v instanceof Obj && !erA(v.c, c.navn)) kast('InvalidCastException', `Unable to cast object of type '${v.c.navn}' to type '${c.navn}'.`); return x.t.nul ? v : tving(v, x.t, x.l); }
    case 'inc': { const v = ev(x.a, s), n = bin(x.o[0], v, 1, x.l); tildel(x.a, n, s, x.l); return x.foer ? n : v; }
    case 'tildel': {
      if (x.o === '=') { const v = ev(x.b, s, maalType(x.a, s)); return tildel(x.a, v, s, x.l); }
      const a = ev(x.a, s); if (x.o === '??=') return a === null ? tildel(x.a, ev(x.b, s), s, x.l) : a;
      nu = x.l; return tildel(x.a, bin(x.o[0], a, ev(x.b, s), x.l), s, x.l);
    }
  }
  if (x.k === 'base') komp('CS0175', "Use of keyword 'base' is not valid in this context", x.l);
  throw new Error('Simulatoren kender ikke udtrykket: ' + x.k);
}
// Hedder en egenskab det samme som sin type (public Tilstand Tilstand), betyder Tilstand.Landet stadig typen.
const typeNavn = (a, n, s) => { const c = a.k === 'id' && s.c && kl[a.n]; return c?.slags === 'enum' && findMedl(s.c, a.n)?.t?.n === a.n && !findLokal(s, a.n) && c.v.some(e => e.n === n) ? new KlasseRef(c) : null; };
const maalType = (a, s) => { if (a.k === 'id') { const v = findVar(s, a.n); if (v) return v.t; return s.c && findMedl(s.c, a.n)?.t; } if (a.k === 'med' && a.a.k !== 'base') { const o = ev(a.a, s); return o instanceof Obj ? findMedl(o.c, a.n)?.t : null; } return null; };
function tildel(a, v, s, l) {
  if (a.k === 'id') { const w = findVar(s, a.n); if (w) { if (w.m) komp('CS1656', `Cannot assign to '${a.n}' because it is a 'method group'`, l); return w.v = typeof v === 'function' ? v : tving(v, w.t, l); } if (s.c) { const m = findMedl(s.c, a.n); if (m) { if (m.m?.has('static')) { let c = s.c; while (!Object.hasOwn(c.medl, a.n)) c = c.far; return c.stat[a.n] = tving(v, m.t, l); } if (!s.ths) komp('CS0120', `An object reference is required for the non-static field, method, or property '${s.c.navn}.${a.n}'`, l); return saet(s.ths, a.n, v, s, l); } } komp('CS0103', `The name '${a.n}' does not exist in the current context`, l); }
  if (a.k === 'med') { const o = ev(a.a, s); nu = l; if (o === null) kast('NullReferenceException', 'Object reference not set to an instance of an object.'); if (o instanceof KlasseRef) { const m = findMedl(o.c, a.n) || komp('CS0117', `'${o.c.navn}' does not contain a definition for '${a.n}'`, l); return o.c.stat[a.n] = tving(v, m.t, l); } return saet(o, a.n, v, s, l); }
  return idx(ev(a.a, s), ev(a.i, s), v, l);
}
function idx(o, i, v, l) {
  if (o instanceof Dict) { const k = nogle(tving(i, o.kt, l)); if (v !== undefined) { o.m.set(k, [i, tving(v, o.vt, l)]); return v; } return o.m.has(k) ? o.m.get(k)[1] : kast('KeyNotFoundException', `The given key '${fmt(i)}' was not present in the dictionary.`); }
  if (typeof o === 'string') return i >= 0 && i < o.length ? new Ch(o[i]) : kast('IndexOutOfRangeException', 'Index was outside the bounds of the array.');
  if (!(o instanceof L) || o.slags === 'seq' || o.slags === 'set') komp('CS0021', `Cannot apply indexing with [] to an expression of type '${tnavn(o)}'`, l);
  if (typeof i !== 'number') komp('CS1503', `Argument 1: cannot convert from '${tnavn(i)}' to 'int'`, l);
  if (i < 0 || i >= o.a.length) o.slags === 'array' ? kast('IndexOutOfRangeException', 'Index was outside the bounds of the array.') : kast('ArgumentOutOfRangeException', "Index was out of range. Must be non-negative and less than the size of the collection. (Parameter 'index')");
  if (v !== undefined) o.a[i] = tving(v, o.t, l); return o.a[i];
}
const lavFunk = (v, n) => { const f = (...a) => { const s = scope(v.s, { tp: v.m.tp }); bind(v.m, a, s, n); return koerKrop(v.m, scope(s)); }; f.antal = v.m.p.length; f.lokal = 1; return f; };
const adgang = (m, s, c, n, l) => { if (m.m.has('public') || m.m.has('internal') || !c.d) return; const ejer = m.c || c; let q = s; while (q && !q.c) q = q.far; if (q?.c && (q.c === ejer || (m.m.has('protected') && erA(q.c, ejer.navn)))) return; komp('CS0122', `'${ejer.navn}.${n}' is inaccessible due to its protection level`, l); };
function hentBase(s, n) { const m = findM(s.c.far, n); if (m) return (...a) => kaldM(s.ths, findM(s.c.far, n, a.length) || m, a); if (n === 'ToString') return () => s.c.navn; if (/^On/.test(n)) return () => undefined; return hentM(s.ths, n, s); }
function hentS(c, n, s, l) {
  if (c.slags === 'enum') return c.v.find(e => e.n === n) || komp('CS0117', `'${c.navn}' does not contain a definition for '${n}'`, l);
  const m = findMedl(c, n); if (!m) komp('CS0117', `'${c.navn}' does not contain a definition for '${n}'`, l);
  const x = m.k === 'metoder' ? m.a[0] : m; adgang(x, s, c, n, l);
  if (!x.m.has('static') && !x.m.has('const')) komp('CS0120', `An object reference is required for the non-static field, method, or property '${c.navn}.${n}'`, l);
  if (m.k === 'metoder') { const f = (...a) => { const y = findM(c, n, a.length) || x; return kaldM(null, y, a); }; f.antal = x.p.length; return f; }
  if (m.k === 'prop' && !m.auto) return koerGet(null, m); while (!Object.hasOwn(c.stat, n)) c = c.far; return c.stat[n];
}
const koerGet = (o, m) => { const s = scope(m.c.glob, { c: m.c, ths: o }); if (o) primScope(o, m.c, s); return m.get.k === 'ret' ? tving(ev(m.get.v, s), m.t, m.l) : koerKrop({ m: new Set(), t: m.t, n: m.n, b: m.get, l: m.l }, s); };
function hentM(o, n, s, l) {
  if (o === null || o === undefined) { if (o === undefined) komp('CS0023', "Operator '.' cannot be applied to operand of type 'void'", l); kast('NullReferenceException', 'Object reference not set to an instance of an object.'); }
  if (o instanceof Obj) {
    if (o.c.anon || o.kv) { if (n in o.f) return o.f[n]; if (n === 'ToString') return () => fmt(o); return ukendt(o, n, l); }
    let m = findMedl(o.c, n);
    if (m) {
      if (m.k === 'metoder') { const f = (...a) => { const y = findM(o.c, n, a.length) || m.a[0]; adgang(y, s, o.c, n, l); if (y.m.has('static')) komp('CS0176', `Member '${o.c.navn}.${n}' cannot be accessed with an instance reference; qualify it with a type name instead`, l); return kaldM(o, y, a); }; f.antal = m.a[0].p.length; adgang(m.a[0], s, o.c, n, l); return f; }
      adgang(m, s, o.c, n, l); if (o.ef && m.auto && m.t.n === 'DbSet') return new DbSet(o, m.t.a[0].n); if (m.k === 'prop' && !m.auto) return koerGet(o, m); return o.f[n] ?? null;
    }
    if (o.ef && EFM[n]) return EFM[n](o, s);
    if (n === 'ToString') return () => fmt(o); if (n === 'Equals') return b => lig(o, b); if (n === 'GetType') return () => { const r = new Obj(nyKl('Type')); r.f.Name = o.c.navn; r.c.anon = 1; return r; };
    const d = findM(o.c, n); if (d) return (...a) => kaldM(o, d, a);
    return udvid(o, n) || ukendt(o, n, l);
  }
  const f = indb(o, n, s, l); if (f !== undefined) return f; return udvid(o, n) || ukendt(o, n, l);
}
const udvid = (o, n) => { for (const c of Object.values(kl)) if (c.d?.m.has('static')) { const m = c.medl[n]; if (m?.k === 'metoder' && m.a[0].p[0]?.ext) return (...a) => kaldM(null, m.a[0], [o, ...a]); } return null; };
const ukendt = (o, n, l) => komp('CS1061', `'${tnavn(o)}' does not contain a definition for '${n}' and no accessible extension method '${n}' accepting a first argument of type '${tnavn(o)}' could be found`, l);
function saet(o, n, v, s, l, init) {
  if (!(o instanceof Obj)) { if (o?.saet) return o.saet(n, v); return ukendt(o, n, l); }
  if (o.c.anon) komp('CS0200', `Property or indexer '<anonymous type>.${n}' cannot be assigned to -- it is read only`, l);
  const m = findMedl(o.c, n) || ukendt(o, n, l); if (m.k === 'metoder') komp('CS1656', `Cannot assign to '${n}' because it is a 'method group'`, l);
  adgang(m, s, o.c, n, l); v = tving(v, m.t, l);
  let q = s; while (q && !q.c) q = q.far; const inde = q?.c === (m.c || o.c), iCtor = inde && q?.ths === o;
  if (m.k === 'felt') { if (m.m.has('readonly') && !iCtor) komp('CS0191', 'A readonly field cannot be assigned to (except in a constructor or init-only setter of the type in which the field is defined or a variable initializer)', l); return o.f[n] = v; }
  if (!m.set) { if (!iCtor || !m.auto) komp('CS0200', `Property or indexer '${o.c.navn}.${n}' cannot be assigned to -- it is read only`, l); return o.f[n] = v; }
  if (m.setM?.has('private') && !inde) komp('CS0272', `The property or indexer '${o.c.navn}.${n}' cannot be used in this context because the set accessor is inaccessible`, l);
  if (m.initO && !init && !iCtor) komp('CS8852', `Init-only property or indexer '${o.c.navn}.${n}' can only be assigned in an object initializer, or on 'this' or 'base' in an instance constructor or an 'init' accessor.`, l);
  if (m.auto || m.set === 1) return o.f[n] = v;
  const g = scope(m.c.glob, { c: m.c, ths: o }); g.v.value = { v, t: m.t }; if (m.set.k === 'pil') ev(m.set.v, g); else koer(m.set, g); return v;
}
function kaldNode(x, s) {
  const f0 = x.a, l = x.l; let f, ta = f0.ta;
  if (f0.k === 'med' && f0.a.k !== 'base') { const o = ev(f0.a, s); nu = l; f = o instanceof KlasseRef ? hentS(o.c, f0.n, s, l) : hentM(o, f0.n, s, l); }
  else f = ev(f0, s);
  if (typeof f !== 'function') komp(f0.k === 'med' || f0.k === 'id' ? 'CS1955' : 'CS0149', `Non-invocable member '${f0.n || ''}' cannot be used like a method.`, l);
  const a = argV(x.args, s); nu = l;
  if (f.gen) return f.gen(ta, a, s);
  const r = f(...a.map(v => v && v.k === 'out' ? { saet: w => { if (!v.n) return; if (v.ny) s.v[v.n] = { v: w, t: null }; else findVar(s, v.n).v = w; } } : f.bygget ? v?.navngivet ? v.v : v : v)); nu = l; return r;
}
const kald = (o, n, a, s) => hentM(o, n, s)(...a);

// ===== Indbyggede typer =====
const B = f => { f.bygget = 1; return f; };
const arr = (v, l) => v instanceof L ? v.a : v instanceof Dict ? [...v.m.values()].map(([k, w]) => kv(k, w)) : v instanceof Q ? v.hent() : typeof v === 'string' ? [...v].map(c => new Ch(c)) : v === null ? kast('ArgumentNullException', 'source') : komp('CS1579', `foreach statement cannot operate on variables of type '${tnavn(v)}' because '${tnavn(v)}' does not contain a public instance or extension definition for 'GetEnumerator'`, l);
const kv = (k, w) => { const c = nyKl('KeyValuePair'); c.anon = 1; const o = new Obj(c); o.kv = 1; o.f = { Key: k, Value: w }; return o; };
const cmp = (a, b) => a === b ? 0 : a === null ? -1 : b === null ? 1 : typeof a === 'string' ? a.localeCompare(b, 'en') : typeof a === 'boolean' ? a - b : tal(a) - tal(b);
const naer = (x, d) => { const f = 10 ** d, y = x * f, g = Math.floor(y), r = +(y - g).toPrecision(12); return (r === .5 ? (g % 2 ? g + 1 : g) : Math.round(y)) / f; };
const samT = (v, r) => v instanceof D ? new D(r, v.k, v.s) : r;
let STAT; const lavStat = () => {
  const m1 = f => B(v => v instanceof D ? new D(f(v.v), v.k, v.k === 'decimal' ? 0 : 0) : f(v)), S = (ty, o) => { o.ty = ty; return o; };
  const parse = (n, f) => S(n, { Parse: B(t => { const v = f(t); return v === null ? kast('FormatException', `The input string '${fmt(t)}' was not in a correct format.`) : v; }), TryParse: B((t, o) => { const v = t === null ? null : f(t); o.saet(v ?? standard({ n })); return v !== null; }), MaxValue: 2147483647, MinValue: -2147483648 });
  const kom = (k) => t => /^\s*-?\d+(\.\d+)?\s*$/.test(t) ? new D(+t, k) : null;
  return {
    Console: S('Console', { WriteLine: B((v = '', ...a) => { if (v instanceof L && v.slags === 'coll') v = null; ud.skriv((a.length && typeof v === 'string' ? v.replace(/\{(\d+)(?::([^}]*))?\}/g, (_, i, f) => fmt(a[i], f)) : fmt(v)) + '\n'); }), Write: B(v => { ud.skriv(fmt(v)); }), ReadLine: B(() => komp('CS8000', 'Console.ReadLine findes ikke her. Giv værdien direkte i koden')) }),
    Math: S('Math', { Max: B((a, b) => cmp(tal(a), tal(b)) >= 0 ? a : b), Min: B((a, b) => cmp(tal(a), tal(b)) <= 0 ? a : b), Abs: B(v => samT(v, Math.abs(tal(v)))), Sqrt: B(v => new D(Math.sqrt(tal(v)), 'double')), Pow: B((a, b) => new D(Math.pow(tal(a), tal(b)), 'double')), Floor: m1(Math.floor), Ceiling: m1(Math.ceil), Round: B((v, d = 0) => v instanceof D ? new D(naer(v.v, d), v.k, v.k === 'decimal' ? Math.min(d, v.s) : 0) : v), PI: new D(Math.PI, 'double') }),
    int: parse('int', t => /^\s*-?\d+\s*$/.test(t) && Math.abs(+t) < 2147483648 ? +t : null), double: parse('double', kom('double')), decimal: parse('decimal', kom('decimal')), bool: parse('bool', t => /^true$/i.test(t) ? true : /^false$/i.test(t) ? false : null),
    string: S('string', { Join: B((sep, ...v) => (v.length === 1 && typeof v[0] !== 'string' ? arr(v[0]) : v).map(x => fmt(x)).join(fmt(sep))), IsNullOrEmpty: B(t => t === null || t === ''), IsNullOrWhiteSpace: B(t => t === null || !t.trim()), Empty: '', Concat: B((...v) => v.map(x => fmt(x)).join('')) }),
    char: S('char', { IsDigit: B(c => /\d/.test(c.v)), IsLetter: B(c => /\p{L}/u.test(c.v)), IsUpper: B(c => c.v !== c.v.toLowerCase()), ToUpper: B(c => new Ch(c.v.toUpperCase())), ToLower: B(c => new Ch(c.v.toLowerCase())) }),
    Task: S('Task', { Delay: B(() => new Task()), CompletedTask: new Task(), FromResult: B(v => new Task(v)), WhenAll: B((...t) => new Task(new L((t.length === 1 && t[0] instanceof L ? t[0].a : t).map(x => x.v), 'array'))), Run: B(f => { const r = f(); return r instanceof Task ? r : new Task(r); }) }),
    Enumerable: S('Enumerable', { Range: B((a, n) => new L(Array.from({ length: n }, (_, i) => a + i), 'seq', { n: 'int', a: [] })), Repeat: B((v, n) => new L(Array(n).fill(v))), Empty: B(() => new L([])) }),
    ArgumentNullException: null,
    DeleteBehavior: S('DeleteBehavior', { Cascade: 'Cascade', Restrict: 'Restrict', SetNull: 'SetNull', NoAction: 'NoAction' }),
    EntityState: S('EntityState', { Added: 'Added', Modified: 'Modified', Deleted: 'Deleted', Unchanged: 'Unchanged', Detached: 'Detached' }),
    JsonSerializer: S('JsonSerializer', { Serialize: B((v, o) => tilJson(v, regler(o))), Deserialize: medType('JsonSerializer.Deserialize<T>(string)', (t, s, o) => jsonTekst(s, t, regler(o))) }),
    JsonSerializerOptions: S('JsonSerializerOptions', { Web: { tn: 'JsonSerializerOptions', regler: WEB, api: {} } }), JsonNamingPolicy: S('JsonNamingPolicy', { CamelCase: 'CamelCase' }),
    TimeSpan: S('TimeSpan', { FromSeconds: B(n => ({ tn: 'TimeSpan', sek: tal(n), api: {} })), FromMilliseconds: B(n => ({ tn: 'TimeSpan', sek: tal(n) / 1000, api: {} })) }), Uri: S('Uri', { EscapeDataString: B(t => encodeURIComponent(t)) }),
    Api: S('Api', { get Antal() { return api.log.length; }, Nulstil: B(() => { api.nulstil(); }) }),
    Sql: S('Sql', { get Antal() { return sqlLog.length; }, Nulstil: B(() => { sqlLog.nul = sqlLog.length; }), get Siden() { return sqlLog.length - (sqlLog.nul || 0); }, get Seneste() { return sqlLog[sqlLog.length - 1] || ''; }, get Tekst() { return sqlLog.slice(sqlLog.nul || 0).join('\n'); } }),
  };
};
const tekstM = (t) => ({
  Length: t.length, ToUpper: () => t.toUpperCase(), ToLower: () => t.toLowerCase(), Trim: () => t.trim(), TrimEnd: () => t.trimEnd(), TrimStart: () => t.trimStart(), ToString: () => t,
  Contains: x => t.includes(fmt(x)), StartsWith: x => t.startsWith(fmt(x)), EndsWith: x => t.endsWith(fmt(x)), IndexOf: x => t.indexOf(fmt(x)), Replace: (a, b) => t.split(fmt(a)).join(fmt(b)), Equals: x => t === x, CompareTo: x => cmp(t, x),
  Split: (x = ' ') => new L(t.split(fmt(x)), 'array', { n: 'string', a: [] }), PadLeft: (n, c) => t.padStart(n, c?.v), PadRight: (n, c) => t.padEnd(n, c?.v),
  Substring: (a, n = t.length - a) => a < 0 || a + n > t.length ? kast('ArgumentOutOfRangeException', 'Index and length must refer to a location within the string.') : t.substr(a, n),
});
const sum = (a, l) => { if (!a.length) return 0; return a.reduce((x, y) => y === null ? x : bin('+', x, y, l), a.find(x => x instanceof D) instanceof D ? samT(a.find(x => x instanceof D), 0) : 0); };
const TOM = () => kast('InvalidOperationException', 'Sequence contains no elements');
const LINQ = {
  Where: (o, f) => new L(o.a.filter((x, i) => sand(f(x, i))), 'seq', o.t),
  Select: (o, f) => { const r = o.a.map((x, i) => f(x, i)); if (r.some(x => x === undefined)) komp('CS0411', "The type arguments for method 'Enumerable.Select' cannot be inferred from the usage. Try specifying the type arguments explicitly."); return new L(r, 'seq', r.length && !(r[0] === null) ? typeAf(r[0]) : null); },
  SelectMany: (o, f) => new L(o.a.flatMap(x => arr(f(x)))),
  OrderBy: (o, f) => sorteret(o.a, [[f, 1]], o.t), OrderByDescending: (o, f) => sorteret(o.a, [[f, -1]], o.t), Order: o => sorteret(o.a, [[x => x, 1]], o.t), OrderDescending: o => sorteret(o.a, [[x => x, -1]], o.t),
  ThenBy: (o, f) => o.kr ? sorteret(o.raa, [...o.kr, [f, 1]], o.t) : ukendt(o, 'ThenBy'), ThenByDescending: (o, f) => o.kr ? sorteret(o.raa, [...o.kr, [f, -1]], o.t) : ukendt(o, 'ThenByDescending'),
  First: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length ? a[0] : f ? kast('InvalidOperationException', 'Sequence contains no matching element') : TOM(); },
  FirstOrDefault: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length ? a[0] : standard(o.t); },
  Last: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length ? a[a.length - 1] : TOM(); }, LastOrDefault: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length ? a[a.length - 1] : standard(o.t); },
  Single: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length === 1 ? a[0] : a.length ? kast('InvalidOperationException', 'Sequence contains more than one element') : TOM(); },
  SingleOrDefault: (o, f) => { const a = f ? o.a.filter(x => f(x)) : o.a; return a.length > 1 ? kast('InvalidOperationException', 'Sequence contains more than one element') : a.length ? a[0] : standard(o.t); },
  Any: (o, f) => f ? o.a.some(x => sand(f(x))) : o.a.length > 0, All: (o, f) => o.a.every(x => sand(f(x))), Count: (o, f) => f ? o.a.filter(x => sand(f(x))).length : o.a.length,
  Sum: (o, f) => sum(f ? o.a.map(x => f(x)) : o.a), Average: (o, f) => { const a = f ? o.a.map(x => f(x)) : o.a; if (!a.length) TOM(); const s = sum(a); return bin('/', s instanceof D ? s : new D(s, 'double'), a.length); },
  Min: (o, f) => { const a = f ? o.a.map(x => f(x)) : o.a; return a.length ? a.reduce((x, y) => cmp(y, x) < 0 ? y : x) : TOM(); }, Max: (o, f) => { const a = f ? o.a.map(x => f(x)) : o.a; return a.length ? a.reduce((x, y) => cmp(y, x) > 0 ? y : x) : TOM(); },
  MinBy: (o, f) => o.a.length ? o.a.reduce((x, y) => cmp(f(y), f(x)) < 0 ? y : x) : null, MaxBy: (o, f) => o.a.length ? o.a.reduce((x, y) => cmp(f(y), f(x)) > 0 ? y : x) : null,
  Take: (o, n) => new L(o.a.slice(0, Math.max(0, n)), 'seq', o.t), Skip: (o, n) => new L(o.a.slice(n), 'seq', o.t), Distinct: o => { const s = new Set(); return new L(o.a.filter(x => !s.has(nogle(x)) && s.add(nogle(x))), 'seq', o.t); },
  GroupBy: (o, f) => { const m = new Map(); for (const x of o.a) { const k = f(x), n = nogle(k); if (!m.has(n)) { const g = new L([], 'seq', o.t); g.Key = k; m.set(n, g); } m.get(n).a.push(x); } return new L([...m.values()]); },
  ToList: o => new L([...o.a], 'list', o.t || (o.a.length ? typeAf(o.a[0]) : null)), ToArray: o => new L([...o.a], 'array', o.t || (o.a.length ? typeAf(o.a[0]) : null)), ToHashSet: o => new L(LINQ.Distinct(o).a, 'set', o.t), AsEnumerable: o => new L(o.a, 'seq', o.t),
  ToDictionary: (o, k, v) => { const d = new Dict(null, null); for (const x of o.a) { const q = k(x); if (d.m.has(nogle(q))) kast('ArgumentException', `An item with the same key has already been added. Key: ${fmt(q)}`); d.m.set(nogle(q), [q, v ? v(x) : x]); } return d; },
  Contains: (o, v) => o.a.some(x => lig(x, v)), Concat: (o, b) => new L([...o.a, ...arr(b)], 'seq', o.t), Append: (o, v) => new L([...o.a, v], 'seq', o.t), Union: (o, b) => LINQ.Distinct(new L([...o.a, ...arr(b)], 'seq', o.t)), Except: (o, b) => LINQ.Distinct(new L(o.a.filter(x => !arr(b).some(y => lig(x, y))), 'seq', o.t)), Intersect: (o, b) => LINQ.Distinct(new L(o.a.filter(x => arr(b).some(y => lig(x, y))), 'seq', o.t)),
  Aggregate: (o, a, f) => f ? o.a.reduce((x, y) => f(x, y), a) : o.a.length ? o.a.reduce((x, y) => a(x, y)) : TOM(), SequenceEqual: (o, b) => o.a.length === arr(b).length && o.a.every((x, i) => lig(x, arr(b)[i])),
};
const sorteret = (raa, kr, t) => { const r = new L([...raa].map((x, i) => [x, i]).sort((a, b) => { for (const [f, d] of kr) { const c = cmp(f(a[0]), f(b[0])); if (c) return c * d; } return a[1] - b[1]; }).map(x => x[0]), 'seq', t); r.raa = raa; r.kr = kr; return r; };
const listeM = (o) => ({
  Count: o.slags !== 'array' && o.slags !== 'seq' ? o.a.length : undefined, Length: o.slags === 'array' ? o.a.length : undefined, Key: o.Key,
  ...(o.slags === 'list' || o.slags === 'set' ? {
    Add: v => { v = tving(v, o.t); if (o.slags === 'set') { if (o.a.some(x => lig(x, v))) return false; o.a.push(v); return true; } o.a.push(v); }, AddRange: v => { o.a.push(...arr(v)); }, Remove: v => { const i = o.a.findIndex(x => lig(x, v)); if (i >= 0) o.a.splice(i, 1); return i >= 0; }, RemoveAll: f => { const n = o.a.length; o.a = o.a.filter(x => !f(x)); return n - o.a.length; }, RemoveAt: i => { idx(o, i); o.a.splice(i, 1); }, Clear: () => { o.a.length = 0; }, Insert: (i, v) => { o.a.splice(i, 0, v); }, IndexOf: v => o.a.findIndex(x => lig(x, v)), Sort: () => { o.a.sort(cmp); }, Reverse: () => { o.a.reverse(); }, ForEach: f => { o.a.forEach(x => f(x)); }, Find: f => o.a.find(x => f(x)) ?? standard(o.t), Exists: f => o.a.some(x => f(x)),
  } : { Reverse: () => new L([...o.a].reverse(), 'seq', o.t) }),
});
const dictM = o => ({ Count: o.m.size, Keys: new L([...o.m.values()].map(x => x[0]), 'seq', o.kt), Values: new L([...o.m.values()].map(x => x[1]), 'seq', o.vt), ContainsKey: k => o.m.has(nogle(k)), Remove: k => o.m.delete(nogle(k)), Clear: () => { o.m.clear(); },
  Add: (k, v) => { if (o.m.has(nogle(k))) kast('ArgumentException', `An item with the same key has already been added. Key: ${fmt(k)}`); idx(o, k, v); }, TryAdd: (k, v) => !o.m.has(nogle(k)) && (idx(o, k, v), true), TryGetValue: (k, u) => { const h = o.m.get(nogle(k)); u.saet(h ? h[1] : standard(o.vt)); return !!h; }, GetValueOrDefault: (k, d) => o.m.get(nogle(k))?.[1] ?? d ?? standard(o.vt) });
function indb(o, n, s, l) {
  const pak = f => typeof f === 'function' ? B(f) : f;
  if (o.ty) return n in o ? o[n] : komp('CS0117', `'${o.ty}' does not contain a definition for '${n}'`, l);
  if (o instanceof Q) return qM(o, n, s, l);
  if (typeof o === 'string') { const m = tekstM(o); if (Object.hasOwn(m, n)) return pak(m[n]); }
  if (o instanceof L) { const m = listeM(o); if (Object.hasOwn(m, n) && m[n] !== undefined) return pak(m[n]); }
  if (o instanceof Dict) { const m = dictM(o); if (Object.hasOwn(m, n)) return pak(m[n]); }
  if ((o instanceof L || o instanceof Dict || typeof o === 'string') && Object.hasOwn(LINQ, n)) return B((...a) => { a = a.map(f => typeof f === 'function' && f.length === 0 && f.antal === 1 && f.lokal ? x => f(x) : f); return LINQ[n](o instanceof L ? o : new L(arr(o)), ...a); });
  if (o instanceof Task) { if (n === 'Result') return o.v; if (n === 'Wait') return B(() => {}); return undefined; }
  if (typeof o === 'function') return n === 'Invoke' ? o : undefined;
  if (o instanceof Tup) return /^Item\d$/.test(n) ? o.e[n.slice(4) - 1] : undefined;
  if (o.api) { if (n in o.api) return pak(o.api[n]); return undefined; }
  if (n === 'HasValue') return true; if (n === 'Value') return o;
  if (n === 'ToString') return B(f => fmt(o, f)); if (n === 'Equals') return B(b => lig(o, b)); if (n === 'CompareTo') return B(b => Math.sign(cmp(o, b)));
}

// ===== JSON og HttpClient =====
let api;
const HTTPKODER = { 200: 'OK', 201: 'Created', 204: 'NoContent', 400: 'BadRequest', 401: 'Unauthorized', 403: 'Forbidden', 404: 'NotFound', 405: 'MethodNotAllowed', 500: 'InternalServerError', 503: 'ServiceUnavailable' };
const WEB = { ufoelsom: 1, lille: 1 }; // HttpClient bruger web-reglerne: navnPaaFelt i JSON, og store/små bogstaver er ligegyldige
function fraJson(j, t, r, sti = '$') {
  const nej = () => kast('JsonException', `The JSON value could not be converted to ${sysNavn(tstr(t))}. Path: ${sti}`);
  if (j === null) return vaerditype(t) && !t.nul ? nej() : null;
  if (HELTAL[t.n]) return Number.isInteger(j) ? j : nej();
  if (t.n === 'double' || t.n === 'float' || t.n === 'decimal') return typeof j === 'number' ? new D(j, t.n === 'decimal' ? 'decimal' : 'double') : nej();
  if (t.n === 'string') return typeof j === 'string' ? j : nej(); if (t.n === 'bool') return typeof j === 'boolean' ? j : nej();
  if (t.n === 'List' || t.n === 'array' || LISTER.includes(t.n)) return Array.isArray(j) ? new L(j.map((x, i) => fraJson(x, t.a[0], r, `${sti}[${i}]`)), t.n === 'array' ? 'array' : 'list', t.a[0]) : nej();
  if (typeof j !== 'object' || Array.isArray(j)) return nej();
  if (t.n === 'Dictionary') { const d = new Dict(t.a[0], t.a[1]); for (const k in j) d.m.set(nogle(k), [k, fraJson(j[k], t.a[1], r, sti + '.' + k)]); return d; }
  const c = kl[t.n]; if (!c || c.slags === 'enum' || c.slags === 'interface') kast('NotSupportedException', `Simulatoren kan ikke lave JSON om til '${tstr(t)}'.`);
  const find = n => { const k = Object.keys(j).find(k => k === n || (r.ufoelsom && k.toLowerCase() === n.toLowerCase())); return k === undefined ? undefined : [j[k], sti + '.' + k]; };
  const laes = (n, t) => { const f = find(n); return f && fraJson(f[0], t, r, f[1]); };
  const o = new Obj(c); o.prim = {};
  konstruer(o, c, c.prim ? c.prim.map(p => laes(p.n, p.t) ?? (find(p.n) || !p.std ? standard(p.t) : ev(p.std, c.glob))) : [], nu);
  for (const f of medlAlle(c)) { if (c.prim?.some(p => p.n === f.n)) continue; const v = laes(f.n, f.t); if (v !== undefined) o.f[f.n] = v; else if (f.m.has('required')) kast('JsonException', `JSON deserialization for type '${c.navn}' was missing required properties, including the following: '${f.n}'.`); }
  return o;
}
function tilJson(v, r, dyb = 0) {
  const nl = r.pen ? '\n' + '  '.repeat(dyb + 1) : '', slut = r.pen ? '\n' + '  '.repeat(dyb) : '', pak = (a, d, b) => d.length ? a + nl + d.join(',' + nl) + slut + b : a + b;
  const navn = n => JSON.stringify(r.lille ? n[0].toLowerCase() + n.slice(1) : n), tekst = s => JSON.stringify(s).replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  if (v === null || v === undefined) return 'null'; if (typeof v === 'string') return tekst(v); if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number' || v instanceof D) return fmt(v); if (v instanceof Ch) return tekst(v.v); if (v instanceof En) return String(v.v);
  if (v instanceof L) return pak('[', v.a.map(x => tilJson(x, r, dyb + 1)), ']');
  const par = v instanceof Dict ? [...v.m.values()].map(([k, x]) => [tekst(fmt(k)), x]) : v.c.anon ? Object.entries(v.f).map(([k, x]) => [navn(k), x]) : (() => { const a = []; for (let c = v.c; c; c = c.far) a.unshift(...Object.values(c.medl).filter(m => m.k === 'prop' && m.get && m.m.has('public') && !m.m.has('static'))); return a.map(m => [navn(m.n), hentM(v, m.n, { c: v.c })]); })();
  return pak('{', par.map(([k, x]) => k + (r.pen ? ': ' : ':') + tilJson(x, r, dyb + 1)), '}');
}
const jsonTekst = (s, t, r) => { let j; try { j = JSON.parse(s); } catch { kast('JsonException', s.trim() ? `'${s.trim()[0]}' is an invalid start of a value. Path: $ | LineNumber: 0 | BytePositionInLine: 0.` : 'The input does not contain any JSON tokens.'); } return fraJson(j, t, r); };
const medType = (navn, f) => Object.assign(() => komp('CS0411', `The type arguments for method '${navn}' cannot be inferred from the usage. Try specifying the type arguments explicitly.`), { gen: (ta, a) => { if (!ta) komp('CS0411', `The type arguments for method '${navn}' cannot be inferred from the usage. Try specifying the type arguments explicitly.`); tjekType(ta[0], null, null, nu); return f(ta[0], ...a); } });
const regler = o => o?.regler || {};
const lavUri = s => typeof s === 'string' ? { tn: 'Uri', uri: s, api: { ToString: () => s } } : s;
function lavSvar(r) {
  const ok = r.status >= 200 && r.status < 300, sc = kl.HttpStatusCode.v.find(e => e.v === r.status);
  const svar = { tn: 'HttpResponseMessage', dispose() {}, api: {
    StatusCode: sc, IsSuccessStatusCode: ok,
    EnsureSuccessStatusCode: () => ok ? svar : httpFejl(r.status),
    Content: { tn: 'HttpContent', api: { ReadAsStringAsync: () => new Task(r.tekst), ReadFromJsonAsync: medType('HttpContent.ReadFromJsonAsync<T>()', t => new Task(jsonTekst(r.tekst, t, WEB))) } },
  } };
  return svar;
}
const HTTPORD = { 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found', 405: 'Method Not Allowed', 503: 'Service Unavailable' };
const httpFejl = status => { const o = new Obj(kl.HttpRequestException); o.f.Message = `Response status code does not indicate success: ${status} (${HTTPORD[status] || ''}).`; o.f.InnerException = null; o.f.StatusCode = kl.HttpStatusCode.v.find(e => e.v === status); throw new Kast(o, nu); };
const HTTPTYPER = {
  Uri: s => lavUri(s),
  JsonSerializerOptions: () => { const o = { tn: 'JsonSerializerOptions', regler: {}, api: {}, saet(n, v) { if (n === 'PropertyNameCaseInsensitive') o.regler.ufoelsom = v; else if (n === 'WriteIndented') o.regler.pen = v; else if (n === 'PropertyNamingPolicy') o.regler.lille = v !== null; else ukendt(o, n); return v; } }; return o; },
  HttpClient: () => {
    let rod = '', sek = 100; const headers = {};
    const send = (metode, url, tekst) => {
      url = url?.uri ?? url; if (!/^https?:/.test(url)) { if (!rod) kast('InvalidOperationException', 'An invalid request URI was provided. Either the request URI must be an absolute URI or BaseAddress must be set.'); url = new URL(url, rod).href; }
      const r = api.kald(metode, url, headers, tekst, sek);
      if (r.timeout) kast('TaskCanceledException', `The request was canceled due to the configured HttpClient.Timeout of ${sek} seconds elapsing.`);
      if (r.afbrudt) kast('HttpRequestException', r.afbrudt); return r;
    };
    const krop = v => tilJson(v, WEB), klar = r => r.status >= 200 && r.status < 300 ? r : httpFejl(r.status);
    return { tn: 'HttpClient', dispose() {},
      saet(n, v) { if (n === 'BaseAddress') rod = v.uri ?? komp('CS0029', "Cannot implicitly convert type 'string' to 'System.Uri'", nu); else if (n === 'Timeout') sek = v.sek ?? komp('CS0029', `Cannot implicitly convert type '${tnavn(v)}' to 'System.TimeSpan'`, nu); else ukendt(this, n); return v; },
      api: {
        get BaseAddress() { return lavUri(rod); }, DefaultRequestHeaders: { tn: 'HttpRequestHeaders', api: { Add: (n, v) => { headers[n] = v; } } },
        GetAsync: u => new Task(lavSvar(send('GET', u))), DeleteAsync: u => new Task(lavSvar(send('DELETE', u))), GetStringAsync: u => new Task(klar(send('GET', u)).tekst),
        GetFromJsonAsync: medType('HttpClient.GetFromJsonAsync<T>(string)', (t, u) => new Task(jsonTekst(klar(send('GET', u)).tekst, t, WEB))),
        PostAsJsonAsync: (u, v) => new Task(lavSvar(send('POST', u, krop(v)))), PutAsJsonAsync: (u, v) => new Task(lavSvar(send('PUT', u, krop(v)))), PatchAsJsonAsync: (u, v) => new Task(lavSvar(send('PATCH', u, krop(v)))),
      } };
  },
};

// ===== EF Core =====
const klon = o => structuredClone(o);
class Bygger { constructor() { this.ty = undefined; this.conn = null; const g = c => { this.conn = c ?? ':memory:'; return this; }; this.api = { UseSqlite: g, UseSqlServer: g, UseNpgsql: g, UseInMemoryDatabase: g, LogTo: () => this, EnableSensitiveDataLogging: () => this, get Options() { return { api: {}, conn: this.b.conn }; } }; this.api.b = this; } }
const skalar = t => t.n === 'string' || vaerditype(t);
const medlAlle = c => { const r = []; for (; c; c = c.far) r.unshift(...c.felter.filter(f => f.k === 'prop' && !f.m.has('static') && f.m.has('public') && f.get && f.set)); return r; };
function lavModel(ctx) {
  const M = { ent: {} };
  const tilf = (n, tabel) => { const c = kl[n] || komp('CS0246', `The type or namespace name '${n}' could not be found (are you missing a using directive or an assembly reference?)`); if (M.ent[n]) return; const e = M.ent[n] = { navn: n, c, tabel: tabel || n, kol: [], nav: [], unik: [], idx: [], filter: null }; for (const p of medlAlle(c)) { const at = (p.a || []).map(x => x.n); if (at.includes('NotMapped')) continue; if (skalar(p.t)) { const mx = p.a?.find(x => x.n === 'MaxLength' || x.n === 'StringLength'); e.kol.push({ n: p.n, t: p.t, krav: !p.t.nul || at.includes('Required'), maks: mx ? mx.a[0].v : null, key: at.includes('Key') }); } else if (kl[p.t.n]) e.nav.push({ n: p.n, til: p.t.n, en: 1, nul: p.t.nul }); else if (['List', 'ICollection', 'IList', 'HashSet', 'IEnumerable'].includes(p.t.n) && kl[p.t.a[0]?.n]) e.nav.push({ n: p.n, til: p.t.a[0].n, en: 0 }); } e.nav.forEach(q => tilf(q.til)); };
  for (let c = ctx.c; c; c = c.far) for (const m of Object.values(c.medl)) if (m.k === 'prop' && m.t.n === 'DbSet') { if (M.ent[m.t.a[0].n]) M.ent[m.t.a[0].n].tabel = m.n; else tilf(m.t.a[0].n, m.n); }
  const e2 = Object.values(M.ent);
  const sti = f => f.ast.v.k === 'med' ? f.ast.v.n : null;
  const cfg = n => { const e = M.ent[n] || (tilf(n), M.ent[n]); const kolB = k => { const api = { IsRequired: (v = true) => { k.krav = v; return b; }, HasMaxLength: v => { k.maks = v; return b; }, HasDefaultValue: v => { k.std = tving(v, k.t); return b; }, HasColumnName: v => { k.kn = v; return b; }, HasPrecision: () => b, HasColumnType: () => b, HasConversion: () => b, IsUnique: () => b }, b = { api }; return b; };
    const api = { ToTable: t => { e.tabel = t; return eb; }, HasKey: f => { e.key = sti(f); return eb; }, Property: f => kolB(e.kol.find(k => k.n === sti(f)) || kast('InvalidOperationException', 'The property could not be found.')), HasIndex: f => { const n2 = f.ast.v.k === 'anon' ? f.ast.v.f.map(x => x.n) : [sti(f)]; e.idx.push(n2); const ib = { api: { IsUnique: () => { e.unik.push(n2); return ib; } } }; return ib; }, HasQueryFilter: f => { e.filter = f; return eb; }, Ignore: f => { e.kol = e.kol.filter(k => k.n !== sti(f)); return eb; }, HasData: (...d) => { (e.data ??= []).push(...(d.length === 1 && d[0] instanceof L ? d[0].a : d)); return eb; },
      HasOne: f => rel(e, sti(f), 1), HasMany: f => rel(e, sti(f), 0) }, eb = { api }; return eb; };
  const rel = (e, n, en) => { const nv = e.nav.find(x => x.n === n), r = { }; const u = d => ({ api: { HasForeignKey: f => { (en ? nv : r.inv || nv).fk = nv.fk = sti(f); return u(d); }, OnDelete: v => { nv.slet = v; if (r.inv) r.inv.slet = v; return u(d); }, IsRequired: () => u(d) } }); const w = f => { if (f) { r.inv = M.ent[nv.til].nav.find(x => x.n === sti(f)); if (r.inv) { r.inv.inv = nv.n; nv.inv = r.inv.n; } } return u(r); }; return { api: { WithMany: w, WithOne: w } }; };
  const b = { api: { Entity: Object.assign((f) => { komp('CS0411', "The type arguments for method 'ModelBuilder.Entity<TEntity>()' cannot be inferred from the usage"); }, { gen: (ta, a) => { if (!ta) komp('CS0411', "The type arguments for method 'ModelBuilder.Entity<TEntity>()' cannot be inferred from the usage"); const x = cfg(ta[0].n); if (a[0]) { a[0](x); return b; } return x; } }) } };
  const mc = findM(ctx.c, 'OnModelCreating', 1); if (mc) kaldM(ctx, mc, [b]);
  for (const e of Object.values(M.ent)) { e.key ??= (e.kol.find(k => k.key) || e.kol.find(k => /^id$/i.test(k.n)) || e.kol.find(k => k.n.toLowerCase() === (e.navn + 'id').toLowerCase()))?.n; if (!e.key) kast('InvalidOperationException', `The entity type '${e.navn}' requires a primary key to be defined. If you intended to use a keyless entity type, call 'HasNoKey' in 'OnModelCreating'.`); }
  // relationer: find fremmednøglen hos den afhængige part
  M.rel = [];
  for (const e of Object.values(M.ent)) for (const n of e.nav) {
    if (n.rel) continue;
    const t = M.ent[n.til], inv = n.inv ? t.nav.find(x => x.n === n.inv) : t.nav.find(x => x.til === e.navn && x !== n && !x.rel);
    if (!n.en && inv && !inv.en) kast('InvalidOperationException', 'Mange-til-mange uden en klasse imellem findes ikke i simulatoren. Lav selv koblingsklassen.');
    let afh = n.en ? e : t, pr = n.en ? t : e, ref = n.en ? n : inv, saml = n.en ? inv : n;
    const gaet = (x, r, p) => n.fk || inv?.fk || [r && r.n + p.key, r && r.n + 'Id', p.navn + 'Id'].find(q => q && x.kol.some(k => k.n === q));
    let fk = gaet(afh, ref, pr);
    if (n.en && inv?.en && !e.kol.some(k => k.n === fk)) { afh = t; pr = e; ref = inv; saml = n; fk = gaet(afh, ref, pr); }
    if (!fk) { fk = (ref?.n || pr.navn) + 'Id'; afh.kol.push({ n: fk, t: { n: 'int', a: [], nul: 1 }, krav: ref ? !ref.nul && ref.nul !== undefined : false, skygge: 1 }); }
    const fkk = afh.kol.find(k => k.n === fk); const R = { afh, pr, fk, ref: ref?.n, saml: saml?.n, saEn: saml?.en, krav: !fkk.t.nul && !fkk.skygge, slet: n.slet || inv?.slet }; R.slet ??= R.krav ? 'Cascade' : 'ClientSetNull'; M.rel.push(R); fkk.fk = R; n.rel = R; if (inv) inv.rel = R;
  }
  return M;
}
function efStart(o, opt) { const b = new Bygger(); b.conn = opt?.conn ?? null; o.ef = { spor: new Map(), lukket: 0, b }; for (let c = o.c; c; c = c.far) for (const f of c.felter) if (f.t.n === 'DbSet') { o.f[f.n] = null; } o.efKlar = 0; }
function ef(o) {
  const e = o.ef; if (e.lukket) kast('ObjectDisposedException', `Cannot access a disposed context instance. Object name: '${o.c.navn}'.`);
  if (!e.M) { const m = findM(o.c, 'OnConfiguring', 1); if (m) kaldM(o, m, [e.b]); if (e.b.conn === null) kast('InvalidOperationException', 'No database provider has been configured for this DbContext. A provider can be configured by overriding the \'DbContext.OnConfiguring\' method or by using \'AddDbContext\' on the application service provider.'); e.M = lavModel(o); e.lager = lagre[e.b.conn] ??= { tab: null }; }
  return e;
}
const q1 = n => `"${n}"`, sqlV = v => v === null ? 'NULL' : typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : typeof v === 'boolean' ? (v ? '1' : '0') : v instanceof En ? String(v.v) : v instanceof Ch ? `'${v.v}'` : v instanceof D && v.k === 'decimal' ? `'${enTal(v.v, v.s || 1)}'` : fmt(v);
const kn = k => q1(k.kn || k.n);
const tab = (e, ent) => e.lager.tab?.[ent.tabel] || kast('SqliteException', `SQLite Error 1: 'no such table: ${ent.tabel}'.`);
const sqlType = t => HELTAL[t.n] || t.n === 'bool' || kl[t.n]?.slags === 'enum' ? 'INTEGER' : t.n === 'double' || t.n === 'float' ? 'REAL' : 'TEXT';
const DB = o => ({ api: {
  EnsureCreated: () => { const e = ef(o); if (e.lager.tab) return false; e.lager.tab = {}; const raek = Object.values(e.M.ent); const orden = [...raek].sort((a, b) => afhaenger(e.M, a, b) ? 1 : afhaenger(e.M, b, a) ? -1 : 0); for (const x of orden) { e.lager.tab[x.tabel] = { r: [], id: 1 }; sqlLog.push(`CREATE TABLE ${q1(x.tabel)} (\n${x.kol.map(k => `    ${kn(k)} ${sqlType(k.t)}${k.krav || k.n === x.key ? ' NOT NULL' : ' NULL'}${k.n === x.key ? ' PRIMARY KEY' + (HELTAL[k.t.n] ? ' AUTOINCREMENT' : '') : ''}${k.std !== undefined ? ' DEFAULT ' + sqlV(k.std) : ''}`).concat(x.kol.filter(k => k.fk).map(k => `    FOREIGN KEY (${kn(k)}) REFERENCES ${q1(k.fk.pr.tabel)} (${q1(k.fk.pr.key)})${k.fk.slet === 'Cascade' ? ' ON DELETE CASCADE' : k.fk.slet === 'Restrict' ? ' ON DELETE RESTRICT' : ''}`)).join(',\n')}\n);`); for (const u of x.idx) sqlLog.push(`CREATE ${x.unik.includes(u) ? 'UNIQUE ' : ''}INDEX ${q1(`IX_${x.tabel}_${u.join('_')}`)} ON ${q1(x.tabel)} (${u.map(q1).join(', ')});`); } for (const x of orden) for (const d of x.data || []) { const r = {}; x.kol.forEach(k => r[k.n] = d.f[k.n] ?? null); const T = e.lager.tab[x.tabel]; T.r.push(r); T.id = Math.max(T.id, tal(r[x.key]) + 1); } return true; },
  EnsureDeleted: () => { const e = ef(o), h = !!e.lager.tab; e.lager.tab = null; return h; }, Migrate: () => { DB(o).api.EnsureCreated(); },
  BeginTransaction: () => { const e = ef(o), kop = Object.fromEntries(Object.entries(e.lager.tab || {}).map(([n, t]) => [n, { id: t.id, r: t.r.map(r => ({ ...r })) }])); let slut = 0; sqlLog.push('BEGIN TRANSACTION;'); const rul = () => { if (!slut) { slut = 1; e.lager.tab = kop; sqlLog.push('ROLLBACK;'); } }; const com = () => { slut = 1; sqlLog.push('COMMIT;'); }; return { dispose: rul, api: { Commit: com, Rollback: rul, CommitAsync: () => { com(); return new Task(); }, RollbackAsync: () => { rul(); return new Task(); } } }; },
  EnsureCreatedAsync: () => new Task(DB(o).api.EnsureCreated()), EnsureDeletedAsync: () => new Task(DB(o).api.EnsureDeleted()), MigrateAsync: () => { DB(o).api.EnsureCreated(); return new Task(); }, BeginTransactionAsync: () => new Task(DB(o).api.BeginTransaction()),
} });
const afhaenger = (M, a, b) => { const set = new Set(), gaa = x => { if (x === b) return true; if (set.has(x)) return false; set.add(x); return M.rel.some(r => r.afh === x && r.pr !== x && gaa(r.pr)); }; return a !== b && gaa(a); };
const EFM = {
  Database: o => DB(o), SaveChanges: o => B(() => gem(o)), SaveChangesAsync: o => B(() => new Task(gem(o))), Dispose: o => B(() => { o.ef.lukket = 1; }),
  Set: o => Object.assign(() => {}, { gen: ta => new DbSet(o, ta[0].n) }), Entry: o => B(x => { const e = ef(o); return { api: { get State() { registrer(e); const t = e.spor.get(x); return t ? t.st === 'Unchanged' && aendret(t, x).length ? 'Modified' : t.st : 'Detached'; } }, saet: (n, v) => { if (n === 'State') { if (v === 'Detached') e.spor.delete(x); else { spor(e, x, v); e.spor.get(x).alt = v === 'Modified'; } } } }; }),
  ChangeTracker: o => ({ api: { Clear: () => { ef(o).spor.clear(); }, HasChanges: () => { const e = ef(o); registrer(e); return [...e.spor].some(([x, t]) => t.st !== 'Unchanged' || aendret(t, x).length); }, Entries: () => new L([...ef(o).spor.keys()].map(x => EFM.Entry(o)(x))) } }),
  Add: o => B(x => { nyRod(ef(o), x, 'Added'); }), AddRange: o => B((...x) => { (x[0] instanceof L ? x[0].a : x).forEach(y => nyRod(ef(o), y, 'Added')); }), Remove: o => B(x => { fjern(ef(o), x); }), Update: o => B(x => { nyRod(ef(o), x, 'Modified'); }),
};
const entAf = (e, x) => e.M.ent[x?.c?.navn] || kast('InvalidOperationException', `The entity type '${x?.c?.navn}' was not found. Ensure that the entity type has been added to the model.`);
const nav = (e, ent) => e.M.rel.flatMap(r => [...(r.afh === ent && r.ref ? [{ n: r.ref, r, side: 'afh' }] : []), ...(r.pr === ent && r.saml ? [{ n: r.saml, r, side: 'pr' }] : [])]);
const laes = (x, k, t) => k.skygge ? t.sk[k.n] ?? null : x.f[k.n] ?? null;
const billede = (e, x, t) => Object.fromEntries(entAf(e, x).kol.map(k => [k.n, laes(x, k, t)]));
const aendret = (t, x) => t.ent.kol.filter(k => k.n !== t.ent.key && (t.alt || !lig(laes(x, k, t), t.o[k.n] ?? null)));
function spor(e, x, st) { const ent = entAf(e, x); let t = e.spor.get(x); if (!t) { const id = x.f[ent.key]; if (st !== 'Added' || (id && id !== 0)) for (const [y, q] of e.spor) if (q.ent === ent && y !== x && lig(y.f[ent.key], id)) kast('InvalidOperationException', `The instance of entity type '${ent.navn}' cannot be tracked because another instance with the same key value for {'${ent.key}'} is already being tracked. When attaching existing entities, ensure that only one entity instance with a given key value is attached.`); t = { ent, sk: {}, st }; t.o = billede(e, x, t); e.spor.set(x, t); } else t.st = st; return t; }
function nyRod(e, x, st) { if (x === null) kast('ArgumentNullException', "Value cannot be null. (Parameter 'entity')"); if (!(x instanceof Obj)) komp('CS1503', `Argument 1: cannot convert from '${tnavn(x)}' to an entity`); const ent = entAf(e, x), g = e.spor.get(x); if (g && g.st !== 'Detached' && st === 'Added' && g.st === 'Unchanged') { g.st = 'Added'; } else if (!g) { const s = st === 'Modified' && lig(x.f[ent.key], 0) ? 'Added' : st; const t = spor(e, x, s); if (s === 'Modified') t.alt = 1; } else if (st === 'Modified' && g.st === 'Unchanged') { g.st = 'Modified'; g.alt = 1; } graf(e, x); }
function graf(e, x) { for (const n of nav(e, entAf(e, x))) { const v = x.f[n.n]; const saml = n.side === 'pr' && !n.r.saEn; for (const y of saml ? v?.a || [] : v ? [v] : []) if (!e.spor.has(y)) { spor(e, y, lig(y.f[entAf(e, y).key], 0) || typeof y.f[entAf(e, y).key] === 'string' ? 'Added' : 'Unchanged'); graf(e, y); } } }
function fjern(e, x) { if (x === null) kast('ArgumentNullException', "Value cannot be null. (Parameter 'entity')"); const t = e.spor.get(x) || spor(e, x, 'Unchanged'); if (t.st === 'Added') e.spor.delete(x); else t.st = 'Deleted'; }
function registrer(e) { // DetectChanges: find nye objekter i navigationer og sæt fremmednøgler
  for (const x of [...e.spor.keys()]) if (e.spor.get(x).st !== 'Deleted') graf(e, x);
  for (const [x, t] of e.spor) for (const n of nav(e, t.ent)) {
    const k = n.r.afh.kol.find(q => q.n === n.r.fk);
    const saetFk = (y, p) => { const ty = e.spor.get(y); if (!ty) return; const id = p.f[n.r.pr.key]; if (k.skygge) ty.sk[k.n] = id; else y.f[k.n] = id; (ty.venter ??= {})[k.n] = p; };
    if (n.side === 'pr') { const v = x.f[n.n]; for (const y of n.r.saEn ? v ? [v] : [] : v?.a || []) { if (t.st !== 'Deleted') { const fkNu = laes(y, k, e.spor.get(y)), fkO = e.spor.get(y).o[k.n]; if (e.spor.get(y).st === 'Added' || lig(fkNu, fkO)) { saetFk(y, x); if (n.r.ref) y.f[n.r.ref] = x; } } } if (t.indl?.[n.n]) for (const y of t.indl[n.n]) if (!(v?.a || []).includes(y) && e.spor.get(y)?.st === 'Unchanged' && lig(laes(y, k, e.spor.get(y)), x.f[t.ent.key])) { if (n.r.krav) e.spor.get(y).st = 'Deleted'; else if (k.skygge) e.spor.get(y).sk[k.n] = null; else y.f[k.n] = null; } }
    else { const v = x.f[n.n]; if (v && !(t.navO?.[n.n] === v && !lig(laes(x, k, t), v.f[n.r.pr.key]))) saetFk(x, v); else if (v === null && t.navO?.[n.n]) { if (lig(laes(x, k, t), t.o[k.n]) && !n.r.krav) { if (k.skygge) t.sk[k.n] = null; else x.f[k.n] = null; } } }
  }
}
function gem(o) {
  const e = ef(o); registrer(e); const M = e.M; let antal = 0;
  const kop = Object.fromEntries(Object.entries(e.lager.tab || {}).map(([n, t]) => [n, { id: t.id, r: t.r.map(r => ({ ...r })) }]));
  const ny = [...e.spor].filter(([, t]) => t.st === 'Added').sort((a, b) => afhaenger(M, a[1].ent, b[1].ent) ? 1 : afhaenger(M, b[1].ent, a[1].ent) ? -1 : 0);
  const op = [...e.spor].filter(([x, t]) => (t.st === 'Unchanged' || t.st === 'Modified') && aendret(t, x).length), sl = [...e.spor].filter(([, t]) => t.st === 'Deleted').sort((a, b) => afhaenger(M, a[1].ent, b[1].ent) ? -1 : 1);
  if (!e.lager.tab && (ny.length || op.length || sl.length)) tab(e, (ny[0] || op[0] || sl[0])[1].ent);
  const fejl = m => { e.lager.tab = kop; const i = new Obj(kl.SqliteException); i.f.Message = `SQLite Error 19: '${m}'.`; i.f.InnerException = null; kast('DbUpdateException', 'An error occurred while saving the entity changes. See the inner exception for details.', i); };
  const tjek = (t, r, felter) => { const T = tab(e, t.ent); for (const k of t.ent.kol) { if (felter && !felter.includes(k)) continue; const v = r[k.n]; if (v === null && k.krav) fejl(`NOT NULL constraint failed: ${t.ent.tabel}.${k.n}`); if (k.fk && v !== null && !tab(e, k.fk.pr).r.some(q => lig(q[k.fk.pr.key], v))) fejl('FOREIGN KEY constraint failed'); } for (const u of [...t.ent.unik, [t.ent.key]]) if (T.r.some(q => q !== r && u.every(n => q[n] !== null && lig(q[n], r[n])))) fejl(`UNIQUE constraint failed: ${u.map(n => t.ent.tabel + '.' + n).join(', ')}`); };
  let p = 0; const pn = v => `@p${p++}=${sqlV(v)}`;
  const nøgler = [];
  for (const [x, t] of op) { const f = aendret(t, x), r = tab(e, t.ent).r.find(q => lig(q[t.ent.key], x.f[t.ent.key])); p = 0; for (const [n, pr] of Object.entries(t.venter || {})) if (e.spor.get(pr)?.st === 'Added') { t.senere = 1; } if (t.senere) continue; sqlLog.push(`UPDATE ${q1(t.ent.tabel)} SET ${f.map(k => `${kn(k)} = ${sqlV(laes(x, k, t))}`).join(', ')}\nWHERE ${q1(t.ent.key)} = ${sqlV(x.f[t.ent.key])};`); if (!r) { e.lager.tab = kop; kast('DbUpdateConcurrencyException', "The database operation was expected to affect 1 row(s), but actually affected 0 row(s); data may have been modified or deleted since entities were loaded."); } f.forEach(k => r[k.n] = laes(x, k, t)); tjek(t, r, f); antal++; }
  for (const [x, t] of ny) {
    for (const [n, pr] of Object.entries(t.venter || {})) { const k = t.ent.kol.find(q => q.n === n), id = pr.f[entAf(e, pr).key]; if (k.skygge) t.sk[n] = id; else x.f[n] = id; }
    const T = tab(e, t.ent), kk = t.ent.kol.find(k => k.n === t.ent.key), auto = HELTAL[kk.t.n] && x.f[kk.n] === 0; const r = {}; for (const k of t.ent.kol) { r[k.n] = laes(x, k, t); if (k.std !== undefined && lig(r[k.n], standard(k.t))) { r[k.n] = k.std; x.f[k.n] = k.std; } }
    if (auto) { r[kk.n] = T.id; nøgler.push(x); }
    const f = t.ent.kol.filter(k => !(auto && k === kk)); sqlLog.push(`INSERT INTO ${q1(t.ent.tabel)} (${f.map(kn).join(', ')})\nVALUES (${f.map(k => sqlV(r[k.n])).join(', ')})${auto ? `\nRETURNING ${kn(kk)}` : ''};`);
    try { tjek(t, r); } catch (q) { nøgler.forEach(y => { y.f[entAf(e, y).key] = 0; }); throw q; }
    T.r.push(r); x.f[kk.n] = r[kk.n]; T.id = Math.max(T.id, (tal(r[kk.n]) || 0) + 1); antal++;
  }
  for (const [x, t] of op) if (t.senere) { delete t.senere; for (const [n, pr] of Object.entries(t.venter)) { const k = t.ent.kol.find(q => q.n === n), id = pr.f[entAf(e, pr).key]; if (k.skygge) t.sk[n] = id; else x.f[n] = id; } const r = tab(e, t.ent).r.find(q => lig(q[t.ent.key], x.f[t.ent.key])), f = aendret(t, x); sqlLog.push(`UPDATE ${q1(t.ent.tabel)} SET ${f.map(k => `${kn(k)} = ${sqlV(laes(x, k, t))}`).join(', ')}\nWHERE ${q1(t.ent.key)} = ${sqlV(x.f[t.ent.key])};`); f.forEach(k => r[k.n] = laes(x, k, t)); tjek(t, r, f); antal++; }
  for (const [x, t] of sl) { const id = x.f[t.ent.key], r = tab(e, t.ent).r.find(q => lig(q[t.ent.key], id)); if (!r) { if (antal && !sl.length) continue; if (t.kask) continue; e.lager.tab = kop; kast('DbUpdateConcurrencyException', "The database operation was expected to affect 1 row(s), but actually affected 0 row(s); data may have been modified or deleted since entities were loaded."); } for (const R of M.rel) if (R.pr === t.ent && R.slet === 'ClientSetNull') for (const [y, q] of e.spor) if (q.ent === R.afh && q.st !== 'Deleted') { const k = R.afh.kol.find(w => w.n === R.fk); if (lig(laes(y, k, q), id)) { if (k.skygge) q.sk[k.n] = null; else y.f[k.n] = null; tab(e, q.ent).r.find(w => lig(w[q.ent.key], y.f[q.ent.key]))[k.n] = null; sqlLog.push(`UPDATE ${q1(q.ent.tabel)} SET ${kn(k)} = NULL\nWHERE ${q1(q.ent.key)} = ${sqlV(y.f[q.ent.key])};`); antal++; } } const plads = sqlLog.push(`DELETE FROM ${q1(t.ent.tabel)}\nWHERE ${q1(t.ent.key)} = ${sqlV(id)};`) - 1, boern = []; sletR(e, t.ent, id, fejl, boern); sqlLog.splice(plads, 0, ...boern); antal += 1 + boern.length; e.spor.delete(x); }
  for (const [x, t] of e.spor) { t.st = 'Unchanged'; t.alt = 0; t.venter = null; t.o = billede(e, x, t); t.navO = {}; for (const n of nav(e, t.ent)) { if (n.side === 'afh') t.navO[n.n] = x.f[n.n]; else if (x.f[n.n]?.a) (t.indl ??= {})[n.n] = [...x.f[n.n].a]; } }
  return antal;
}
function sletR(e, ent, id, fejl, boern) { const T = tab(e, ent); for (const R of e.M.rel) if (R.pr === ent) for (const q of [...tab(e, R.afh).r]) if (lig(q[R.fk], id)) { if (R.slet === 'Cascade') { sletR(e, R.afh, q[R.afh.key], fejl, boern); for (const [y, t] of e.spor) if (t.ent === R.afh && lig(y.f[R.afh.key], q[R.afh.key])) { e.spor.delete(y); boern?.push(`DELETE FROM ${q1(R.afh.tabel)}\nWHERE ${q1(R.afh.key)} = ${sqlV(q[R.afh.key])};`); } } else if (R.slet === 'SetNull') q[R.fk] = null; else fejl('FOREIGN KEY constraint failed'); } T.r = T.r.filter(q => !lig(q[ent.key], id)); }

// ----- Forespørgsler -----
class Q { constructor(ctx, ent, ops = []) { this.ctx = ctx; this.ent = ent; this.ops = ops; }
  med(op) { return new Q(this.ctx, this.ent, [...this.ops, op]); }
  hent(slut) { return udfoer(this, slut); } }
class DbSet extends Q { constructor(o, n) { const e = ef(o); super(o, e.M.ent[n] || kast('InvalidOperationException', `Cannot create a DbSet for '${n}' because this type is not included in the model for the context.`)); } }
const QOPS = new Set(['Where', 'Select', 'OrderBy', 'OrderByDescending', 'ThenBy', 'ThenByDescending', 'Take', 'Skip', 'Distinct', 'GroupBy', 'SelectMany']);
const SLUT = new Set(['ToList', 'ToArray', 'First', 'FirstOrDefault', 'Single', 'SingleOrDefault', 'Any', 'All', 'Count', 'Sum', 'Average', 'Min', 'Max', 'ToDictionary', 'Contains', 'ToHashSet', 'Last', 'LastOrDefault']);
function qM(q, n, s, l) {
  if (QOPS.has(n)) { if (/^Then/.test(n) && !/By/.test(q.ops[q.ops.length - 1]?.n || '')) ukendt(q, n, l); return B(f => { if (typeof f === 'function' && !f.ast && n !== 'Take' && n !== 'Skip') f.ast = { p: [{ n: 'x' }], v: { k: 'ukendt' } }; return q.med({ n, f }); }); }
  if (n === 'Include' || n === 'ThenInclude') return B(f => { const v = typeof f === 'string' ? { n: f } : f.ast.v; let nv = v, efter = []; while (nv.k === 'kald') { efter.push(nv); nv = nv.a.a; } const i = [...q.ops].reverse().find(o => o.n === 'Include'); if (n === 'ThenInclude' && !i) ukendt(q, n, l); const fra = n === 'Include' ? q.ent : i.ent; const N = nav(ef(q.ctx), fra).find(x => x.n === nv.n) || kast('InvalidOperationException', `The expression '${nv.n}' is invalid inside an 'Include' operation, since it does not represent a property access: 't => t.MyProperty'.`); const til = N.side === 'afh' ? N.r.pr : N.r.afh; return q.med({ n: 'Include', sti: [...(n === 'Include' ? [] : i.sti), nv.n], ent: til, N }); });
  if (n === 'AsNoTracking' || n === 'AsTracking') return B(() => q.med({ n })); if (n === 'AsSplitQuery' || n === 'AsQueryable') return B(() => q); if (n === 'IgnoreQueryFilters') return B(() => q.med({ n }));
  if (n === 'AsEnumerable') return B(() => new L(q.hent(), 'seq', { n: q.ent.navn, a: [] })); if (n === 'ToQueryString') return B(() => sqlFor(q));
  if (q instanceof DbSet) {
    const e = ef(q.ctx), flere = (f) => B((...x) => { (x.length === 1 && x[0] instanceof L ? x[0].a : x).forEach(f); }), rigtig = x => { if (x instanceof Obj && x.c !== q.ent.c && !erA(x.c, q.ent.navn)) komp('CS1503', `Argument 1: cannot convert from '${tnavn(x)}' to '${q.ent.navn}'`, l); return x; };
    const M = { Add: B(x => { nyRod(e, rigtig(x), 'Added'); }), AddAsync: B(x => { nyRod(e, rigtig(x), 'Added'); return new Task(null); }), AddRange: flere(x => nyRod(e, rigtig(x), 'Added')), AddRangeAsync: B((...x) => { (x[0] instanceof L ? x[0].a : x).forEach(y => nyRod(e, rigtig(y), 'Added')); return new Task(); }), Update: B(x => { nyRod(e, rigtig(x), 'Modified'); }), Remove: B(x => { fjern(e, rigtig(x)); }), RemoveRange: B((...x) => { (x.length === 1 && !(x[0] instanceof Obj) ? [...arr(x[0])] : x).forEach(y => fjern(e, rigtig(y))); }), Attach: B(x => { spor(e, x, 'Unchanged'); }),
      Find: B(id => { for (const [x, t] of e.spor) if (t.ent === q.ent && lig(x.f[q.ent.key], id) && t.st !== 'Deleted') return x; return q.med({ n: 'Where', id }).hent({ n: 'FirstOrDefault' })[0] ?? null; }) };
    M.FindAsync = B(id => new Task(M.Find(id))); if (Object.hasOwn(M, n)) return M[n];
  }
  const asyn = n.endsWith('Async'), g = asyn ? n.slice(0, -5) : n;
  const slut = asyn && !SLUT.has(g) && !/^Execute/.test(g) ? null : g;
  if (slut === 'ExecuteDelete' || slut === 'ExecuteUpdate') return B(f => { const r = masse(q, slut, f); return asyn ? new Task(r) : r; });
  if (slut && SLUT.has(slut)) return B((...a) => { a = a.filter(x => x !== undefined); let qq = q; const f = a[0]; if (typeof f === 'function' && ['First', 'FirstOrDefault', 'Single', 'SingleOrDefault', 'Any', 'Count', 'Last', 'LastOrDefault'].includes(slut)) { qq = q.med({ n: 'Where', f }); a = []; } const r0 = new L(qq.hent({ n: slut, f: a[0] }), 'seq', qq.ops.some(o => o.n === 'Select' || o.n === 'GroupBy') ? null : { n: q.ent.navn, a: [] }); if ((slut === 'Max' || slut === 'Min' || slut === 'Average') && !r0.a.length) TOM(); const r = LINQ[slut](r0, ...a); return asyn ? new Task(r) : r; });
}
// Et "vindue" ind i databasen: objekter, hvor alle navigationer slår op i tabellerne.
function vindue(e) {
  const m = new Map();
  const vis = (ent, r) => { if (!r) return null; if (m.has(r)) return m.get(r); const x = new Obj(ent.c); x.raek = r; x.ent = ent; x.prim = {}; m.set(r, x); for (const k of ent.kol) if (!k.skygge) x.f[k.n] = r[k.n]; for (const n of nav(e, ent)) Object.defineProperty(x.f, n.n, { enumerable: true, get: () => n.side === 'afh' ? vis(n.r.pr, tab(e, n.r.pr).r.find(q => lig(q[n.r.pr.key], r[n.r.fk])) || null) : n.r.saEn ? vis(n.r.afh, tab(e, n.r.afh).r.find(q => lig(q[n.r.fk], r[ent.key]))) : new L(tab(e, n.r.afh).r.filter(q => lig(q[n.r.fk], r[ent.key])).map(q => vis(n.r.afh, q)), 'list', { n: n.r.afh.navn, a: [] }) }); return x; };
  return vis;
}
function udfoer(q, slut) {
  const e = ef(q.ctx); const T = tab(e, q.ent); sqlLog.push(sqlFor(q, slut));
  const vis = vindue(e); let v = new L(T.r.map(r => vis(q.ent, r)));
  const n0 = nu; if (q.ent.filter && !q.ops.some(o => o.n === 'IgnoreQueryFilters')) v = LINQ.Where(v, q.ent.filter);
  let foelg = !q.ops.some(o => o.n === 'AsNoTracking'); const inc = q.ops.filter(o => o.n === 'Include').map(o => o.sti);
  for (const o of q.ops) if ('id' in o) v = new L(v.a.filter(x => lig(x.f[q.ent.key], o.id))); else if (QOPS.has(o.n)) v = LINQ[o.n](v, o.f);
  nu = n0;
  if (['Count', 'Any', 'Sum', 'Average', 'Min', 'Max', 'All'].includes(slut?.n)) return v.a;
  if (/^First|^Single$|^SingleOr/.test(slut?.n || '')) v = new L(v.a.slice(0, slut.n[0] === 'F' ? 1 : 2));
  if (slut?.n && /^Single/.test(slut.n) && v.a.length > 1) return v.a;
  const lok = new Map();
  const lav = (x, stier) => { // rækker -> sporede objekter
    if (x instanceof L) { const r = new L(x.a.map(y => lav(y, stier)), x.slags, x.t); if (x.Key !== undefined) r.Key = x.Key; return r; }
    if (x instanceof Obj && x.c.anon && !x.kv) { for (const k in x.f) x.f[k] = lav(x.f[k], []); return x; }
    if (!(x instanceof Obj) ) return x; if (!x.raek) { for (const k in x.f) if (x.f[k]?.raek) x.f[k] = lav(x.f[k], []); return x; }
    const ent = x.ent, id = x.raek[ent.key]; let y = null, t = null;
    if (foelg) { for (const [z, q2] of e.spor) if (q2.ent === ent && lig(z.f[ent.key], id)) { y = z; t = q2; } } else y = lok.get(x.raek);
    if (!y) {
      y = new Obj(ent.c); y.prim = {}; if (ent.c.prim) { const g = {}; ent.c.prim.forEach(p => g[p.n] = { v: x.raek[p.n] ?? x.raek[p.n[0].toUpperCase() + p.n.slice(1)] ?? null, t: p.t }); y.prim[ent.c.navn] = g; }
      const g = scope(ent.c.glob, { c: ent.c }); for (let c = ent.c; c; c = c.far) for (const f of c.felter) if (!f.m.has('static')) y.f[f.n] = f.init ? tving(ev(f.init, g, f.t), f.t) : standard(f.t);
      for (const k of ent.kol) if (!k.skygge) y.f[k.n] = x.raek[k.n];
      if (foelg) { t = { ent, sk: {}, st: 'Unchanged', navO: {} }; for (const k of ent.kol) if (k.skygge) t.sk[k.n] = x.raek[k.n]; t.o = { ...x.raek }; e.spor.set(y, t);
        for (const n of nav(e, ent)) for (const [z, tz] of e.spor) if (z !== y) { if (n.side === 'afh' && tz.ent === n.r.pr && lig(z.f[n.r.pr.key], x.raek[n.r.fk])) { y.f[n.n] = z; t.navO[n.n] = z; } if (n.side === 'pr' && tz.ent === n.r.afh && lig(tz.o[n.r.fk], id)) { if (n.r.saEn) y.f[n.n] = z; else { y.f[n.n] ??= new L([], 'list', { n: n.r.afh.navn, a: [] }); y.f[n.n].a.push(z); } if (n.r.ref) { z.f[n.r.ref] = y; (tz.navO ??= {})[n.r.ref] = y; } }
          if (n.side === 'afh' && n.r.saml && tz.ent === n.r.pr && lig(z.f[n.r.pr.key], x.raek[n.r.fk])) { if (n.r.saEn) z.f[n.r.saml] = y; else { z.f[n.r.saml] ??= new L([], 'list', { n: ent.navn, a: [] }); if (!z.f[n.r.saml].a.includes(y)) z.f[n.r.saml].a.push(y); } } }
        for (const R of e.M.rel) if (R.afh === ent && !R.ref && R.saml) for (const [z, tz] of e.spor) if (tz.ent === R.pr && lig(z.f[R.pr.key], x.raek[R.fk]) && !R.saEn) { z.f[R.saml] ??= new L([], 'list', { n: ent.navn, a: [] }); if (!z.f[R.saml].a.includes(y)) z.f[R.saml].a.push(y); }
      } else lok.set(x.raek, y);
    }
    const hoved = {}; for (const s of stier) (hoved[s[0]] ??= []).push(s.slice(1));
    for (const h in hoved) { const under = hoved[h].filter(s => s.length), r = x.f[h], N = nav(e, ent).find(n => n.n === h); if (r instanceof L) { const a = r.a.map(z => lav(z, under)); if (!foelg || !y.f[h]) y.f[h] = new L([], 'list', r.t); for (const z of a) { if (!y.f[h].a.includes(z)) y.f[h].a.push(z); if (N.r.ref) z.f[N.r.ref] = y; } if (t) (t.indl ??= {})[h] = [...y.f[h].a]; } else { y.f[h] = lav(r, under); if (t) t.navO[h] = y.f[h]; } }
    return y;
  };
  return v.a.map(x => lav(x, inc));
}
function masse(q, n, f) {
  const e = ef(q.ctx), vis = vindue(e); let v = new L(tab(e, q.ent).r.map(r => vis(q.ent, r))); const S = lavSql(q); for (const o of q.ops) if (o.n === 'Where') v = LINQ.Where(v, o.f); const wh = S.where.length ? `\nWHERE ${S.where.join(' AND ')}` : '';
  if (n === 'ExecuteDelete') { sqlLog.push(`DELETE FROM ${q1(q.ent.tabel)} AS ${q1(S.a)}${wh};`); const fejl = m => kast('SqliteException', `SQLite Error 19: '${m}'.`); v.a.forEach(x => sletR(e, q.ent, x.raek[q.ent.key], fejl)); return v.a.length; }
  const saet = [], b = { api: { SetProperty: (p, w) => { saet.push([p, w]); return b; } } }; f(b);
  sqlLog.push(`UPDATE ${q1(q.ent.tabel)} AS ${q1(S.a)}\nSET ${saet.map(([p, w]) => `${q1(p.ast.v.n)} = ${typeof w === 'function' ? S.tr(w.ast.v, { [w.ast.p[0].n]: S.rod }, w.s) : sqlV(w)}`).join(', ')}${wh};`);
  const ny = v.a.map(x => saet.map(([p, w]) => [p.ast.v.n, tving(typeof w === 'function' ? w(x) : w, q.ent.kol.find(k => k.n === p.ast.v.n).t)])); v.a.forEach((x, i) => ny[i].forEach(([k, w]) => { x.raek[k] = w; })); return v.a.length;
}
// ----- LINQ -> SQL -----
function lavSql(q) {
  const e = ef(q.ctx), S = { where: [], order: [], join: [], sel: null, having: [], a: q.ent.tabel[0].toLowerCase() }, brugt = {};
  const alias = ent => { const b = ent.tabel[0].toLowerCase(), n = brugt[b] = (brugt[b] ?? -1) + 1; return n ? b + (n - 1) : b; };
  S.a = alias(q.ent); S.rod = { ent: q.ent, a: S.a };
  const kan = () => kast('InvalidOperationException', `The LINQ expression 'DbSet<${q.ent.navn}>()' could not be translated. Additional information: Translation of a method failed. Either rewrite the query in a form that can be translated, or switch to client evaluation explicitly by inserting a call to 'AsEnumerable', 'AsAsyncEnumerable', 'ToList', or 'ToListAsync'.`);
  const bruger = (x, P) => { if (!x || typeof x !== 'object') return false; if (Array.isArray(x)) return x.some(y => bruger(y, P)); if (x.k === 'id' && x.n in P) return true; return Object.entries(x).some(([k, y]) => k !== 'l' && k !== 't' && typeof y === 'object' && !(y instanceof D) && bruger(y, P)); };
  const jn = {};
  const sted = (x, P) => { // hvilken tabel peger udtrykket på?
    if (x.k === 'id') return P[x.n]; if (x.k === 'par') return sted(x.v, P);
    if (x.k === 'med') { const p = sted(x.a, P); if (!p) return null; if (p.ent) { const N = nav(e, p.ent).find(n => n.n === x.n); if (N) { if (N.side === 'afh') { const nk = p.a + '.' + x.n; if (!jn[nk]) { const a = alias(N.r.pr); jn[nk] = { ent: N.r.pr, a }; (p.join || S.join).push(`${N.r.krav ? 'INNER' : 'LEFT'} JOIN ${q1(N.r.pr.tabel)} AS ${q1(a)} ON ${q1(p.a)}.${q1(N.r.fk)} = ${q1(a)}.${q1(N.r.pr.key)}`); } return jn[nk]; } return { saml: N, p }; } } if (p.f && p.f[x.n]) return p.f[x.n]; if (p.gr && x.n === 'Key') return p.noegle; if (p.f || p.gr) return null; } return null;
  };
  const under = (p, op, arg, P, s) => { // delforespørgsel på en samling
    const ent = p.saml.r.afh, a = alias(ent), j = [], R = { ent, a, join: j }, w = [`${q1(p.p.a)}.${q1(p.p.ent.key)} = ${q1(a)}.${q1(p.saml.r.fk)}`, ...(p.w || []).map(f => tr(f.v, { ...P, [f.p[0].n]: R }, s))];
    const inde = arg ? tr(arg.v, { ...P, [arg.p[0].n]: R }, s) : null; if (inde && (op === 'Any' || op === 'Count')) w.push(inde); if (op === 'All') w.push(`NOT (${inde})`);
    const krop = `FROM ${q1(ent.tabel)} AS ${q1(a)}${j.map(x => ' ' + x).join('')} WHERE ${w.join(' AND ')}`;
    return op === 'Any' ? `EXISTS (SELECT 1 ${krop})` : op === 'All' ? `NOT EXISTS (SELECT 1 ${krop})` : `(SELECT ${agg(op, inde)} ${krop})`;
  };
  const agg = (op, i) => op === 'Count' ? 'COUNT(*)' : op === 'Sum' ? `COALESCE(SUM(${i}), 0)` : op === 'Average' ? `AVG(${i})` : `${op.toUpperCase()}(${i})`;
  const LAG = { '||': 1, '&&': 2 };
  const tr = (x, P, s, o0 = 0) => {
    if (x.k === 'par') return tr(x.v, P, s, o0);
    if (!bruger(x, P)) { if (x.k === 'konst') return sqlV(x.v); if (x.k === 'id') { const v = findVar(s, x.n); return v && v.v === null ? 'NULL' : '@' + x.n; } if (x.k === 'med') return ev(x, s) instanceof En ? sqlV(ev(x, s)) : '@' + x.n; if (x.k === 'neg') return sqlV(ev(x, s)); return sqlV(ev(x, s)); }
    switch (x.k) {
      case 'id': { const p = P[x.n]; if (p.sql) return p.sql; if (p.ent) return `${q1(p.a)}.${q1(p.ent.key)}`; return kan(); }
      case 'med': {
        const st = sted(x, P); if (st?.sql) return st.sql; if (st?.ent) return `${q1(st.a)}.${q1(st.ent.key)}`;
        const p = sted(x.a, P); if (p?.saml && x.n === 'Count') return under(p, 'Count', null, P, s);
        if (p?.ent) { const k = p.ent.kol.find(k => k.n === x.n); if (k) return `${q1(p.a)}.${kn(k)}`; return kan(); }
        if (x.n === 'Length') return `length(${tr(x.a, P, s)})`; if (x.n === 'Value') return tr(x.a, P, s); if (x.n === 'HasValue') return `${tr(x.a, P, s)} IS NOT NULL`; return kan();
      }
      case 'bin': {
        const nul = y => y.k === 'konst' && y.v === null || (!bruger(y, P) && ev(y, s) === null);
        if ((x.o === '==' || x.o === '!=') && (nul(x.a) || nul(x.b))) return `${tr(nul(x.a) ? x.b : x.a, P, s)} IS ${x.o === '!=' ? 'NOT ' : ''}NULL`;
        const l = LAG[x.o] || 3, r = `${tr(x.a, P, s, l)} ${{ '&&': 'AND', '||': 'OR', '==': '=', '!=': '<>' }[x.o] || x.o} ${tr(x.b, P, s, l)}`; return l < o0 && l < 3 ? `(${r})` : o0 === 3 && '+-'.includes(x.o) ? `(${r})` : r;
      }
      case 'ikke': { const i = tr(x.a, P, s); return i.startsWith('EXISTS') ? 'NOT ' + i : x.a.k === 'par' || x.a.k === 'bin' || x.a.k === 'kald' ? `NOT (${i})` : `NOT ${i}`; }
      case 'tern': return `CASE WHEN ${tr(x.c, P, s)} THEN ${tr(x.a, P, s)} ELSE ${tr(x.b, P, s)} END`;
      case 'coal': return `COALESCE(${tr(x.a, P, s)}, ${tr(x.b, P, s)})`; case 'cast': return tr(x.a, P, s, o0);
      case 'maaske': return tr({ ...x.i, a: x.a }, P, s);
      case 'inter': return x.d.filter(d => d !== '').map(d => typeof d === 'string' ? sqlV(d) : tr(d.v, P, s)).join(' || ');
      case 'kald': {
        if (x.a.k !== 'med') return kan(); const n = x.a.n, a = x.args; let p = sted(x.a.a, P); const w = []; let kilde = x.a.a; while (!p?.saml && kilde.k === 'kald' && kilde.a.k === 'med' && kilde.a.n === 'Where') { w.push(kilde.args[0]); kilde = kilde.a.a; p = sted(kilde, P); }
        let fra = x.a.a; if (p?.saml && !w.length && fra.k === 'kald' && ['Select', 'ToList'].includes(fra.a.n)) p = sted(fra.a.a, P);
        if (p?.saml && ['Count', 'Any', 'All', 'Sum', 'Average', 'Min', 'Max'].includes(n)) return under({ ...p, w }, n, a[0], P, s);
        if (p?.gr && ['Count', 'Sum', 'Average', 'Min', 'Max'].includes(n)) return n === 'Count' && a[0] ? `COUNT(CASE WHEN ${tr(a[0].v, { ...P, [a[0].p[0].n]: S.rod }, s)} THEN 1 END)` : agg(n, a[0] && tr(a[0].v, { ...P, [a[0].p[0].n]: p.gr }, s));
        if (!bruger(x.a.a, P)) { const v = ev(x.a.a, s); if (v instanceof L && n === 'Contains') return `${tr(a[0], P, s)} IN (${v.a.map(sqlV).join(', ')})`; return kan(); }
        const i = tr(x.a.a, P, s), k = a[0] && !bruger(a[0], P) ? ev(a[0], s) : null;
        if (n === 'Contains') return `instr(${i}, ${tr(a[0], P, s)}) > 0`; if (n === 'StartsWith') return k !== null && a[0].k === 'konst' ? `${i} LIKE ${sqlV(k + '%')}` : `${i} LIKE ${tr(a[0], P, s)}`; if (n === 'EndsWith') return `${i} LIKE ${sqlV('%' + (k ?? ''))}`;
        const F = { ToUpper: 'upper', ToLower: 'lower', Trim: 'trim' }[n]; if (F) return `${F}(${i})`; if (n === 'ToString') return `CAST(${i} AS TEXT)`; return kan();
      }
    }
    return kan();
  };
  S.tr = tr;
  const pf = o => { if (!o.f.ast.v || o.f.ast.v.k === 'ukendt') kan(); return { [o.f.ast.p[0].n]: S.nu }; };
  const proj = (v, P, s) => { // et Select-udtryk -> kolonner
    if (v.k === 'par') return proj(v.v, P, s);
    if (v.k === 'anon' || v.k === 'new') { const f = {}, kol = []; const felter = v.k === 'anon' ? v.f : [...v.args.map((a, i) => ({ n: a.n && a.k !== 'navngivet' ? a.n : (kl[v.t?.n]?.prim?.[i]?.n || 'P' + i), v: a.k === 'navngivet' ? a.v : a })), ...(v.init || [])]; for (const x of felter) { const st = sted(x.v, P); if (st?.ent) { f[x.n] = st; kol.push(...st.ent.kol.map(k => `${q1(st.a)}.${kn(k)}`)); continue; } const sam = samling(x.v, P, s); if (sam) { kol.push(...sam); continue; } let c = tr(x.v, P, s); f[x.n] = { sql: c }; kol.push(c.endsWith('.' + q1(x.n)) ? c : `${c} AS ${q1(x.n)}`); } S.nu = { f }; S.sel = kol; return; }
    const st = sted(v, P); if (st?.ent) { S.nu = st; S.sel = st.ent.kol.map(k => `${q1(st.a)}.${kn(k)}`); return; } const sam = samling(v, P, s); if (sam) { S.sel = sam; S.nu = {}; return; } const c = tr(v, P, s); S.nu = { sql: c }; S.sel = [c];
  };
  const samling = (v, P, s) => { let x = v, sel = null; const w = []; while (x.k === 'kald' && x.a.k === 'med' && ['ToList', 'Select', 'Where', 'OrderBy', 'OrderByDescending', 'ToArray', 'Take'].includes(x.a.n)) { if (x.a.n === 'Select') sel = x.args[0]; if (x.a.n === 'Where') w.push(x.args[0]); x = x.a.a; } const p = sted(x, P); if (!p?.saml) return null; const ent = p.saml.r.afh, a = alias(ent), R = { ent, a }; S.join.push(`LEFT JOIN ${q1(ent.tabel)} AS ${q1(a)} ON ${q1(p.p.a)}.${q1(p.p.ent.key)} = ${q1(a)}.${q1(p.saml.r.fk)}${w.map(f => ' AND ' + tr(f.v, { ...P, [f.p[0].n]: R }, s)).join('')}`); (S.sene ??= new Set()).add(S.join.at(-1)); if (!sel) return ent.kol.map(k => `${q1(a)}.${kn(k)}`); const P2 = { ...P, [sel.p[0].n]: R }; return sel.v.k === 'anon' ? sel.v.f.map(f => tr(f.v, P2, s)) : [tr(sel.v, P2, s)]; };
  S.nu = S.rod;
  if (q.ent.filter && !q.ops.some(o => o.n === 'IgnoreQueryFilters')) S.where.push(tr(q.ent.filter.ast.v, { [q.ent.filter.ast.p[0].n]: S.rod }, q.ent.filter.s, 2));
  for (const o of q.ops) switch (o.n) {
    case 'Where': if ('id' in o) S.where.push(`${q1(S.a)}.${q1(q.ent.key)} = ${sqlV(o.id)}`); else (S.nu.gr || S.gruppe ? S.having : S.where).push(tr(o.f.ast.v, pf(o), o.f.s, 2)); break;
    case 'OrderBy': case 'OrderByDescending': S.order = []; // falder igennem
    case 'ThenBy': case 'ThenByDescending': S.order.push(tr(o.f.ast.v, pf(o), o.f.s) + (o.n.endsWith('Descending') ? ' DESC' : '')); break;
    case 'Take': S.limit = o.f; break; case 'Skip': S.offset = o.f; break; case 'Distinct': S.distinct = 1; break;
    case 'GroupBy': { const P = pf(o), k = o.f.ast.v, gr = S.nu; if (k.k === 'anon') { const f = {}; k.f.forEach(x => f[x.n] = { sql: tr(x.v, P, o.f.s) }); S.gruppe = Object.values(f).map(x => x.sql); S.nu = { gr, noegle: { f } }; } else { const c = tr(k, P, o.f.s); S.gruppe = [c]; S.nu = { gr, noegle: { sql: c } }; } break; }
    case 'Select': proj(o.f.ast.v, pf(o), o.f.s); break;
    case 'SelectMany': { const p = sted(o.f.ast.v, pf(o)); if (!p?.saml) kan(); const a = alias(p.saml.r.afh); S.join.push(`INNER JOIN ${q1(p.saml.r.afh.tabel)} AS ${q1(a)} ON ${q1(p.p.a)}.${q1(p.p.ent.key)} = ${q1(a)}.${q1(p.saml.r.fk)}`); S.nu = { ent: p.saml.r.afh, a }; S.sel = p.saml.r.afh.kol.map(k => `${q1(a)}.${kn(k)}`); break; }
  }
  S.agg = agg; S.pfS = () => S.nu; return S;
}
function sqlFor(q, slut) {
  const S = lavSql(q), n = slut?.n; let sel = S.sel || q.ent.kol.map(k => `${q1(S.a)}.${kn(k)}`); const krop0 = () => { let r = `\nFROM ${q1(q.ent.tabel)} AS ${q1(S.a)}` + S.join.map(j => '\n' + j).join('') + (S.where.length ? `\nWHERE ${S.where.join(' AND ')}` : '') + (S.gruppe ? `\nGROUP BY ${S.gruppe.join(', ')}` : '') + (S.having.length ? `\nHAVING ${S.having.join(' AND ')}` : ''); return r; };
  if (n === 'Any' || n === 'All') { if (n === 'All') { const f = slut.f; S.where.push(`NOT (${S.tr(f.ast.v, { [f.ast.p[0].n]: S.nu }, f.s)})`); } return `SELECT ${n === 'All' ? 'NOT ' : ''}EXISTS (\n    SELECT 1${krop0().replace(/\n/g, '\n    ')});`; }
  if (['Count', 'Sum', 'Average', 'Min', 'Max'].includes(n)) { const i = slut.f ? S.tr(slut.f.ast.v, { [slut.f.ast.p[0].n]: S.nu }, slut.f.s) : S.nu.sql; if (S.limit !== undefined || S.gruppe) return `SELECT ${S.agg(n, i)}\nFROM (\n    SELECT 1${krop0().replace(/\n/g, '\n    ')}${S.limit !== undefined ? '\n    LIMIT ' + S.limit : ''}\n);`; return `SELECT ${S.agg(n, i)}${krop0()};`; }
  if (!S.sel) { const al = { '': S.rod }, set = new Set(); for (const o of q.ops) if (o.n === 'Include') { const k = o.sti.join('.'); if (set.has(k)) continue; set.add(k); const fra = al[o.sti.slice(0, -1).join('.')], N = o.N, ent = o.ent; let a = ent.tabel[0].toLowerCase(), i = 0; const opt = () => Object.values(al).some(x => x.a === a) || S.join.some(j => j.includes(`AS "${a}"`)); while (opt()) a = ent.tabel[0].toLowerCase() + i++; al[k] = { ent, a }; S.join.push(N.side === 'afh' ? `${N.r.krav && !fra.lj ? 'INNER' : 'LEFT'} JOIN ${q1(ent.tabel)} AS ${q1(a)} ON ${q1(fra.a)}.${q1(N.r.fk)} = ${q1(a)}.${q1(ent.key)}` : `LEFT JOIN ${q1(ent.tabel)} AS ${q1(a)} ON ${q1(fra.a)}.${q1(fra.ent.key)} = ${q1(a)}.${q1(N.r.fk)}`); if (N.side !== 'afh' || S.sene) (S.sene ??= new Set()).add(S.join.at(-1)); al[k].lj = N.side !== 'afh'; sel = [...sel, ...ent.kol.map(c => `${q1(a)}.${kn(c)}`)]; } }
  const lim = /^First|^Last/.test(n || '') ? 1 : /^Single/.test(n || '') ? 2 : S.limit;
  const sene = S.join.filter(j => S.sene?.has(j));
  if ((lim !== undefined || S.offset !== undefined) && sene.length && !S.gruppe && !S.distinct) { // EF Core begrænser rækkerne FØR en samling kobles på
    const ydre = q1(S.a + '0'), om = t => t.replaceAll(q1(S.a) + '.', ydre + '.'); S.join = S.join.filter(j => !S.sene.has(j));
    const indre = `SELECT ${q.ent.kol.map(k => `${q1(S.a)}.${kn(k)}`).join(', ')}${krop0()}${S.order.length ? `\nORDER BY ${S.order.join(', ')}` : ''}\nLIMIT ${lim ?? -1}${S.offset !== undefined ? ` OFFSET ${S.offset}` : ''}`;
    return `SELECT ${sel.map(om).join(', ')}\nFROM (\n    ${indre.replace(/\n/g, '\n    ')}\n) AS ${ydre}\n${sene.map(om).join('\n')}\nORDER BY ${[...S.order.map(om), `${ydre}.${q1(q.ent.key)}`].join(', ')};`;
  }
  return `SELECT ${S.distinct ? 'DISTINCT ' : ''}${sel.join(', ')}${krop0()}${S.order.length ? `\nORDER BY ${S.order.join(', ')}` : ''}${lim !== undefined ? `\nLIMIT ${lim}` : S.offset !== undefined ? '\nLIMIT -1' : ''}${S.offset !== undefined ? ` OFFSET ${S.offset}` : ''};`;
}

// ===== Kør =====
const dybt = (a, b) => { if (a instanceof L && b instanceof L) return a.a.length === b.a.length && a.a.every((x, i) => dybt(x, b.a[i])); if (a instanceof Dict && b instanceof Dict) return a.m.size === b.m.size && [...a.m].every(([k, v]) => b.m.has(k) && dybt(v[1], b.m.get(k)[1])); if (typeof a === 'boolean' || typeof b === 'boolean') return a === b; if (tal(a) !== null && tal(b) !== null) return Math.abs(tal(a) - tal(b)) < 1e-9; return lig(a, b); };
const vis = v => v === undefined ? 'void' : v === null ? 'null' : typeof v === 'string' ? JSON.stringify(v) : typeof v === 'boolean' ? String(v) : v instanceof Ch ? `'${v.v}'` : v instanceof L ? '[' + v.a.map(vis).join(', ') + ']' : v instanceof Dict ? '{ ' + [...v.m.values()].map(([k, w]) => `${vis(k)}: ${vis(w)}`).join(', ') + ' }' : v instanceof D && v.k === 'decimal' ? fmt(v) + 'm' : fmt(v);
function koerProgram({ kode, foer, prep, test }, udskriv) {
  grundKl(); STAT = lavStat(); ud = udskriv; sqlLog = []; api = lavApi(); lagre = {}; kaldDybde = 0; nu = 0;
  const glob = scope(null, { top: 1 }), r = { sql: [], fejl: null };
  const fejlAf = e => { if (e.comp) return { tekst: e.message, linje: e.l || null, comp: 1 }; if (e instanceof Kast) { const i = e.o.f.InnerException; return { tekst: `Unhandled exception. ${exNavn(e.o.c)}: ${e.o.f.Message}${i ? `\n ---> ${exNavn(i.c)}: ${i.f.Message}` : ''}`, linje: e.l || nu }; } if (e.stak || e instanceof RangeError) return { tekst: 'Stack overflow. Metoden kalder sig selv uden at stoppe.', linje: nu }; return { tekst: e.message, linje: nu }; };
  const saet = t => { const p = new Parser(tokens(t)).fil(); erklaer(p.typer, glob); return p.st; };
  try { if (foer) { ud = { skriv() {} }; const f = new Parser(tokens(foer)).fil(), k = new Parser(tokens(kode)).fil(); erklaer([...f.typer, ...k.typer], glob); koerAlle(f.st, glob); sqlLog.length = 0; nu = 0; ud = udskriv; koerTop(k.st, glob); } else koerTop(saet(kode), glob); }
  catch (e) { r.fejl = fejlAf(e); if (!r.fejl.comp) { r.sql = [...sqlLog]; r.kald = [...api.log]; } return r; }
  r.sql = [...sqlLog]; r.kald = [...api.log]; if (!test) return r; ud = { skriv() {} };
  let pf = null; if (prep) try { koerAlle(saet(prep), glob); } catch (e) { pf = fejlAf(e).tekst; }
  r.test = test.map(t => { if (pf) return { ...t, ok: false, fejl: true, fik: pf }; try { const u = q => { const p = new Parser(tokens(q)); return ev(p.udtryk(), scope(glob)); }; const v = u(t.udtryk); return { ...t, ok: dybt(v, u(t.svar)), fik: vis(v) }; } catch (e) { return { ...t, ok: false, fejl: true, fik: fejlAf(e).tekst }; } });
  return r;
}
const koerTop = (st, glob) => { koerAlle(st, glob); };
return { koerProgram };
})();
