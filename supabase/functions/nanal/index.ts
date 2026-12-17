// 나날 서버 함수 (Supabase Edge Function, 이름: nanal, JWT 확인 끔)
// 파일 하나로 되어 있어서 Supabase 대시보드의 함수 편집기에 통째로 붙여 넣어 올릴 수 있어요.
//  ?feed=열쇠   구글 캘린더가 구독하는 달력(.ics). 할 일·일정·학교 일정이 들어가요.
//  ?vapid=1     휴대폰 알림 구독에 쓰는 공개 열쇠. 처음 부를 때 함수 안에서 만들어 DB에 둬요.
//  ?tick=1      1분마다 pg_cron이 불러요. 때가 된 알람을 기기마다 푸시로 보내요.
//  POST {endpoint}  알림을 받은 기기(서비스 워커)가 보여 줄 알람 내용을 가져가요.
// 비밀값은 코드에 없어요. SUPABASE_URL과 서비스 키는 Supabase가 함수 환경변수로 넣어 줘요.
// 위쪽 계산 함수들은 tests/test21.js가 Node로 시험해요. 그래서 타입 표기 없이 써요.

// ---------- 계산 ----------
const pad = n => String(n).padStart(2, '0');
const KST = 9 * 3600000;

// 한국 날짜·시각을 실제 시각(ms)으로
export function kstMs(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = (time || '00:00').split(':').map(Number);
  return Date.UTC(y, m - 1, d, h, mi) - KST;
}
// 실제 시각(ms)에서 한국 날짜 'YYYY-MM-DD'
export function kstDate(ms) {
  const t = new Date(ms + KST);
  return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
}
export function addDays(date, n) { return kstDate(kstMs(date, '12:00') + n * 86400000); }

const okTime = t => /^\d{1,2}:\d\d$/.test(t || '') ? t.padStart(5, '0') : '';
const isTD = t => t === 'todo' || t === 'ev';

// 달력에 내보낼 기록인지: 할 일, 일정, 학교 일정
export function feedable(e) { return isTD(e.t) || (e.t === 'sch' && e.k === 'plan'); }

// days 행들 → 달력 항목 목록(여러 날 일정은 하나로 합쳐요)
export function feedEvents(rows) {
  const seen = new Set(), out = [];
  for (const r of rows) for (const e of r.entries || []) {
    if (!feedable(e)) continue;
    const multi = e.grp && e.from && e.to && e.to > e.from;
    const id = multi ? e.grp : (e.id || r.date + '-' + out.length);
    if (seen.has(id)) continue; seen.add(id);
    const time = okTime(e.time);
    const alarm = isTD(e.t) && time && e.alarm != null && e.alarm !== '' && +e.alarm >= 0 ? +e.alarm : null;
    out.push({ id, title: (e.title || (e.t === 'todo' ? '할 일' : '일정')).trim(), date: multi ? e.from : r.date, to: multi ? e.to : r.date, time, alarm, note: (e.note || '').trim(), done: !!e.done });
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

const ymd = s => s.replace(/-/g, '');
const esc = v => String(v).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
function fold(line) {
  const bl = t => new TextEncoder().encode(t).length;
  if (bl(line) <= 74) return line;
  const out = []; let cur = '', n = 0;
  for (const ch of line) { const k = bl(ch); if (n + k > (out.length ? 73 : 74)) { out.push(cur); cur = ''; n = 0 } cur += ch; n += k }
  out.push(cur); return out.join('\r\n ');
}

// 구독용 달력 파일(.ics) 전체
export function icsFeed(events, nowMs = Date.now()) {
  const stamp = new Date(nowMs).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//nanal//ko', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:나날', 'X-WR-TIMEZONE:Asia/Seoul', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE'];
  for (const c of events) {
    let a, b;
    if (c.time) {
      const f = ms => { const t = new Date(ms + KST); return ymd(kstDate(ms)) + 'T' + pad(t.getUTCHours()) + pad(t.getUTCMinutes()) + '00' };
      a = 'DTSTART;TZID=Asia/Seoul:' + f(kstMs(c.date, c.time)); b = 'DTEND;TZID=Asia/Seoul:' + f(kstMs(c.to, c.time) + 3600000);
    } else { a = 'DTSTART;VALUE=DATE:' + ymd(c.date); b = 'DTEND;VALUE=DATE:' + ymd(addDays(c.to, 1)); }
    L.push('BEGIN:VEVENT', 'UID:' + esc(c.id) + '@nanal', 'DTSTAMP:' + stamp, a, b, 'SUMMARY:' + esc((c.done ? '✓ ' : '') + c.title));
    if (c.note) L.push('DESCRIPTION:' + esc(c.note));
    if (c.alarm != null && !c.done) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(c.title), 'TRIGGER:-PT' + c.alarm + 'M', 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

const ALN = { 0: '정시', 60: '1시간 전', 1440: '하루 전' };
const alarmTxt = n => ALN[n] || (n + '분 전');

// 지금 울려야 할 알람들. 앱 안의 알람과 같은 열쇠(id@시각)를 써서 같은 알림이 두 번 뜨지 않게 해요.
// 너무 늦은 알람(10분 넘게 지난 것)은 건너뛰어요.
export function dueAlarms(rows, nowMs = Date.now(), lateMs = 10 * 60000, earlyMs = 30000) {
  const out = [];
  for (const r of rows) for (const e of r.entries || []) {
    if (!isTD(e.t) || e.alarm == null || e.alarm === '' || !(+e.alarm >= 0)) continue;
    const time = okTime(e.time); if (!time) continue;
    if (e.grp && e.from && r.date !== e.from) continue;
    if (e.t === 'todo' && e.done) continue;
    const when = kstMs(r.date, time) - (+e.alarm) * 60000;
    if (when > nowMs + earlyMs || when <= nowMs - lateMs) continue;
    out.push({ key: e.id + '@' + when, user_id: r.user_id, title: time + ' ' + (e.title || (e.t === 'todo' ? '할 일' : '일정')), body: (e.t === 'todo' ? '할 일' : '일정') + ' · ' + alarmTxt(+e.alarm), at: when });
  }
  return out;
}

// ---- 웹 푸시(VAPID) ----
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8 = s => new TextEncoder().encode(s);

// 새 열쇠 한 쌍. 비밀 쪽(jwk)은 데이터베이스에만 두고 밖으로 내보내지 않아요.
export async function newVapid(subtle = crypto.subtle) {
  const k = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { jwk: await subtle.exportKey('jwk', k.privateKey), pub: b64u(await subtle.exportKey('raw', k.publicKey)) };
}

// 푸시 서버에 보낼 Authorization 헤더 값
export async function vapidAuth(endpoint, cfg, sub, nowMs = Date.now(), subtle = crypto.subtle) {
  const key = await subtle.importKey('jwk', cfg.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(utf8(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(nowMs / 1000) + 12 * 3600, sub })));
  const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(head + '.' + body));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + cfg.pub;
}

// ---------- 서버 ----------

let db;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const SUB = 'https://allsky8845-hub.github.io/lifelog/';
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { ...CORS, 'content-type': 'application/json' } });

async function vapidCfg() {
  let { data } = await db.from('push_config').select('jwk,pub').eq('id', 1).maybeSingle();
  if (!data) {
    const k = await newVapid();
    await db.from('push_config').upsert({ id: 1, ...k }, { onConflict: 'id', ignoreDuplicates: true });
    ({ data } = await db.from('push_config').select('jwk,pub').eq('id', 1).maybeSingle());
  }
  return data;
}

async function feed(key) {
  if (!/^[A-Za-z0-9_-]{32,}$/.test(key)) return new Response('not found', { status: 404 });
  const { data: fk } = await db.from('feed_keys').select('user_id').eq('key', key).maybeSingle();
  if (!fk) return new Response('not found', { status: 404 });
  const today = kstDate(Date.now());
  const { data: rows, error } = await db.from('days').select('date,entries').eq('user_id', fk.user_id)
    .gte('date', addDays(today, -60)).lte('date', addDays(today, 400)).order('date').limit(1000);
  if (error) return new Response('error', { status: 500 });
  return new Response(icsFeed(feedEvents(rows || [])), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
}

async function tick() {
  const { data: subs } = await db.from('push_subs').select('endpoint,user_id');
  if (!subs?.length) return json({ sent: 0 });
  const users = [...new Set(subs.map(s => s.user_id))];
  const today = kstDate(Date.now());
  const { data: rows } = await db.from('days').select('user_id,date,entries').in('user_id', users)
    .gte('date', addDays(today, -1)).lte('date', addDays(today, 2));
  const due = dueAlarms(rows || []);
  let sent = 0;
  if (due.length) {
    // 같은 알람은 한 번만: 먼저 기록에 넣은 것만 보내요
    const { data: fresh } = await db.from('push_sent').upsert(due.map(a => ({ key: a.user_id + '|' + a.key, user_id: a.user_id })), { onConflict: 'key', ignoreDuplicates: true }).select('key');
    const ok = new Set((fresh || []).map(r => r.key));
    const todo = due.filter(a => ok.has(a.user_id + '|' + a.key));
    if (todo.length) {
      const cfg = await vapidCfg();
      for (const a of todo) for (const s of subs.filter(s => s.user_id === a.user_id)) {
        await db.from('push_queue').insert({ endpoint: s.endpoint, title: a.title, body: a.body, tag: a.key });
        try {
          const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: await vapidAuth(s.endpoint, cfg, SUB), TTL: '600', Urgency: 'high', 'Content-Length': '0' } });
          if (r.status === 404 || r.status === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint);
          else if (r.ok) sent++;
        } catch (_) { /* 다음 기기로 */ }
      }
    }
  }
  const old = new Date(Date.now() - 86400000).toISOString();
  await db.from('push_queue').delete().lt('created_at', old);
  await db.from('push_sent').delete().lt('created_at', new Date(Date.now() - 3 * 86400000).toISOString());
  return json({ due: due.length, sent });
}

async function pending(endpoint) {
  if (!/^https:\/\//.test(endpoint || '')) return json({ items: [] });
  const since = new Date(Date.now() - 3600000).toISOString();
  const { data } = await db.from('push_queue').select('id,title,body,tag').eq('endpoint', endpoint).eq('seen', false).gte('created_at', since).order('id');
  const items = data || [];
  if (items.length) await db.from('push_queue').update({ seen: true }).in('id', items.map(i => i.id));
  return json({ items: items.map(({ title, body, tag }) => ({ title, body, tag })) });
}

if (globalThis.Deno) {
  const { createClient } = await import('jsr:@supabase/supabase-js@2');
  db = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  try {
    if (req.method === 'POST') { const b = await req.json().catch(() => ({})); return await pending(b.endpoint); }
    if (u.searchParams.has('feed')) return await feed(u.searchParams.get('feed') || '');
    if (u.searchParams.has('vapid')) { const c = await vapidCfg(); return json({ key: c.pub }); }
    if (u.searchParams.has('tick')) return await tick();
    return new Response('나날', { headers: CORS });
  } catch (_) { return json({ error: 'server' }, 500); }
});
}
