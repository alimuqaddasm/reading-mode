/* Reading Mode, offline trial: what the page keeps on this computer, and how two versions of the notes are joined.
   RMO.merge3 is pure (tested alone). The rest is a thin layer over IndexedDB ("rmt": files, have, kv). */
(function (root) {
'use strict';
const KINDS = ['notes', 'marks'];
const canon = v => v && typeof v === 'object' ? (Array.isArray(v) ? v.map(canon) : Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])]))) : v;
const same = (a, b) => (a === undefined) === (b === undefined) && JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const words = n => JSON.stringify([n.text || '', n.quote || '', [...(n.tags || [])].sort()]);
const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const tidy = v => { const o = Object.assign({}, v || {}); for (const k of KINDS) o[k] = o[k] || {}; return o; };

/* base: the last copy of GitHub's notes that this computer took in. mine: what is here now. theirs: GitHub's notes now.
   sent: what this computer last tried to send (a send can arrive although its answer got lost).
   Nothing written is ever dropped: a comment changed in both places is kept twice; a comment deleted in one place and
   changed in the other stays. Marks are one choice for one block, so there the newer choice stays. */
function merge3(base, mine, theirs, sent) {
  base = tidy(base); mine = tidy(mine); theirs = tidy(theirs); sent = sent && tidy(sent);
  const out = Object.assign({}, theirs, { notes: {}, marks: {} }), clashes = [];
  for (const k of KINDS) for (const id of new Set([...Object.keys(theirs[k]), ...Object.keys(mine[k])])) {
    const t = theirs[k][id], m = mine[k][id]; let b = base[k][id];
    if (sent && same(t, sent[k][id])) b = t;
    let v;
    if (same(m, t) || same(m, b)) v = t;
    else if (same(t, b)) v = m;
    else if (m === undefined) v = t;
    else if (t === undefined) v = m;
    else if (k === 'marks' || words(m) === words(t)) v = (m.updated || '') > (t.updated || '') ? m : t;
    else {
      v = t; let n = 2; while (theirs[k][id + '-' + n] || mine[k][id + '-' + n] || out[k][id + '-' + n]) n++;
      out[k][id + '-' + n] = clone(Object.assign({}, m, { copyOf: id })); clashes.push(id + '-' + n);
    }
    if (v !== undefined) out[k][id] = clone(v);
  }
  return { notes: out, clashes };
}
/* how many comments and marks here differ from GitHub's last known copy */
function pending(base, mine) {
  base = tidy(base); mine = tidy(mine); let n = 0;
  for (const k of KINDS) for (const id of new Set([...Object.keys(base[k]), ...Object.keys(mine[k])])) if (!same(base[k][id], mine[k][id])) n++;
  return n;
}

let dbp = null;
const open = () => dbp || (dbp = new Promise((ok, no) => {
  const r = indexedDB.open('rmt', 1);
  r.onupgradeneeded = () => { for (const s of ['files', 'have', 'kv']) r.result.createObjectStore(s); };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => { dbp = null; no(r.error); };
}));
async function tx(stores, mode, f) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(stores, mode, mode === 'readwrite' ? { durability: stores.includes('files') ? 'relaxed' : 'strict' } : undefined); let r;
    t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('The browser could not save'));
    r = f(...stores.map(s => t.objectStore(s)));
  });
}
const get = k => tx(['kv'], 'readonly', s => s.get(k));
const put = (k, v) => tx(['kv'], 'readwrite', s => s.put(v, k));
const file = p => tx(['files'], 'readonly', s => s.get(p));
const keep = (p, sha, blob) => tx(['files', 'have'], 'readwrite', (f, h) => { f.put(blob, p); h.put(sha, p); });
const drop = ps => tx(['files', 'have'], 'readwrite', (f, h) => { for (const p of ps) { f.delete(p); h.delete(p); } });
async function have() {
  const m = new Map();
  await tx(['have'], 'readonly', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { m.set(c.key, c.value); c.continue(); } }; });
  return m;
}
const clear = () => tx(['files', 'have', 'kv'], 'readwrite', (...s) => { s.forEach(x => x.clear()); });

const api = { merge3, pending, clone, tidy, get, put, file, keep, drop, have, clear };
if (typeof module !== 'undefined') module.exports = api; else root.RMO = api;
})(typeof self !== 'undefined' ? self : this);
