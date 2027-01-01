// Lille markdown (escaper altid først).
import { esc } from './ui.js';

export function md(s) {
  const kode = [];
  s = s.replace(/```\w*\n([\s\S]*?)(```|$)/g, (_, k) => `\n\u0001${kode.push(k.replace(/\n$/, '')) - 1}\u0001\n`);
  const inl = t => { const c = []; return esc(t.replace(/`([^`]+)`/g, (_, k) => `\u0002${c.push(k) - 1}\u0002`)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>').replace(/\u0002(\d+)\u0002/g, (_, i) => `<code>${esc(c[i])}</code>`); };
  let ud = '', liste = '', afs = [];
  const luk = () => { if (afs.length) ud += `<p>${inl(afs.join(' '))}</p>`; afs = []; };
  const lukL = () => { if (liste) ud += `</${liste}>`; liste = ''; };
  for (const l of s.split('\n')) {
    let m;
    if (m = /^\u0001(\d+)\u0001$/.exec(l)) { luk(); lukL(); ud += `<pre><code>${esc(kode[m[1]])}</code></pre>`; }
    else if (m = /^\s*(-|\d+\.) (.*)/.exec(l)) { luk(); const t = m[1] === '-' ? 'ul' : 'ol'; if (liste !== t) { lukL(); liste = t; ud += `<${t}>`; } ud += `<li>${inl(m[2])}</li>`; }
    else if (m = /^#+ (.*)/.exec(l)) { luk(); lukL(); ud += `<p><b>${inl(m[1])}</b></p>`; }
    else if (!l.trim()) { luk(); lukL(); } else { lukL(); afs.push(l); }
  }
  luk(); lukL(); return ud;
}
