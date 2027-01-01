// Små hjælpere til brugerfladen, som alle sider bruger.
export const $ = s => document.querySelector(s), M = $('#m');
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let toastT;
export const toast = s => { $('#toast').textContent = s; clearTimeout(toastT); toastT = setTimeout(() => $('#toast').textContent = '', 4000); };
export const TEGN = {
  ja: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#3ddc84"/><path d="M5 10.5l3.4 3.4L15 7" fill="none" stroke="#0c0c11" stroke-width="2.4"/></svg>',
  nej: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#ff6b78"/><path d="M6 6l8 8M14 6l-8 8" stroke="#2b0715" stroke-width="2.4"/></svg>',
  tom: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.7" fill="none" stroke="#85858f" stroke-width="2"/></svg>' };
