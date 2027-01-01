// headless.mjs — 在 Node 裡開「整個遊戲」，不開瀏覽器、不畫圖。給 balance.mjs 用。
//   const W = await boot(蓋好的.html);  W.run('XX.realm.P()');  await W.start();  W.run('XX.debug.step(30, 1/30)')
//   蓋好的網頁裡每一段 <script> 都照順序真的執行，所以資料表、公式、區域、任務、刷怪與戰鬥都是遊戲自己的。
//   假的只有：畫面（WebGL、2D 畫布收下呼叫、不做事）、網頁元件（下面這棵小樹，只夠模組找得到自己放的東西）、聲音、網路（永遠離線）。
//   時鐘是虛擬的：frames(n, ms) 走一格才動一格，結果不受機器快慢影響。seed(n) 讓 Math.random 可重現。
import fs from 'node:fs'; import vm from 'node:vm';
const noop = () => {};
const hole = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k === 'then' ? undefined : hole), apply: () => hole, construct: () => hole, set: () => true });
export const rng = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- 畫布 ----
const lazy = (own, get) => new Proxy(own, { get: (t, k) => (k in t ? t[k] : get(String(k), t)), set: (t, k, v) => { t[k] = v; return true; } });
const ctx2d = cv => lazy({ canvas: cv }, k => {
  if (k === 'measureText') return s => ({ width: String(s).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10 });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { let [w, h] = a.length > 2 ? a.slice(2) : a; if (typeof w === 'object') ({ width: w, height: h } = w); return { width: w, height: h, data: new Uint8ClampedArray(Math.max(0, w * h * 4)) }; };
  if (/Gradient|Pattern/.test(k)) return () => ({ addColorStop: noop, setTransform: noop });
  if (k === 'isPointInPath') return () => false; if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return noop;
});
const GLC = {}; let gid = 1; const glc = k => GLC[k] || (GLC[k] = 1000 + ++gid);
const gl = cv => lazy({ canvas: cv, drawingBufferWidth: 640, drawingBufferHeight: 360 }, k => {
  if (/^[A-Z0-9_]+$/.test(k)) return glc(k); if (k.startsWith('create')) return () => ({ id: ++gid });
  switch (k) {
    case 'getShaderParameter': return () => true; case 'getProgramParameter': return (p, q) => (q === GLC.LINK_STATUS || q === GLC.COMPLETION_STATUS_KHR ? true : 0);
    case 'getExtension': return n => (/float/.test(n) ? {} : null); case 'checkFramebufferStatus': return () => glc('FRAMEBUFFER_COMPLETE'); case 'clientWaitSync': return () => glc('CONDITION_SATISFIED'); case 'getSyncParameter': return () => glc('SIGNALED');
    case 'getParameter': return q => (q === GLC.VIEWPORT || q === GLC.SCISSOR_BOX ? new Int32Array(4) : q === GLC.VERSION || q === GLC.RENDERER || q === GLC.VENDOR ? 'none' : 16384);
    case 'getUniformLocation': case 'getContextAttributes': return () => ({}); case 'getSupportedExtensions': return () => []; case 'getShaderInfoLog': case 'getProgramInfoLog': return () => ''; case 'isContextLost': return () => false;
    case 'getError': case 'getAttribLocation': case 'getUniformBlockIndex': return () => 0; case 'getShaderPrecisionFormat': return () => ({ precision: 23 }); case 'getActiveUniforms': return (p, i) => Array.from(i, (_, j) => j * 16); case 'getActiveUniformBlockParameter': return () => 1024; default: return noop;
  }
});

// ---- 網頁元件 ----
const VOID = /^(area|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
function dom() {
  const ids = {}; let doc;
  class El {
    constructor(t) {
      this.tagName = (t || 'div').toUpperCase(); this.nodeName = this.tagName; this.nodeType = 1; this.children = []; this.childNodes = this.children; this.dataset = {}; this.attrs = {}; this.cls = new Set(); this._p = null; this._t = ''; this.value = ''; this.checked = false; this.disabled = false; this.isConnected = true;
      const c = this.cls, st = this.style = { setProperty: (k, v) => { st[k] = v; }, removeProperty: k => { delete st[k]; }, getPropertyValue: k => st[k] || '' };
      this.classList = { add: (...a) => a.forEach(x => c.add(x)), remove: (...a) => a.forEach(x => c.delete(x)), toggle: (x, f) => { const on = f == null ? !c.has(x) : !!f; if (on) c.add(x); else c.delete(x); return on; }, contains: x => c.has(x), replace: (a, b) => { c.delete(a); c.add(b); } };
      this.width = 300; this.height = 150; this.clientWidth = this.offsetWidth = 640; this.clientHeight = this.offsetHeight = 360; this.scrollTop = this.scrollLeft = this.scrollHeight = this.offsetTop = this.offsetLeft = 0; this.sheet = { cssRules: [], insertRule: noop, deleteRule: noop }; this.options = [];
    }
    get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; ids[v] = this; }
    get className() { return [...this.cls].join(' '); } set className(v) { this.cls.clear(); for (const x of String(v).split(/\s+/)) if (x) this.cls.add(x); }
    get innerHTML() { return this._h || ''; } set innerHTML(v) { this.children.length = 0; this._t = ''; this._h = String(v); parse(this._h, this); }
    get textContent() { return this._t + this.children.map(c => c.textContent).join(''); } set textContent(v) { this.children.length = 0; this._t = String(v == null ? '' : v); } get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; }
    get parentNode() { return this._p; } get parentElement() { return this._p; } get firstChild() { return this.children[0] || null; } get firstElementChild() { return this.children[0] || null; } get lastChild() { return this.children.at(-1) || null; } get lastElementChild() { return this.children.at(-1) || null; } get childElementCount() { return this.children.length; }
    sib(d) { const s = this._p && this._p.children; return s ? s[s.indexOf(this) + d] || null : null; } get nextSibling() { return this.sib(1); } get nextElementSibling() { return this.sib(1); } get previousSibling() { return this.sib(-1); } get previousElementSibling() { return this.sib(-1); } get ownerDocument() { return doc; } get outerHTML() { return ''; }
    appendChild(c) { return this.insertBefore(c, null); } append(...a) { for (const x of a) if (x && typeof x === 'object') this.appendChild(x); else this._t += x; } prepend(...a) { for (const x of a.reverse()) if (x && typeof x === 'object') this.insertBefore(x, this.children[0] || null); }
    insertBefore(c, b) { if (!c || typeof c !== 'object') return c; if (c.tagName === '#FRAG') { for (const q of c.children.slice()) this.insertBefore(q, b); return c; } if (c._p) c._p.removeChild(c); c._p = this; const i = b ? this.children.indexOf(b) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c) c._p = null; return c; } remove() { if (this._p) this._p.removeChild(this); } replaceChildren(...a) { this.children.length = 0; this._t = ''; this.append(...a); } replaceWith(...a) { if (this._p) { for (const x of a) this._p.insertBefore(x, this); this.remove(); } } after(...a) { const n = this.sib(1); if (this._p) for (const x of a) this._p.insertBefore(x, n); } before(...a) { if (this._p) for (const x of a) this._p.insertBefore(x, this); }
    insertAdjacentHTML(w, h) { const t = new El('#frag'); parse(String(h), t); this.insertAdjacentElement(w, t); } insertAdjacentElement(w, e) { if (w === 'beforeend') this.appendChild(e); else if (w === 'afterbegin') this.insertBefore(e, this.children[0] || null); else if (w === 'beforebegin') this.before(e); else this.after(e); return e; }
    cloneNode(d) { const n = new El(this.tagName); Object.assign(n.attrs, this.attrs); Object.assign(n.dataset, this.dataset); n.className = this.className; n._t = this._t; if (d) for (const c of this.children) n.appendChild(c.cloneNode(true)); return n; }
    contains(x) { for (; x; x = x._p) if (x === this) return true; return false; } matches(q) { return q.split(',').some(s => match(this, s.trim().split(/\s*>\s*|\s+/))); } closest(q) { for (let e = this; e; e = e._p) if (e.matches(q)) return e; return null; }
    *all() { for (const c of this.children) { yield c; yield* c.all(); } } querySelector(q) { for (const e of this.all()) if (e.matches(q)) return e; return null; } querySelectorAll(q) { return [...this.all()].filter(e => e.matches(q)); } getElementsByTagName(t) { return this.querySelectorAll(t); } getElementsByClassName(c) { return this.querySelectorAll('.' + c); }
    setAttribute(k, v) { v = String(v); this.attrs[k] = v; if (k === 'id') this.id = v; else if (k === 'class') this.className = v; else if (k === 'value') this.value = v; else if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v; } getAttribute(k) { return k === 'class' ? this.className : this.attrs[k] ?? null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; } toggleAttribute() {}
    on(t, f) { const L = this._e || (this._e = {}); (L[t] = L[t] || []).push(f); } addEventListener(t, f) { this.on(t, f); } removeEventListener(t, f) { const L = this._e && this._e[t]; if (L && L.includes(f)) L.splice(L.indexOf(f), 1); }
    click() { const ev = { type: 'click', target: this, currentTarget: this, preventDefault: noop, stopPropagation: noop, stopImmediatePropagation: noop, clientX: 0, clientY: 0, button: 0, detail: 1 }; for (let e = this; e; e = e._p) { if (e.onclick) e.onclick(ev); for (const f of (e._e && e._e.click || []).slice()) (f.handleEvent || f).call(e, ev); } }
    dispatchEvent() { return true; } focus() {} blur() {} select() {} scrollTo() {} scrollIntoView() {} setPointerCapture() {} releasePointerCapture() {} requestPointerLock() {} animate() { return hole; } getClientRects() { return []; } getBoundingClientRect() { return { left: 0, top: 0, right: 640, bottom: 360, width: 640, height: 360, x: 0, y: 0 }; }
    getContext(k) { return this._c || (this._c = /webgl/.test(k) ? gl(this) : ctx2d(this)); } toDataURL() { return 'data:,'; } toBlob() {} play() { return Promise.resolve(); } pause() {} load() {} transferToImageBitmap() { return { width: this.width, height: this.height, close: noop }; } convertToBlob() { return Promise.resolve({}); } attachShadow() { return new El(); } decode() { return Promise.resolve(); }
  }
  const one = (e, s) => { for (const m of s.matchAll(/([.#]?)([\w-]+|\*)|\[([\w-]+)(?:([~^$*|]?)="?([^\]"]*)"?)?\]|:([\w-]+)(?:\(([^)]*)\))?/g)) { if (m[6]) { if (m[6] === 'not' && e.matches(m[7])) return false; continue; } if (m[3]) { const v = m[3].startsWith('data-') ? e.dataset[m[3].slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] : e.getAttribute(m[3]); if (v == null || m[5] != null && (m[4] === '^' ? !v.startsWith(m[5]) : m[4] === '*' ? !v.includes(m[5]) : v !== m[5])) return false; } else if (m[1] === '#' ? e.id !== m[2] : m[1] === '.' ? !e.cls.has(m[2]) : m[2] !== '*' && e.tagName.toLowerCase() !== m[2].toLowerCase()) return false; } return true; };
  const match = (e, L) => { let i = L.length - 1; if (!one(e, L[i])) return false; for (i--, e = e._p; i >= 0; e = e._p) { if (!e) return false; if (one(e, L[i])) i--; } return true; };
  function parse(h, root) {
    let cur = root; for (const m of h.matchAll(/<!--[^]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*))?)*)\s*(\/?)>|[^<]+|</g)) {
      if (m[1]) { let e = cur; while (e !== root && e.tagName !== m[1].toUpperCase()) e = e._p; if (e !== root) cur = e._p; }
      else if (m[2]) { const e = new El(m[2]); for (const a of (m[3] || '').matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S*)))?/g)) { e.setAttribute(a[1], a[2] ?? a[3] ?? a[4] ?? ''); if (a[1] === 'checked') e.checked = true; if (a[1] === 'disabled') e.disabled = true; } cur.appendChild(e); if (!m[4] && !VOID.test(m[2])) cur = e; }
      else if (m[0][0] !== '<') cur._t += m[0];
    }
  }
  doc = new El('#document'); const html = new El('html'), head = new El('head'), body = new El('body'); doc.appendChild(html); html.append(head, body);
  Object.assign(doc, { head, body, documentElement: html, getElementById: i => ids[i] || null, createElement: t => new El(t), createElementNS: (n, t) => new El(t), createTextNode: t => { const e = new El('#text'); e.nodeType = 3; e._t = String(t); return e; }, createDocumentFragment: () => new El('#frag'), createComment: () => new El('#c'), createRange: () => hole, visibilityState: 'visible', hidden: false, readyState: 'complete', cookie: '', title: '', activeElement: null, styleSheets: [], hasFocus: () => true, exitPointerLock: noop, exitFullscreen: noop, fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]), check: () => true, add: noop, addEventListener: noop } });
  return { doc, El, parse };
}

// ---- 開機 ----
export async function boot(html, o = {}) {
  const src = typeof html === 'string' && html.length > 1e5 ? html : fs.readFileSync(html, 'utf8'), { doc, El, parse } = dom(), errs = [], raf = []; let clock = 1000, cbId = 0;
  const say = k => (...a) => { const s = a.map(x => (x && x.stack) || String(x)).join(' ').slice(0, 900); errs.push(k + ' ' + s); if (o.verbose) console.log(k, s); };
  const body = src.slice(Math.max(0, src.search(/<body/i))).replace(/<script[^>]*>[^]*?<\/script>|<style[^>]*>[^]*?<\/style>/g, ''); parse(body, doc.body);
  const store = new Map(Object.entries(o.store || {})), LS = { getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i] ?? null, get length() { return store.size; } };
  const M = Object.create(Object.prototype, Object.getOwnPropertyDescriptors(Math)), rnd = M.random = rng(o.seed || 1), t0 = Date.UTC(2026, 0, 5, 4), watch = class { observe() {} unobserve() {} disconnect() {} };
  class VDate extends Date { constructor(...a) { if (a.length) super(...a); else super(t0 + clock); } static now() { return t0 + clock; } }
  const g = {
    Math: M, Date: VDate, console: { log: noop, info: noop, debug: noop, warn: say('warn'), error: say('error') }, reportError: say('report'), performance: { now: () => clock, mark: noop, measure: noop, getEntriesByType: () => [] }, document: doc, localStorage: LS, sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    navigator: { userAgent: 'node', language: 'zh-TW', languages: ['zh-TW'], onLine: false, maxTouchPoints: 0, hardwareConcurrency: 4, platform: '', getGamepads: () => [], clipboard: hole, vibrate: noop }, location: { hash: '', search: '', href: 'file:///g.html', protocol: 'file:', host: '', hostname: '', pathname: '/', origin: 'null', reload: noop }, history: { replaceState: noop, pushState: noop },
    setTimeout: (f, ms) => { const h = setTimeout(() => { try { f(); } catch (e) { say('timeout')(e); } }, Math.min(ms || 0, 5)); return h; }, clearTimeout, setInterval: () => 0, clearInterval: noop, queueMicrotask, requestAnimationFrame: f => { raf.push([++cbId, f]); return cbId; }, cancelAnimationFrame: i => { const k = raf.findIndex(r => r[0] === i); if (k >= 0) raf.splice(k, 1); },
    addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true, innerWidth: 640, innerHeight: 360, outerWidth: 640, outerHeight: 360, devicePixelRatio: 1, screen: { width: 640, height: 360, orientation: hole }, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop }), getComputedStyle: () => new Proxy({}, { get: (t, k) => (k === 'getPropertyValue' ? () => '' : '') }),
    alert: noop, confirm: () => true, prompt: () => null, fetch: () => Promise.reject(new Error('offline')), TextEncoder, TextDecoder, URL: Object.assign(function (u, b) { return new URL(u, b || 'file:///'); }, { createObjectURL: () => 'blob:x', revokeObjectURL: noop }), URLSearchParams, Blob, atob, btoa, structuredClone, crypto: globalThis.crypto, AbortController, MessageChannel, requestIdleCallback: f => setTimeout(() => f({ timeRemaining: () => 9, didTimeout: false }), 0),
    Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail; } }, KeyboardEvent: class {}, PointerEvent: class {}, MouseEvent: class {}, HTMLElement: El, Element: El, Node: El, HTMLCanvasElement: El, Image: class extends El { constructor() { super('img'); } }, Audio: class extends El {}, OffscreenCanvas: class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } },
    ImageData: class { constructor(a, w, h) { if (typeof a === 'number') Object.assign(this, { width: a, height: w, data: new Uint8ClampedArray(a * w * 4) }); else Object.assign(this, { data: a, width: w, height: h || a.length / 4 / w }); } }, Path2D: class { constructor() { return hole; } }, createImageBitmap: () => Promise.resolve({ width: 32, height: 32, close: noop }), ResizeObserver: watch, MutationObserver: watch, IntersectionObserver: watch, WebSocket: class { send() {} close() {} addEventListener() {} }, WebGL2RenderingContext: class {}, DOMParser: class { parseFromString() { return doc; } }
  };
  g.window = g.self = g.top = g.parent = g; const cx = vm.createContext(g), run = s => vm.runInContext(s, cx), wait = ms => new Promise(r => setTimeout(r, ms));
  for (const m of src.matchAll(/<script([^>]*)>([^]*?)<\/script>/g)) { const n = (/data-xx="([^"]+)"/.exec(m[1]) || [])[1] || 'engine'; try { vm.runInContext(m[2], cx, { filename: n }); } catch (e) { say('load')(n, e); } }
  run('window.XX_LOAD&&(XX_LOAD.read=true)'); doc._e && (doc._e.DOMContentLoaded || []).forEach(f => f({}));      // 檔案都讀完了
  const frames = async (n, ms = 1000 / 30) => { for (let i = 0; i < n; i++) { clock += ms; for (const [, f] of raf.splice(0)) try { f(clock); } catch (e) { say('frame')(e); } await wait(0); } };
  const until = async (test, max, what) => { for (let i = 0; i < max; i++) { if (run(test)) return; await frames(1); } throw new Error('開不起來：' + what + '\n' + [...new Set(errs)].slice(0, 6).join('\n')); };
  await until('!!(window.XX && XX.isReady && XX.realm && XX.realm.ready)', o.frames || 4000, '載入');
  // 新角色進到可以操作的狀態；之後不再自己跑畫面，時間只由 step 推
  const start = async () => {
    run('{const b=document.querySelector("[data-a=new]");if(b)b.click();const k=document.querySelector("#xhNewG [data-a=skip]");if(k)k.click()}'); for (let i = 0; i < 600 && run('XX.state') !== 'play' || i < 5; i++) { run('try{if(XX.creator&&XX.creator.isOpen())XX.creator.debugAccept()}catch(e){}'); await frames(1); }
    if (run('XX.state') !== 'play') run('XX.setState("play")'); raf.length = 0;
  };
  const step = (s, dt = 1 / 30) => { for (let n = Math.round(s / dt); n > 0; n--) { clock += dt * 1000; run('XX.debug.step(1,' + dt + ')'); } };
  return { g, XX: g.XX, run, frames, start, step, errs, store, wait, tick: ms => { clock += ms; }, seed: s => { M.random = rng(s); }, unseed: () => { M.random = rnd; } };
}
