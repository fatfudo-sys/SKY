// cloudflare/worker.mjs — 雲夢問道 多人連線後端（Cloudflare Workers + Durable Objects + WebSocket Hibernation）
// 唯一名字即 ID：normName = name.normalize('NFKC').trim().toLowerCase() -> PLAYER_RECORD.idFromName(normName)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS }
  });
}

function normName(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.normalize('NFKC').trim();
  if (clean.length < 2 || clean.length > 16) return '';
  if (/[\s\x00-\x1f\x7f<>'"\\\/]/.test(clean)) return '';
  return clean.toLowerCase();
}

function cleanDisplay(raw) {
  return typeof raw === 'string' ? raw.normalize('NFKC').trim().slice(0, 16) : '';
}

function normRoom(raw) {
  const r = String(raw || 'global').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return (r || 'global').slice(0, 24);
}

function makeToken() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str || '')));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// 密碼：恰好 4 個任意字元（以字元計，不是位元組）；未設定過的帳號一律為 0000。只存加鹽雜湊。
const DEFAULT_PW = '0000';
// GM 帳號：密碼只來自 Worker 的 secret「GM_PASSWORD」，絕不寫進程式碼；未設定 secret 時 GM 帳號無法登入。
const GM_ID = 'gm1314';
const isGm = id => id === GM_ID;

function normPw(raw) {
  const t = typeof raw === 'string' ? raw.normalize('NFC') : '';
  return [...t].length === 4 ? t : '';
}
async function pwHash(pw, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 5000, salt: new TextEncoder().encode(salt) }, key, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function sameHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// 外觀卡：玩家自己設定的模樣（造型、兵器、衣色）。一段 JSON 字串，跟著帳號存；內容由看的人的遊戲逐欄檢查
const CARD_MAX = 3000;
const okCard = v => {
  if (typeof v !== 'string' || !v || v.length > CARD_MAX) return '';
  try { const d = JSON.parse(v); return d && typeof d === 'object' && !Array.isArray(d) ? v : ''; } catch { return ''; }
};
const doPost = (stub, path, body) => stub.fetch(new Request('https://do' + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
}));
const playerStub = (env, id) => env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
const roomStub = (env, room) => env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(room));

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    const url = new URL(req.url);
    const path = url.pathname;

    if (path === '/api/health') {
      return json({ ok: true, service: 'yunmeng-mp', ts: Date.now() });
    }

    // 1. 註冊／登入（唯一名字就是 ID 記錄）
    if (path === '/api/login' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      if (!id) return json({ ok: false, error: 'invalid_name', message: '道號需 2～16 字，不可含空白或特殊符號' }, 400);
      const stub = playerStub(env, id), token = typeof body.token === 'string' ? body.token : '';
      const cred = { id, token, password: typeof body.password === 'string' ? body.password : '', resume: !!body.resume };
      // 1) 驗證身分（裝置 token 或密碼） 2) 若別台電腦仍在線：請它先存檔再請它離線 3) 簽發新 token（舊電腦自此不能再寫入存檔）
      const aRes = await doPost(stub, '/auth', cred), auth = await aRes.json();
      if (!auth.ok) return json(auth, aRes.status);
      if (auth.exists && !auth.sameDevice && auth.lastRoom) {
        try { await doPost(roomStub(env, auth.lastRoom), '/takeover', { id }); } catch { /* room asleep */ }
      }
      return doPost(stub, '/login', { ...cred, displayName: cleanDisplay(body.name), room: normRoom(body.room) });
    }

    // 1b. 更改密碼（需目前登入的 token ＋ 舊密碼）
    if (path === '/api/password' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);
      return doPost(playerStub(env, id), '/password', { id, token: String(body.token || ''), old: String(body.old || ''), next: String(body.next || '') });
    }

    // 2. 公開查詢玩家檔案（不回傳 token）
    if (path.startsWith('/api/player/') && req.method === 'GET') {
      const id = normName(decodeURIComponent(path.slice('/api/player/'.length)));
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);
      const stub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      return stub.fetch(new Request('https://do/profile', { method: 'GET' }));
    }

    // 3. 上傳／更新雲端存檔（依唯一名字 ID 綁定）
    if (path === '/api/save' && (req.method === 'PUT' || req.method === 'POST')) {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);
      const stub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      return stub.fetch(new Request('https://do/save', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: typeof body.token === 'string' ? body.token : '',
          saveData: body.saveData || null,
          meta: body.meta || null,
          card: okCard(body.card)
        })
      }));
    }

    // 4. 下載雲端存檔
    if (path === '/api/save' && req.method === 'GET') {
      const id = normName(url.searchParams.get('name'));
      const token = url.searchParams.get('token') || '';
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);
      const stub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      return stub.fetch(new Request('https://do/save?token=' + encodeURIComponent(token), { method: 'GET' }));
    }

    // 5. 查詢房間在線玩家
    if (path === '/api/online' && req.method === 'GET') {
      const room = normRoom(url.searchParams.get('room'));
      const stub = env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(room));
      return stub.fetch(new Request('https://do/online', { method: 'GET' }));
    }

    // 5b. 社交系統 API（道友、收件匣、贈禮與領取）
    if (path === '/api/social/state' && req.method === 'GET') {
      const id = normName(url.searchParams.get('name'));
      const token = url.searchParams.get('token') || '';
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);
      const stub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      return stub.fetch(new Request('https://do/social/state?token=' + encodeURIComponent(token), { method: 'GET' }));
    }

    if (path === '/api/social/friend' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      const target = normName(body && body.target);
      const action = String((body && body.action) || '');
      const token = typeof (body && body.token) === 'string' ? body.token : '';
      if (!id || !target) return json({ ok: false, error: 'invalid_name' }, 400);
      if (id === target) return json({ ok: false, error: 'self_target' }, 400);
      if (!['request', 'accept', 'reject', 'remove'].includes(action)) return json({ ok: false, error: 'invalid_action' }, 400);

      const pStub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      const vRes = await pStub.fetch(new Request('https://do/verify?token=' + encodeURIComponent(token), { method: 'GET' }));
      const vData = await vRes.json().catch(() => ({ ok: false }));
      if (!vData.ok) return json({ ok: false, error: 'unauthorized' }, 401);

      const tStub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(target));
      const tRes = await tStub.fetch(new Request('https://do/profile', { method: 'GET' }));
      const tData = await tRes.json().catch(() => ({ ok: false }));
      if (!tData.ok) return json({ ok: false, error: 'target_not_found' }, 404);

      const callerInfo = { id, displayName: vData.displayName || id };
      const targetInfo = { id: tData.id || target, displayName: tData.displayName || target };
      const ts = Date.now();
      let callerRes = null;
      if (action === 'request') {
        await tStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'add_req', other: callerInfo, ts })
        }));
        callerRes = await pStub.fetch(new Request('https://do/social/state?token=' + encodeURIComponent(token), { method: 'GET' }));
      } else if (action === 'accept') {
        callerRes = await pStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'accept', other: targetInfo, ts })
        }));
        await tStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'accept', other: callerInfo, ts })
        }));
      } else if (action === 'reject') {
        callerRes = await pStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'reject', other: targetInfo, ts })
        }));
      } else if (action === 'remove') {
        callerRes = await pStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'remove', other: targetInfo, ts })
        }));
        await tStub.fetch(new Request('https://do/social/friend-apply', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'remove', other: callerInfo, ts })
        }));
      }
      return callerRes || json({ ok: true });
    }

    if (path === '/api/social/gift' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      const target = normName(body && body.target);
      const token = typeof (body && body.token) === 'string' ? body.token : '';
      const itemId = String((body && body.itemId) || '').trim().slice(0, 40);
      const itemName = String((body && body.itemName) || itemId).trim().slice(0, 32);
      const qty = Math.max(1, Math.min(99, Math.floor(+(body && body.qty) || 1)));
      const note = String((body && body.note) || '').trim().slice(0, 80);
      if (!id || !target || !itemId) return json({ ok: false, error: 'invalid_params' }, 400);
      if (id === target) return json({ ok: false, error: 'self_target' }, 400);

      const pStub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      const vRes = await pStub.fetch(new Request('https://do/verify?token=' + encodeURIComponent(token), { method: 'GET' }));
      const vData = await vRes.json().catch(() => ({ ok: false }));
      if (!vData.ok) return json({ ok: false, error: 'unauthorized' }, 401);

      const tStub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(target));
      const pushRes = await tStub.fetch(new Request('https://do/social/inbox-push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'gift', from: id, fromName: vData.displayName || id,
          itemId, itemName, qty, note, ts: Date.now()
        })
      }));
      return pushRes;
    }

    if (path === '/api/social/claim' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      const id = normName(body && body.name);
      const token = typeof (body && body.token) === 'string' ? body.token : '';
      const mailId = String((body && body.mailId) || '').trim().slice(0, 64);
      if (!id || !mailId) return json({ ok: false, error: 'invalid_params' }, 400);
      const stub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      return stub.fetch(new Request('https://do/social/claim', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, mailId })
      }));
    }

    // 6. WebSocket 連線升級
    if (path === '/ws' && req.headers.get('Upgrade') === 'websocket') {
      const id = normName(url.searchParams.get('name'));
      const token = url.searchParams.get('token') || '';
      const room = normRoom(url.searchParams.get('room'));
      if (!id) return json({ ok: false, error: 'invalid_name' }, 400);

      // 驗證該唯一名字 ID 的持有權（防止冒用）
      const pStub = env.PLAYER_RECORD.get(env.PLAYER_RECORD.idFromName(id));
      const vRes = await pStub.fetch(new Request('https://do/verify?token=' + encodeURIComponent(token), { method: 'GET' }));
      const vData = await vRes.json().catch(() => ({ ok: false }));
      if (!vData.ok) return json({ ok: false, error: 'unauthorized' }, 401);

      const rStub = env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(room));
      const wsUrl = new URL(req.url);
      wsUrl.searchParams.set('id', id);
      wsUrl.searchParams.set('displayName', vData.displayName || id);
      wsUrl.searchParams.set('room', room);
      wsUrl.searchParams.set('gm', vData.gm ? '1' : '0');
      return rStub.fetch(new Request(wsUrl.toString(), req));
    }

    return json({ ok: false, error: 'not_found' }, 404);
  }
};

// =====================================================================================================
// Durable Object 1: PlayerRecord（唯一名字 = ID 記錄 + 雲端存檔）
// =====================================================================================================
function ensureSocial(rec) {
  if (!rec) return null;
  if (!Array.isArray(rec.friends)) rec.friends = [];
  if (!Array.isArray(rec.friendReqs)) rec.friendReqs = [];
  if (!Array.isArray(rec.inbox)) rec.inbox = [];
  return rec;
}

export class PlayerRecord {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  // 身分驗證：已登入過的裝置憑 token；其他電腦憑密碼。連續輸錯 5 次起鎖定（60 秒，之後每次加倍，最長 15 分鐘）。
  // resume＝斷線自動重連：只認 token，不能把另一台電腦擠下線。
  async auth(rec, body) {
    const gm = isGm(body.id), exists = !!rec;
    const tokOk = exists && !!body.token && sameHex(await sha256(body.token), rec.tokenHash) && (!gm || rec.gmAuth === true);
    const base = { ok: true, exists, lastRoom: exists ? rec.lastRoom || 'global' : '' };
    if (tokOk && (body.resume || !body.password)) return { ...base, sameDevice: true };
    if (body.resume) return { ok: false, error: 'session_replaced', message: '此道號已在另一台裝置登入。' };
    const gmPw = gm ? String(this.env.GM_PASSWORD || '') : '';
    if (gm && !gmPw) return { ok: false, error: 'gm_not_configured', message: 'GM 帳號尚未啟用：請先在 Cloudflare 設定 GM_PASSWORD。' };
    const lk = (await this.ctx.storage.get('pwLock')) || { n: 0, until: 0 }, now = Date.now();
    if (lk.until > now) return { ok: false, error: 'locked', message: '密碼輸錯太多次，請 ' + Math.ceil((lk.until - now) / 1000) + ' 秒後再試。' };
    const pw = normPw(body.password);
    if (!pw) return { ok: false, error: 'password_required', message: '請輸入 4 個字元的密碼' + (gm ? '。' : '（未設定過請用 0000）。') };
    const ok = gm ? sameHex(await sha256(pw), await sha256(gmPw))
      : exists && rec.pwHash ? sameHex(await pwHash(pw, rec.pwSalt || ''), rec.pwHash) : pw === DEFAULT_PW;
    // 全新帳號：第一次登入輸入的就是 0000（未設定），登入後再自行更改
    if (!ok) {
      if (exists || gm) {
        lk.n++;
        if (lk.n >= 5) lk.until = now + Math.min(900, 60 * Math.pow(2, lk.n - 5)) * 1000;
        await this.ctx.storage.put('pwLock', lk);
      }
      return { ok: false, error: 'bad_password', message: exists || gm ? '密碼不正確。' : '新道號尚未設定密碼，請用 0000 登入後再更改。' };
    }
    if (lk.n) await this.ctx.storage.delete('pwLock');
    return { ...base, sameDevice: tokOk };
  }

  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;
    let rec = await this.ctx.storage.get('record');
    if (rec) ensureSocial(rec);

    if (path === '/auth' && req.method === 'POST') {
      const r = await this.auth(rec, await req.json());
      return json(r, r.ok ? 200 : r.error === 'locked' ? 429 : 401);
    }

    if (path === '/login' && req.method === 'POST') {
      const body = await req.json();
      const au = await this.auth(rec, body);
      if (!au.ok) return json(au, au.error === 'locked' ? 429 : 401);
      // 換電腦時，舊電腦剛剛可能才存檔：重新讀取一次
      rec = ensureSocial(await this.ctx.storage.get('record')) || null;
      const now = Date.now(), isNew = !rec, sameDevice = !!au.sameDevice;
      if (isNew) {
        rec = {
          id: body.id, displayName: body.displayName || body.id, tokenHash: '', createdAt: now, updatedAt: now,
          lastRoom: body.room || 'global', meta: { realm: '凡人境', lv: 1 }, friends: [], friendReqs: [], inbox: [], saveData: null
        };
      }
      const token = sameDevice ? body.token : makeToken();
      if (!sameDevice) rec.tokenHash = await sha256(token);
      if (isGm(rec.id)) rec.gmAuth = true;
      rec.updatedAt = now;
      if (body.room) rec.lastRoom = body.room;
      const gmQueue = Array.isArray(rec.gmQueue) ? rec.gmQueue : [];
      rec.gmQueue = [];
      await this.ctx.storage.put('record', rec);
      return json({
        ok: true, isNew, sameDevice, id: rec.id, displayName: rec.displayName, token, gm: isGm(rec.id),
        defaultPw: !isGm(rec.id) && !rec.pwHash,
        meta: rec.meta || { realm: '凡人境', lv: 1 }, saveData: rec.saveData || null, savedAt: rec.savedAt || 0, gmQueue, updatedAt: rec.updatedAt
      });
    }

    if (path === '/password' && req.method === 'POST') {
      const body = await req.json();
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      if (isGm(rec.id)) return json({ ok: false, error: 'gm_password', message: 'GM 密碼由 Cloudflare 的 GM_PASSWORD 管理，請到那裡更改。' }, 403);
      if (!body.token || !sameHex(await sha256(body.token), rec.tokenHash)) return json({ ok: false, error: 'unauthorized', message: '請重新登入後再更改密碼。' }, 401);
      const next = normPw(body.next);
      if (!next) return json({ ok: false, error: 'invalid_password', message: '新密碼必須剛好 4 個字元。' }, 400);
      const au = await this.auth(rec, { id: rec.id, password: body.old });
      if (!au.ok) return json(au, au.error === 'locked' ? 429 : 401);
      rec = ensureSocial(await this.ctx.storage.get('record'));
      rec.pwSalt = makeToken().slice(0, 24);
      rec.pwHash = await pwHash(next, rec.pwSalt);
      await this.ctx.storage.put('record', rec);
      return json({ ok: true });
    }

    // GM：讀取他人存檔摘要、排入離線指令、重設密碼（只由 WorldRoom 在驗證 GM 連線後呼叫，外部路由不可達）
    if (path === '/gm/peek' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const d = rec.saveData || {}, rm = d.realm || {}, p = d.player || {}, t = d.town || {};
      const trk = x => x && typeof x === 'object' ? { r: x.r | 0, lv: x.lv | 0, xp: Math.round(+x.xp || 0) } : null;
      return json({
        ok: true, id: rec.id, name: rec.displayName, meta: rec.meta || {}, savedAt: rec.savedAt || 0, lastRoom: rec.lastRoom || 'global', queued: (rec.gmQueue || []).length,
        data: { m: trk(rm.m), i: trk(rm.i), stones: +p.stones || 0, statPts: +p.statPts || 0, skillPts: +p.skillPts || 0, coins: +t.coins || 0, sect: !!t.sect }
      });
    }
    if (path === '/gm/queue' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const body = await req.json();
      if (!Array.isArray(rec.gmQueue)) rec.gmQueue = [];
      if (rec.gmQueue.length >= 50) return json({ ok: false, error: 'queue_full' }, 409);
      rec.gmQueue.push(body.cmd);
      await this.ctx.storage.put('record', rec);
      return json({ ok: true, name: rec.displayName });
    }
    if (path === '/gm/resetpw' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      if (isGm(rec.id)) return json({ ok: false, error: 'gm_password' }, 403);
      delete rec.pwHash; delete rec.pwSalt;
      await this.ctx.storage.delete('pwLock');
      await this.ctx.storage.put('record', rec);
      return json({ ok: true, name: rec.displayName });
    }

    if (path === '/verify' && req.method === 'GET') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const token = url.searchParams.get('token') || '';
      const h = token ? await sha256(token) : '';
      if (!h || h !== rec.tokenHash) return json({ ok: false, error: 'unauthorized' }, 401);
      return json({ ok: true, id: rec.id, displayName: rec.displayName, gm: isGm(rec.id) && rec.gmAuth === true });
    }

    // 外觀卡（只給 WorldRoom 用，外部路由不可達）。舊版的遊戲不會送：從雲端存檔裡的造型現做一張
    if (path === '/card' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const v = okCard((await req.json()).v);
      if (v) await this.ctx.storage.put('card', { v, t: Date.now() });
      return json({ ok: !!v });
    }
    if (path === '/card' && req.method === 'GET') {
      const c = await this.ctx.storage.get('card');
      if (c && c.v) return json({ ok: true, v: c.v });
      const h = rec && rec.saveData && rec.saveData.hero;
      if (!rec || !rec.saveData) return json({ ok: true, v: '' });
      const d = { l: (h && h.look) || null, wn: String((rec.meta && rec.meta.weapon) || '').slice(0, 20) };
      if (h && h.look === undefined && h.dna) d.dna = h.dna;
      return json({ ok: true, v: okCard(JSON.stringify(d)) });
    }

    if (path === '/profile' && req.method === 'GET') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      return json({
        ok: true,
        id: rec.id,
        displayName: rec.displayName,
        meta: rec.meta || {},
        createdAt: rec.createdAt,
        updatedAt: rec.updatedAt
      });
    }

    if (path === '/save' && (req.method === 'PUT' || req.method === 'POST')) {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const body = await req.json();
      const h = body.token ? await sha256(body.token) : '';
      if (!h || h !== rec.tokenHash) return json({ ok: false, error: 'unauthorized' }, 401);
      const rawStr = JSON.stringify(body.saveData || {});
      if (rawStr.length > 1000000) return json({ ok: false, error: 'save_too_large' }, 413);
      rec.saveData = body.saveData || {};
      if (body.meta && typeof body.meta === 'object') {
        rec.meta = {
          realm: String(body.meta.realm || '凡人境').slice(0, 16),
          lv: Math.max(1, Math.min(999, Math.floor(+body.meta.lv || 1))),
          x: Number.isFinite(+body.meta.x) ? +(+body.meta.x).toFixed(2) : 0,
          y: Number.isFinite(+body.meta.y) ? +(+body.meta.y).toFixed(2) : 0,
          z: Number.isFinite(+body.meta.z) ? +(+body.meta.z).toFixed(2) : 0,
          sect: String(body.meta.sect || '').slice(0, 16),
          el: String(body.meta.el || '').slice(0, 12),
          weapon: String(body.meta.weapon || '').slice(0, 20),
          robe: String(body.meta.robe || '').slice(0, 20)
        };
      }
      rec.updatedAt = rec.savedAt = Date.now();
      await this.ctx.storage.put('record', rec);
      if (okCard(body.card)) await this.ctx.storage.put('card', { v: body.card, t: rec.savedAt });
      return json({ ok: true, id: rec.id, updatedAt: rec.updatedAt, bytes: rawStr.length });
    }

    if (path === '/save' && req.method === 'GET') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const token = url.searchParams.get('token') || '';
      const h = token ? await sha256(token) : '';
      if (!h || h !== rec.tokenHash) return json({ ok: false, error: 'unauthorized' }, 401);
      return json({
        ok: true,
        id: rec.id,
        displayName: rec.displayName,
        meta: rec.meta || {},
        saveData: rec.saveData || null,
        updatedAt: rec.updatedAt
      });
    }

    if (path === '/social/state' && req.method === 'GET') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const token = url.searchParams.get('token') || '';
      const h = token ? await sha256(token) : '';
      if (!h || h !== rec.tokenHash) return json({ ok: false, error: 'unauthorized' }, 401);
      return json({
        ok: true,
        id: rec.id,
        displayName: rec.displayName,
        friends: rec.friends,
        friendReqs: rec.friendReqs,
        inbox: rec.inbox,
        meta: rec.meta || {}
      });
    }

    if (path === '/social/friend-apply' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const body = await req.json();
      const other = body && body.other;
      if (!other || !other.id) return json({ ok: false, error: 'invalid_other' }, 400);
      const ts = +body.ts || Date.now();
      if (body.op === 'add_req') {
        const alreadyFriend = rec.friends.some(f => f.id === other.id);
        const alreadyReq = rec.friendReqs.some(r => r.id === other.id);
        if (!alreadyFriend && !alreadyReq) {
          rec.friendReqs.unshift({ id: other.id, name: other.displayName || other.id, ts });
          if (rec.friendReqs.length > 50) rec.friendReqs.length = 50;
        }
      } else if (body.op === 'accept') {
        rec.friendReqs = rec.friendReqs.filter(r => r.id !== other.id);
        if (!rec.friends.some(f => f.id === other.id)) {
          rec.friends.unshift({ id: other.id, name: other.displayName || other.id, since: ts });
          if (rec.friends.length > 100) rec.friends.length = 100;
        }
      } else if (body.op === 'reject') {
        rec.friendReqs = rec.friendReqs.filter(r => r.id !== other.id);
      } else if (body.op === 'remove') {
        rec.friends = rec.friends.filter(f => f.id !== other.id);
      }
      await this.ctx.storage.put('record', rec);
      return json({ ok: true, friends: rec.friends, friendReqs: rec.friendReqs, inbox: rec.inbox });
    }

    if (path === '/social/inbox-push' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'target_not_found' }, 404);
      const body = await req.json();
      const mail = {
        id: 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
        type: body.type === 'gift' ? 'gift' : 'whisper',
        from: String(body.from || '').slice(0, 24),
        fromName: String(body.fromName || body.from || '').slice(0, 24),
        text: body.text ? String(body.text).slice(0, 140) : '',
        itemId: body.itemId ? String(body.itemId).slice(0, 40) : '',
        itemName: body.itemName ? String(body.itemName).slice(0, 32) : '',
        qty: body.type === 'gift' ? Math.max(1, Math.min(99, Math.floor(+body.qty || 1))) : 0,
        note: body.note ? String(body.note).slice(0, 80) : '',
        ts: +body.ts || Date.now()
      };
      rec.inbox.unshift(mail);
      if (rec.inbox.length > 50) rec.inbox.length = 50;
      await this.ctx.storage.put('record', rec);
      return json({ ok: true, mailId: mail.id });
    }

    if (path === '/social/claim' && req.method === 'POST') {
      if (!rec) return json({ ok: false, error: 'not_found' }, 404);
      const body = await req.json();
      const h = body.token ? await sha256(body.token) : '';
      if (!h || h !== rec.tokenHash) return json({ ok: false, error: 'unauthorized' }, 401);
      const mailId = String(body.mailId || '');
      let claimed = [];
      if (mailId === '*') {
        claimed = rec.inbox.slice();
        rec.inbox = [];
      } else {
        const idx = rec.inbox.findIndex(m => m.id === mailId);
        if (idx >= 0) claimed = rec.inbox.splice(idx, 1);
      }
      await this.ctx.storage.put('record', rec);
      return json({ ok: true, claimed, inbox: rec.inbox });
    }

    return json({ ok: false, error: 'not_found' }, 404);
  }
}

// =====================================================================================================
// Durable Object 2: WorldRoom（房間廣播、即時位置同步、聊天與協作事件）
// =====================================================================================================
export class WorldRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  getPeers() {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.id && !a.gone) out.push(a);
    }
    return out;
  }

  broadcast(payload, excludeId) {
    const msg = typeof payload === 'string' ? payload : JSON.stringify(payload);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const a = ws.deserializeAttachment();
        if (!a || a.gone || (excludeId && a.id === excludeId)) continue;
        ws.send(msg);
      } catch { /* closed */ }
    }
  }

  // 外觀卡：這個頻道手上的（storage 的 av:名字）；只讀 storage，不讓別人的訊息插進來
  async held(ids) {
    const out = {};
    for (let i = 0; i < ids.length; i += 128) for (const [k, v] of await this.ctx.storage.get(ids.slice(i, i + 128).map(n => 'av:' + n))) if (v) out[k.slice(3)] = v;
    return out;
  }
  // 手上沒有的去帳號裡拿，拿到就當成他剛換上的送給這一個連線。等的時候本人可能已經送來新的：以手上的為準
  async sendCards(ws, ids) {
    const got = await this.held(ids), miss = ids.filter(i => !got[i]);
    if (miss.length) {
      const far = {}; await Promise.all(miss.map(async i => { far[i] = await this.cardOf(i); }));
      Object.assign(got, far, await this.held(miss));
    }
    for (const i of ids) if (got[i]) { try { ws.send(JSON.stringify({ t: 'look', id: i, v: got[i] })); } catch { return; } }
  }
  // 一條連線十秒內最多幾次（只記在記憶體，休眠後重算）
  often(ws, k, max) {
    if (!this.freq) this.freq = new WeakMap();
    const m = this.freq.get(ws) || {}, now = Date.now(), q = m[k] && now - m[k].t < 10000 ? m[k] : { t: now, n: 0 };
    q.n++; m[k] = q; this.freq.set(ws, m); return q.n > max;
  }
  async cardOf(id) {
    try { const d = await (await playerStub(this.env, id).fetch(new Request('https://do/card'))).json(); return okCard(d && d.v); } catch { return ''; }
  }

  // 區域主持：每個野外區域（與世界首領 'wb'）由一位玩家的電腦負責生成與驅動怪物，其他人看到的是同一群怪。
  // 主持名單記在各連線的 attachment（hz），Durable Object 休眠後仍在。
  zones() {
    const out = {};
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && !a.gone && Array.isArray(a.hz)) for (const k of a.hz) out[k] = a.id;
    }
    return out;
  }
  setZone(k, id) {
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a) continue;
      const has = Array.isArray(a.hz) && a.hz.includes(k);
      if (has && (a.id !== id || a.gone)) { a.hz = a.hz.filter(z => z !== k); ws.serializeAttachment(a); }
      else if (!has && !a.gone && a.id === id) { a.hz = (a.hz || []).concat(k).slice(-60); ws.serializeAttachment(a); }
    }
    this.broadcast({ t: 'zh', k, h: id || null });
  }

  // 離場（斷線、關閉、被新登入取代）：只廣播一次
  drop(ws) {
    const a = ws.deserializeAttachment();
    if (!a || !a.id || a.gone) return;
    a.gone = true; const hz = a.hz || []; a.hz = [];
    ws.serializeAttachment(a);
    if (this.findWsById(a.id)) return;             // 同一 ID 已用新連線回來
    this.broadcast({ t: 'leave', id: a.id, name: a.name, hz }, a.id);
  }

  // 另一台電腦要登入同一 ID：請舊電腦立刻上傳存檔（最多等 2.5 秒），再請它離線
  async takeover(id) {
    const old = this.ctx.getWebSockets().filter(ws => { const a = ws.deserializeAttachment(); return a && a.id === id && !a.gone; });
    if (!old.length) return;
    if (!this.waiters) this.waiters = new Map();
    await new Promise(res => {
      const t = setTimeout(res, 2500);
      this.waiters.set(id, () => { clearTimeout(t); res(); });
      for (const ws of old) { try { ws.send('{"t":"saveNow"}'); } catch { /* closed */ } }
    });
    this.waiters.delete(id);
    for (const ws of old) {
      try { ws.send(JSON.stringify({ t: 'kicked', reason: 'same_id_login' })); } catch { /* closed */ }
      this.drop(ws);
      try { ws.close(4000, 'replaced'); } catch { /* closed */ }
    }
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/takeover') { await this.takeover((await req.json()).id); return json({ ok: true }); }
    if (url.pathname === '/gm/deliver') {           // GM 指令：對象在這個頻道就即時送達
      const b = await req.json(), t = this.findWsById(b.to);
      if (!t) return json({ ok: false });
      try { t.ws.send(JSON.stringify(b.msg)); return json({ ok: true, name: t.a.name }); } catch { return json({ ok: false }); }
    }
    if (url.pathname === '/online') {
      return json({ ok: true, peers: this.getPeers() });
    }
    if (req.headers.get('Upgrade') !== 'websocket') {
      return json({ ok: false, error: 'expected_websocket' }, 426);
    }

    const id = url.searchParams.get('id');
    const displayName = url.searchParams.get('displayName') || id;
    const room = url.searchParams.get('room') || 'global';

    let card = await this.cardOf(id);              // 帳號裡的那一份最新（也許在別的頻道、別台電腦換過）；拿不到就用這個頻道手上的
    if (card) await this.ctx.storage.put('av:' + id, card); else card = await this.ctx.storage.get('av:' + id) || '';

    // 同一裝置重連：舊連線可能還沒被判定斷線，直接取代（不必通知，也不廣播離開）
    let hz = [];
    for (const oldWs of this.ctx.getWebSockets()) {
      const oa = oldWs.deserializeAttachment();
      if (oa && oa.id === id && !oa.gone) {
        hz = hz.concat(oa.hz || []); oa.gone = true; oa.hz = []; oldWs.serializeAttachment(oa);
        try { oldWs.send(JSON.stringify({ t: 'kicked', reason: 'reconnected' })); oldWs.close(4000, 'replaced'); } catch { /* closed */ }
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const now = Date.now();
    const meta = {
      id,
      name: displayName,
      room,
      x: 0, y: 0, z: 0, yaw: 0, air: 0, mv: 0,
      state: 'idle',
      realm: '凡人境',
      lv: 1,
      hp: 100,
      hpMax: 100,
      sect: '',
      el: '',
      weapon: '',
      robe: '',
      partyId: '',
      sp: '', look: '', busy: 0,
      gm: url.searchParams.get('gm') === '1' ? 1 : 0,
      hz: [...new Set(hz)],
      ts: now
    };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(meta);

    const peers = this.getPeers().filter(p => p.id !== id);
    const avs = await this.held(peers.map(p => p.id));      // 已在線的人的外觀
    for (const p of peers) if (avs[p.id]) p.av = avs[p.id];
    server.send(JSON.stringify({ t: 'welcome', self: meta, peers, zones: this.zones(), serverTs: now, auraEpoch: Math.floor(now / 300000) }));
    this.broadcast({ t: 'join', p: card ? { ...meta, av: card } : meta }, id);

    const miss = peers.filter(p => !p.av).map(p => p.id).slice(0, 12);      // 手上沒有的：welcome 送出以後再補
    if (miss.length) this.ctx.waitUntil(this.sendCards(server, miss));

    return new Response(null, { status: 101, webSocket: client });
  }

  findWsById(targetId) {
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.id === targetId && !a.gone) return { ws, a };
    }
    return null;
  }

  async webSocketMessage(ws, raw) {
    if ((raw.length || raw.byteLength || 0) > 70000) return;
    let msg = null;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    const a = ws.deserializeAttachment();
    if (!a || !a.id) return;
    if (msg.t === 'saved') { const w = this.waiters && this.waiters.get(a.id); if (w) w(); return; }
    if (a.gone) return;
    const now = Date.now();

    if (msg.t === 'ping') {
      try { ws.send(JSON.stringify({ t: 'pong', ts: now })); } catch {}
      return;
    }

    if (msg.t === 'pos') {
      if (Number.isFinite(+msg.x)) a.x = +(+msg.x).toFixed(2);
      if (Number.isFinite(+msg.y)) a.y = +(+msg.y).toFixed(2);
      if (Number.isFinite(+msg.z)) a.z = +(+msg.z).toFixed(2);
      if (Number.isFinite(+msg.yaw)) a.yaw = +(+msg.yaw).toFixed(3);
      if (Number.isFinite(+msg.air)) a.air = +(+msg.air).toFixed(2);
      if (Number.isFinite(+msg.mv)) a.mv = +(+msg.mv).toFixed(2);
      if (typeof msg.state === 'string') a.state = msg.state.slice(0, 12);
      if (typeof msg.realm === 'string') a.realm = msg.realm.slice(0, 16);
      if (Number.isFinite(+msg.lv)) a.lv = Math.max(1, Math.min(999, Math.floor(+msg.lv)));
      if (Number.isFinite(+msg.hp)) a.hp = Math.max(0, Math.floor(+msg.hp));
      if (Number.isFinite(+msg.hpMax)) a.hpMax = Math.max(1, Math.floor(+msg.hpMax));
      if (typeof msg.sect === 'string') a.sect = msg.sect.slice(0, 16);
      if (typeof msg.el === 'string') a.el = msg.el.slice(0, 12);
      if (typeof msg.weapon === 'string') a.weapon = msg.weapon.slice(0, 20);
      if (typeof msg.robe === 'string') a.robe = msg.robe.slice(0, 20);
      if (typeof msg.partyId === 'string') a.partyId = msg.partyId.slice(0, 32);
      if (typeof msg.sp === 'string') a.sp = msg.sp.slice(0, 24);
      if (typeof msg.look === 'string') a.look = msg.look.slice(0, 80);
      a.busy = msg.busy ? 1 : 0;
      a.ts = now;
      ws.serializeAttachment(a);
      const { hz, ...pub } = a;
      this.broadcast({ t: 'pos', p: pub }, a.id);
      return;
    }

    if (msg.t === 'look') {                        // 本人的造型與兵器：記住（後來的人在 welcome 裡拿到），轉給其他人
      const v = okCard(msg.v); if (!v || this.often(ws, 'look', 12)) return;
      // 連線附掛資料上限只有 2 KB，造型放在 storage；同一份也存進帳號
      const old = await this.ctx.storage.get('av:' + a.id);
      if (old !== v) { await this.ctx.storage.put('av:' + a.id, v); this.broadcast({ t: 'look', id: a.id, v }, a.id); }
      try { await doPost(playerStub(this.env, a.id), '/card', { v }); } catch { /* 下次存檔會再帶一次 */ }
      return;
    }

    if (msg.t === 'lookOf') {                      // 手上沒有某些人的外觀：來要
      if (this.often(ws, 'lookOf', 15)) return;
      const on = new Set(this.getPeers().map(p => p.id));
      const ids = [...new Set((Array.isArray(msg.ids) ? msg.ids : []).slice(0, 12).map(i => normName(String(i || ''))).filter(i => i && on.has(i)))];
      if (ids.length) await this.sendCards(ws, ids);
      return;
    }

    if (msg.t === 'act') {                         // 玩家之間的邀請與回覆（比試、交易、傳功、雙修）：只轉給指定的人
      const to = normName(msg.to || ''), target = to ? this.findWsById(to) : null;
      const op = String(msg.op || '').slice(0, 12);
      const d = msg.d && typeof msg.d === 'object' && JSON.stringify(msg.d).length <= 600 ? msg.d : {};
      if (target && op) { try { target.ws.send(JSON.stringify({ t: 'act', op, from: a.id, fromName: a.name, d, ts: now })); } catch {} }
      else {                                       // 對方不在線：讓寄的一方知道，好收回
        const back = { ask: 'no', yes: 'cancel', deliver: 'bounce' }[op];
        if (back) { try { ws.send(JSON.stringify({ t: 'act', op: back, from: to, fromName: to, d: { k: d.k, id: d.id, why: 'busy' } })); } catch {} }
      }
      return;
    }

    if (msg.t === 'chat') {
      const text = String(msg.text || '').trim().slice(0, 120);
      if (!text) return;
      const ch = msg.ch === 'nearby' ? 'nearby' : 'world';
      const payload = JSON.stringify({ t: 'chat', ch, id: a.id, name: a.name, x: a.x, z: a.z, text, ts: now });
      if (ch === 'nearby') {
        for (const sw of this.ctx.getWebSockets()) {
          try {
            const pa = sw.deserializeAttachment();
            if (!pa || pa.gone) continue;
            if (pa.id === a.id || Math.hypot((pa.x || 0) - (a.x || 0), (pa.z || 0) - (a.z || 0)) <= 50) sw.send(payload);
          } catch {}
        }
      } else {
        this.broadcast(payload);
      }
      return;
    }

    if (msg.t === 'sectChat') {
      const text = String(msg.text || '').trim().slice(0, 120);
      if (!text) return;
      const sect = String(msg.sect || a.sect || '').trim().slice(0, 16);
      const payload = JSON.stringify({ t: 'sectChat', id: a.id, name: a.name, sect, text, ts: now });
      let sent = 0;
      for (const sw of this.ctx.getWebSockets()) {
        try {
          const pa = sw.deserializeAttachment();
          if (!pa || pa.gone) continue;
          if (!sect || pa.sect === sect || pa.id === a.id) { sw.send(payload); sent++; }
        } catch {}
      }
      if (!sent) this.broadcast(payload);
      return;
    }

    if (msg.t === 'whisper') {
      const to = normName(msg.to);
      const text = String(msg.text || '').trim().slice(0, 140);
      if (!to || !text) return;
      const target = this.findWsById(to);
      if (target) {
        try { target.ws.send(JSON.stringify({ t: 'whisper', from: a.id, fromName: a.name, to, text, ts: now })); } catch {}
        try { ws.send(JSON.stringify({ t: 'whisperSent', to, text, ts: now })); } catch {}
      } else {
        let saved = false;
        try {
          const tStub = this.env.PLAYER_RECORD.get(this.env.PLAYER_RECORD.idFromName(to));
          const pr = await tStub.fetch(new Request('https://do/social/inbox-push', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'whisper', from: a.id, fromName: a.name, text, ts: now })
          }));
          saved = pr.ok;
        } catch {}
        try { ws.send(JSON.stringify({ t: 'whisperOffline', to, saved, text, ts: now })); } catch {}
      }
      return;
    }

    if (msg.t === 'party') {
      const op = String(msg.op || '').slice(0, 16);
      const to = normName(msg.to || '');
      const partyId = String(msg.partyId || a.partyId || '').slice(0, 32);
      const members = Array.isArray(msg.members) ? msg.members.map(m => normName(String(m || ''))).filter(Boolean).slice(0, 4) : [];
      if (op === 'sync') { a.partyId = partyId; ws.serializeAttachment(a); }
      if (op === 'leave') { a.partyId = ''; ws.serializeAttachment(a); }
      const out = JSON.stringify({
        t: 'party', op, from: a.id, fromName: a.name, to, partyId,
        members, text: msg.text ? String(msg.text).trim().slice(0, 120) : '', ts: now
      });
      if (op === 'invite' || op === 'accept' || op === 'decline') {
        const target = to ? this.findWsById(to) : null;
        if (target) { try { target.ws.send(out); } catch {} }
      } else {
        const mSet = new Set(members);
        for (const sw of this.ctx.getWebSockets()) {
          try {
            const pa = sw.deserializeAttachment();
            if (!pa || pa.gone) continue;
            if (mSet.has(pa.id) || (partyId && pa.partyId === partyId) || pa.id === a.id) sw.send(out);
          } catch {}
        }
      }
      return;
    }

    if (msg.t === 'duel') {
      const to = normName(msg.to || '');
      const target = to ? this.findWsById(to) : null;
      if (target) {
        try {
          target.ws.send(JSON.stringify({
            t: 'duel', op: String(msg.op || '').slice(0, 16), from: a.id, fromName: a.name,
            dmg: Number.isFinite(+msg.dmg) ? Math.max(0, Math.floor(+msg.dmg)) : 0,
            hp: Number.isFinite(+msg.hp) ? Math.max(0, Math.floor(+msg.hp)) : 0,
            winner: msg.winner ? String(msg.winner).slice(0, 24) : '', ts: now
          }));
        } catch {}
      }
      return;
    }

    if (msg.t === 'fx') {
      const n = v => (Number.isFinite(+v) ? +(+v).toFixed(2) : 0);
      this.broadcast({
        t: 'fx', id: a.id, name: a.name, kind: String(msg.kind || 'swing').slice(0, 16), sk: String(msg.sk || '').slice(0, 24),
        x: n(msg.x), y: n(msg.y), z: n(msg.z), yaw: n(msg.yaw), tx: n(msg.tx), tz: n(msg.tz), ct: n(msg.ct), c: n(msg.c), ts: now
      }, a.id);
      return;
    }

    // ---- 共同打怪 ----
    // en：區域主持者的怪物快照／事件 → 同一空間、附近的玩家（all＝世界首領，全頻道）
    if (msg.t === 'en') {
      const out = JSON.stringify({ t: 'en', from: a.id, i: msg.i, s: msg.s, v: msg.v });
      if (out.length > 60000) return;
      for (const sw of this.ctx.getWebSockets()) {
        try {
          const pa = sw.deserializeAttachment();
          if (!pa || pa.gone || pa.id === a.id || (pa.sp || '') !== (a.sp || '')) continue;
          if (msg.all || Math.hypot(pa.x - a.x, pa.z - a.z) <= 340) sw.send(out);
        } catch { /* closed */ }
      }
      return;
    }
    // eh：我打中了別人主持的怪（傷害、異常狀態） → 主持者；eq：請主持者補送怪物資料
    if (msg.t === 'eh' || msg.t === 'eq') {
      const t = this.findWsById(String(msg.to || '').slice(0, 32));
      if (t) { try { t.ws.send(JSON.stringify({ t: msg.t, from: a.id, h: msg.h, st: msg.st, n: msg.n })); } catch { /* closed */ } }
      return;
    }
    if (msg.t === 'z') {
      const k = String(msg.k || '').slice(0, 32), host = this.zones()[k];
      if (!k) return;
      if (msg.op === 'claim') {
        if (!host) this.setZone(k, a.id);
        else ws.send(JSON.stringify({ t: 'zh', k, h: host }));
      } else if (msg.op === 'take' && a.gm) this.setZone(k, a.id);
      else if (host === a.id && msg.op === 'free') this.setZone(k, null);
      else if (host === a.id && msg.op === 'give') {
        const to = String(msg.to || '');
        this.setZone(k, this.findWsById(to) ? to : null);
      }
      return;
    }

    // ---- GM（a.gm 只在伺服器驗證 GM 帳號後由伺服器寫入，客戶端無法自稱）----
    if (msg.t === 'gmr') {                            // 玩家回報自己的數值 → 只轉給 GM
      const t = this.findWsById(normName(String(msg.to || '')));
      if (t && t.a.gm) { try { t.ws.send(JSON.stringify({ t: 'gmr', from: a.id, name: a.name, data: msg.data })); } catch { /* closed */ } }
      return;
    }
    if (msg.t === 'gm') {
      if (!a.gm) return;
      await this.gmCommand(ws, a, msg);
    }
  }

  async gmCommand(ws, a, msg) {
    const reply = o => { try { ws.send(JSON.stringify({ t: 'gmAck', op: msg.op, rid: msg.rid, ...o })); } catch { /* closed */ } };
    const op = String(msg.op || '');
    if (op === 'say') {
      const text = String(msg.text || '').trim().slice(0, 120);
      if (text) this.broadcast({ t: 'gmSay', text, name: a.name });
      return reply({ ok: !!text });
    }
    const to = normName(String(msg.to || ''));
    if (!to) return reply({ ok: false, error: 'invalid_name' });
    const stub = playerStub(this.env, to);
    if (op === 'resetpw') return reply({ to, ...(await (await doPost(stub, '/gm/resetpw', {})).json()) });
    const pk = await (await doPost(stub, '/gm/peek', {})).json();
    if (!pk.ok) return reply({ ok: false, to, error: 'not_found' });
    const deliver = async m => {
      const here = this.findWsById(to);
      if (here) { try { here.ws.send(JSON.stringify(m)); return true; } catch { return false; } }
      if (pk.lastRoom === a.room) return false;
      const r = await (await doPost(roomStub(this.env, pk.lastRoom), '/gm/deliver', { to, msg: m })).json().catch(() => ({}));
      return !!r.ok;
    };
    if (op === 'peek') {
      const here = !!this.findWsById(to);
      if (here) await deliver({ t: 'gmcmd', cmd: { op: 'report', to: a.id } });
      return reply({ ok: true, to, name: pk.name, online: here, savedAt: pk.savedAt, meta: pk.meta, queued: pk.queued, data: pk.data });
    }
    if (op === 'kick') {
      const t = this.findWsById(to);
      if (!t) return reply({ ok: false, to, error: 'offline' });
      try { t.ws.send(JSON.stringify({ t: 'kicked', reason: 'gm' })); } catch { /* closed */ }
      this.drop(t.ws);
      try { t.ws.close(4001, 'gm'); } catch { /* closed */ }
      return reply({ ok: true, to, name: pk.name });
    }
    if (op === 'cmd' && msg.cmd && typeof msg.cmd === 'object') {
      const cmd = msg.cmd;
      if (JSON.stringify(cmd).length > 4000) return reply({ ok: false, error: 'too_large' });
      if (await deliver({ t: 'gmcmd', cmd })) return reply({ ok: true, to, name: pk.name, how: 'live' });
      if (cmd.live) return reply({ ok: false, to, name: pk.name, error: 'offline' });
      return reply({ to, how: 'queued', ...(await (await doPost(stub, '/gm/queue', { cmd })).json()) });
    }
    reply({ ok: false, error: 'invalid_op' });
  }

  async webSocketClose(ws, code, reason) {
    this.drop(ws);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, reason); } catch { /* already closed */ }
  }

  async webSocketError(ws) {
    this.drop(ws);
  }
}
