const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'').replace(/<link rel="stylesheet" href="https:[^"]+">/,'');
const DB={days:{},prefs:null},ST={};let authCb=null;const errs=[];
function q(table){const st={table,filters:{},op:'select',row:null,range:null};const api={
 select(){return api},eq(k,v){st.filters[k]=v;return api},order(){return api},range(a,b){st.range=[a,b];return api},
 upsert(row){st.op='upsert';st.row=row;return api},delete(){st.op='delete';return api},
 maybeSingle(){st.single=true;return api},
 then(res,rej){return Promise.resolve().then(()=>{
  if(table==='days'){
   if(st.op==='upsert'){DB.days[st.row.date]=JSON.parse(JSON.stringify(st.row));return {error:null}}
   if(st.op==='delete'){delete DB.days[st.filters.date];return {error:null}}
   let rows=Object.values(DB.days).filter(r=>Object.entries(st.filters).every(([k,v])=>r[k]===v));
   if(st.range)rows=rows.slice(st.range[0],st.range[1]+1);
   rows=JSON.parse(JSON.stringify(rows));
   return st.single?{data:rows[0]||null,error:null}:{data:rows,error:null};
  }
  if(table==='prefs'){if(st.op==='upsert'){DB.prefs=JSON.parse(JSON.stringify(st.row));return{error:null}}return {data:DB.prefs?{data:DB.prefs.data}:null,error:null}}
 }).then(res,rej)}};return api}
const mock={createClient(u,k,o){return{from:q,storage:{from(){return{upload:async(p,b)=>{ST[p]=b;return{error:null}},createSignedUrls:async(l)=>({data:l.map(p=>({path:p,signedUrl:'https://x/'+p}))})}}},
 auth:{onAuthStateChange(cb){authCb=cb;setTimeout(()=>cb('INITIAL_SESSION',{user:{id:'u1',email:'a@b.c'}}),5)},signOut:async()=>{authCb('SIGNED_OUT',null)},signInWithOtp:async()=>({error:null}),verifyOtp:async()=>({error:null})}}}};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://me.github.io/lifelog/',beforeParse(w){
 w.supabase=mock;w.localStorage.setItem('lifelog.cfg',JSON.stringify({url:'https://x.supabase.co',key:'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x'}));
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){setTimeout(()=>ok({coords:{latitude:37.5665,longitude:126.978}}),10)}}});
 w.fetch=async(u)=>({json:async()=>({name:'서울시청',address:{}}),blob:async()=>new w.Blob(['x'])});
 w.addEventListener('error',e=>errs.push(e.message));
 w.HTMLCanvasElement.prototype.getContext=()=>null;
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// 세트 마친 시각 자동 기록 + 운동 기록 글로 내보내기
const pad=n=>String(n).padStart(2,'0'),dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=dstr(new Date());
DB.prefs={user_id:'u1',data:{bw:70,ex:{'스쿼트':{kind:'w',n:3,at:Date.now()-3*864e5,d:'2026-01-01',last:[{w:40,r:10},{w:40,r:10}]}}}};
(async()=>{
 await sleep(80);
 click(d.querySelector('[data-act="new"]'));await sleep(30);
 click(d.querySelector('#exchips [data-ex="스쿼트"]'));await sleep(30);
 click(d.querySelector('[data-sdone="0"]'));await sleep(200);
 let e=(DB.days[today]?.entries||[]).find(x=>x.name==='스쿼트');
 console.log('live saved',!!e,'set1 t',!!e?.sets?.[0]?.t,'set2 t',!!e?.sets?.[1]?.t,'time',e?.time);
 if(!e||!e.sets[0].t||e.sets[1].t)errs.push('live save after set 1');
 await sleep(1100);
 click(d.querySelector('[data-sdone="1"]'));await sleep(200);
 e=(DB.days[today]?.entries||[]).find(x=>x.name==='스쿼트');
 console.log('stime',[...d.querySelectorAll('.stime')].map(x=>x.textContent).join(' | '));
 if(!e?.sets?.[1]?.t||e.sets[1].t<=e.sets[0].t)errs.push('set 2 time');
 if(!/간격/.test(d.querySelector('#sets').textContent))errs.push('no interval shown');
 click(d.querySelector('[data-act="save"]'));await sleep(200);
 const all=(DB.days[today]?.entries||[]).filter(x=>x.name==='스쿼트');
 const ex=DB.prefs.data.ex['스쿼트'];
 console.log('entries',all.length,'n',ex.n,'last',JSON.stringify(ex.last),'kept t',!!all[0]?.sets?.[1]?.t);
 if(all.length!==1)errs.push('duplicate entries '+all.length);
 if(ex.n!==4)errs.push('n should be 4, got '+ex.n);
 if(ex.last.some(s=>'t' in s))errs.push('last kept t');
 if(!all[0]?.sets?.[1]?.t)errs.push('final save dropped t');
 // 내보내기
 click(d.querySelector('[data-tab="set"]'));await sleep(30);
 const f=d.querySelector('#xp-from'),t=d.querySelector('#xp-to');
 if(!f||!t){errs.push('no export inputs')}else{f.value=today;t.value=today;click(d.querySelector('[data-act="set-fitx"]'));await sleep(300)}
 const txt=d.querySelector('#fitxbox textarea')?.value||'';
 console.log(txt);
 for(const k of ['# 나날 기록 '+today,'## '+today,'### 운동','#### 스쿼트','| 세트 | 무게 | 횟수 | 마친 시각 | 앞 세트와 간격 |','| 1 | 40kg | 10 |','최근 몸무게 70kg'])if(!txt.includes(k))errs.push('export missing '+k);
 console.log('errs',errs);process.exit(0);
})();
