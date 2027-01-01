// Skaktræk skrevet til mennesker.
export const NAVN = { N: 'Springer', B: 'Løber', R: 'Tårn', Q: 'Dronning', K: 'Konge', P: 'Bonde' };
export const medOrd = t => {
  const felt = /([a-h][1-8])(=([QRBN]))?[+#]?$/.exec(t);
  return (t.startsWith('O-O-O') ? 'Lang rokade' : t.startsWith('O-O') ? 'Kort rokade' : `${NAVN[t[0]] || 'Bonde'} ${t.includes('x') ? 'slår på' : 'til'} ${felt[1]}${felt[3] ? ' og bliver til ' + NAVN[felt[3]].toLowerCase() : ''}`) + (t.endsWith('+') ? ' med skak' : t.endsWith('#') ? ', skakmat' : '');
};
export const brikIkon = (type, hvid) => `<svg aria-hidden="true"><use href="#b${hvid ? 'h' : 's'}${type}"/></svg>`;
const kort = (t, hvid) => NAVN[t[0]] ? brikIkon(t[0], hvid) + t.slice(1) : t;
// Trækkene i par, hvid og sort. Med knapper kan man trykke på et træk.
export const traekliste = (san, knapper = true) => { let ud = ''; for (let j = 0; j < san.length; j += 2) ud += `<li>${[j, j + 1].map(k => san[k] ? `<${knapper ? 'button' : 'span'} data-n="${k + 1}" ${knapper ? `aria-label="${medOrd(san[k])}"` : ''}>${kort(san[k], k % 2 === 0)}</${knapper ? 'button' : 'span'}>` : '').join('')}</li>`; return ud; };
