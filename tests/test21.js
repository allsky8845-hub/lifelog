// 서버 함수(nanal)의 계산: 달력 구독 파일, 때가 된 알람, 알림용 서명(VAPID)
const path=require('path');const errs=[];
(async()=>{
 const L=await import(path.join(__dirname,'..','supabase','functions','nanal','index.ts'));
 const rows=[
  {user_id:'u1',date:'2026-01-10',entries:[{id:'g1_2026-01-10',t:'ev',title:'연수',grp:'g1',from:'2026-01-10',to:'2026-01-12',time:'09:00',alarm:10},{id:'a',t:'fit',ex:'벤치'}]},
  {user_id:'u1',date:'2026-01-11',entries:[{id:'g1_2026-01-11',t:'ev',title:'연수',grp:'g1',from:'2026-01-10',to:'2026-01-12',time:'09:00',alarm:10},{id:'t1',t:'todo',title:'성적 입력, 마감',done:true},{id:'s1',t:'sch',k:'plan',title:'방학식'},{id:'s2',t:'sch',k:'tt'}]},
  {user_id:'u1',date:'2026-01-12',entries:[{id:'g1_2026-01-12',t:'ev',title:'연수',grp:'g1',from:'2026-01-10',to:'2026-01-12',time:'09:00',alarm:10},{id:'t2',t:'todo',title:'우유',time:'18:30',alarm:0}]},
 ];
 const ev=L.feedEvents(rows);
 console.log('events',ev.map(e=>e.title+':'+e.date+'~'+e.to).join(' | '));
 if(ev.length!==4)errs.push('feed should merge span and drop fit/tt: '+ev.length);
 const ics=L.icsFeed(ev,Date.UTC(2026,0,1));
 for(const k of ['X-WR-CALNAME:나날','DTSTART;TZID=Asia/Seoul:20260110T090000','DTEND;TZID=Asia/Seoul:20260112T100000','TRIGGER:-PT10M','SUMMARY:✓ 성적 입력\\, 마감','DTSTART;VALUE=DATE:20260111','DTEND;VALUE=DATE:20260112','SUMMARY:방학식','DTSTART;TZID=Asia/Seoul:20260112T183000','TRIGGER:-PT0M'])if(!ics.includes(k))errs.push('ics missing '+k);
 if((ics.match(/BEGIN:VEVENT/g)||[]).length!==4)errs.push('vevent count');
 if(ics.split('\r\n').some(l=>Buffer.byteLength(l)>75))errs.push('line too long');
 // 알람: 연수 1/10 09:00 10분 전 = 08:50 KST = 1/9 23:50 UTC
 const at=Date.UTC(2026,0,9,23,50);
 let d=L.dueAlarms(rows,at);console.log('due',JSON.stringify(d));
 if(d.length!==1||d[0].key!=='g1_2026-01-10@'+at||d[0].title!=='09:00 연수'||d[0].body!=='일정 · 10분 전')errs.push('due at 08:50');
 if(L.dueAlarms(rows,at-60000).length)errs.push('too early');
 if(L.dueAlarms(rows,at+11*60000).length)errs.push('too late');
 // 둘째 날 같은 시각에는 안 울려요(여러 날 일정은 첫날만)
 if(L.dueAlarms(rows,at+86400000).length)errs.push('span second day rang');
 // 할 일 정시 알람
 d=L.dueAlarms(rows,Date.UTC(2026,0,12,9,30,10));if(d.length!==1||d[0].body!=='할 일 · 정시')errs.push('todo on time');
 // 날짜 계산
 if(L.kstDate(Date.UTC(2026,0,9,15,0))!=='2026-01-10')errs.push('kstDate');
 if(L.addDays('2026-12-31',1)!=='2027-01-01')errs.push('addDays');
 // VAPID 서명이 공개 열쇠로 검증되는지
 const st=globalThis.crypto.subtle;
 const v=await L.newVapid(st);
 if(!/^[A-Za-z0-9_-]{87}$/.test(v.pub))errs.push('pub key shape '+v.pub.length);
 const h=await L.vapidAuth('https://fcm.googleapis.com/fcm/send/abc',v,'https://x/',Date.now(),st);
 const m=h.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
 if(!m)errs.push('auth header shape');else{
  const b=s=>Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'),'base64');
  const claims=JSON.parse(b(m[2]).toString());
  if(claims.aud!=='https://fcm.googleapis.com')errs.push('aud');
  const pub=await st.importKey('raw',b(m[4]),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const ok=await st.verify({name:'ECDSA',hash:'SHA-256'},pub,b(m[3]),Buffer.from(m[1]+'.'+m[2]));
  console.log('vapid verify',ok);if(!ok)errs.push('signature');
 }
 console.log('errs',JSON.stringify(errs));
})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
