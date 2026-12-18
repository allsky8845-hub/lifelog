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

// 기간을 골라 운동·음식·소비·할 일을 마크다운으로 내보내기
const D1='2026-12-01',D2='2026-12-02',D3='2026-12-05';
DB.prefs={user_id:'u1',data:{ex:{},bw:72}};
DB.days[D1]={user_id:'u1',date:D1,month:'2026-12',entries:[
 {id:'f1',t:'fit',name:'벤치프레스',kind:'w',time:'19:00',sets:[{w:60,r:8,t:Date.UTC(2026,11,1,10,0,0)},{w:60,r:7,t:Date.UTC(2026,11,1,10,3,0)}]},
 {id:'f2',t:'fit',name:'스쿼시',kind:'c',min:60},
 {id:'m1',t:'food',time:'12:10',meal:'점심',items:['김밥','라면']},
 {id:'s1',t:'spend',time:'12:30',cat:'식비',memo:'분식|집',amt:9000},
 {id:'t1',t:'todo',title:'성적 입력',done:true},
 {id:'g_'+D1,t:'ev',title:'연수',grp:'g',from:D1,to:D2,time:'09:00'}]};
DB.days[D2]={user_id:'u1',date:D2,month:'2026-12',entries:[{id:'g_'+D2,t:'ev',title:'연수',grp:'g',from:D1,to:D2,time:'09:00'},{id:'s2',t:'spend',cat:'교통',amt:1500}]};
DB.days[D3]={user_id:'u1',date:D3,month:'2026-12',entries:[{id:'f3',t:'fit',name:'데드리프트',kind:'w',sets:[{w:100,r:5}]}]};
(async()=>{
 await sleep(80);
 click($('[data-tab="set"]'));await sleep(30);
 const boxes=[...d.querySelectorAll('[data-xpk]')];
 if(boxes.map(b=>b.dataset.xpk).join()!=='fit,food,spend,td')errs.push('kind boxes');
 if(!boxes[0].checked||boxes.slice(1).some(b=>b.checked))errs.push('default only 운동');
 $('#xp-from').value=D1;$('#xp-to').value=D2;
 for(const b of boxes)b.checked=true;
 click($('[data-act="set-fitx"]'));await sleep(300);
 const md=$('#fitxbox textarea')?.value||'';console.log(md,'TOAST',d.querySelector('#toast,.toast')?.textContent);
 for(const k of ['# 나날 기록 2026-12-01 ~ 2026-12-02','- 담은 기록: 운동, 음식, 소비, 할 일·일정','- 소비 2건, 합계 10,500원','## 2026-12-01 (화)','#### 벤치프레스','| 2 | 60kg | 7 |','3분 0초','#### 스쿼시','- 유산소: 60분','### 음식','- 12:10 **점심**: 김밥, 라면','| 12:30 | 식비 | 분식\\|집 | 9,000원 |','**10,500원**'.replace('10,500','1,500'),'- [x] 할 일: 성적 입력','- 일정: 09:00 연수 (2026-12-01 ~ 2026-12-02)','## 2026-12-02 (수)'])if(!md.includes(k))errs.push('md missing '+k);
 if((md.match(/연수/g)||[]).length!==1)errs.push('span listed twice');
 if(md.includes('데드리프트'))errs.push('outside range included');
 if(JSON.parse(w.localStorage.getItem('lifelog.xpk')||'[]').length!==4)errs.push('kinds not remembered');
 // 파일로 받기
 let blob=null;w.URL.createObjectURL=b=>{blob=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};
 const mdBtn=$('[data-act="set-fitmd"]');if(!mdBtn||mdBtn.hidden)errs.push('no md button');else{click(mdBtn);await sleep(20)}
 if(!blob||!/markdown/.test(blob.type))errs.push('md download');
 // 종류를 하나도 고르지 않으면 막기
 for(const b of d.querySelectorAll('[data-xpk]'))b.checked=false;
 const before=md;click($('[data-act="set-fitx"]'));await sleep(200);
 if(($('#fitxbox textarea')?.value||'')!==before)errs.push('ran with no kinds');
 console.log('errs',JSON.stringify(errs));process.exit(0);
})();
