// Kodeeditoren (CodeMirror). cm er den åbne editor, eller null.
import { $ } from './ui.js';
import { SPROG } from './sprog.js';

export let cm = null;
export const lukEditor = () => { cm = null; };
export function editor(el, sprog, tekst, ved) {
  cm = CodeMirror(el, { value: tekst, mode: SPROG[sprog][1], lineNumbers: true, indentUnit: sprog === 'py' || sprog === 'cs' ? 4 : 2, matchBrackets: true, autoCloseBrackets: true, lineWrapping: innerWidth < 861, inputStyle: 'contenteditable',
    indentWithTabs: false, extraKeys: { Tab: c => c.somethingSelected() ? c.indentSelection('add') : c.execCommand('insertSoftTab'), 'Shift-Tab': 'indentLess', 'Ctrl-Enter': () => $('#koer').click(), 'Cmd-Enter': () => $('#koer').click(), 'Shift-Enter': () => $('#aflever')?.click(), Esc: c => c.getInputField().blur() } });
  cm.getInputField().setAttribute('aria-label', 'Kodeeditor');
  cm.on('change', () => ved(cm.getValue()));
  setTimeout(() => cm.refresh(), 50); document.fonts?.ready.then(() => cm?.refresh());
}
export const markFejl = f => { cm.eachLine(l => { cm.removeLineClass(l, 'background', 'fejllinje'); }); if (f?.linje && f.linje <= cm.lineCount()) cm.addLineClass(f.linje - 1, 'background', 'fejllinje'); };
