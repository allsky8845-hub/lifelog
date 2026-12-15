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

// 운동 입력: 지난번 운동한 날의 종목이 연한 색(prev)으로 보이는지
const pad=n=>String(n).padStart(2,'0'),dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=new Date(),ago=n=>{const d=new Date(today);d.setDate(d.getDate()-n);return dstr(d)};
const S=[{w:40,r:10}];
DB.prefs={user_id:'u1',data:{ex:{
 '스쿼트':{kind:'w',n:3,at:Date.now()-3*864e5,d:ago(3),last:S},
 '벤치프레스':{kind:'w',n:2,at:Date.now()-3*864e5,d:ago(3),last:S},
 '데드리프트':{kind:'w',n:1,at:Date.now()-6*864e5,d:ago(6),last:S},
 '러닝':{kind:'c',n:1,at:Date.now(),d:dstr(today),last:{min:30,km:5}},
 '스쿼시':{kind:'w',n:5,at:Date.now()-864e5,d:ago(1),last:S},
 '실내자전거':{kind:'c',n:2,at:Date.now()-2*864e5,d:ago(2),last:{min:20,km:0}},
 '랫풀다운':{kind:'w',n:1,at:Date.now()-3*864e5,last:S}
}}};
(async()=>{
 await sleep(80);
 const b=d.querySelector('[data-act="new"][data-type="fit"]')||d.querySelector('[data-act="new"]');click(b);await sleep(30);
 const chips=[...d.querySelectorAll('#exchips .chip')];
 const prev=chips.filter(c=>c.classList.contains('prev')).map(c=>c.dataset.ex).sort();
 console.log('prev',prev.join(','),'squash',chips.find(c=>c.dataset.ex==='스쿼시')?.classList.contains('prev'),'legend',d.querySelector('#exchips .exprev')?.textContent);
 const want=['랫풀다운','벤치프레스','스쿼트'].sort().join(',');
 if(prev.join(',')!==want)errs.push('prev chips '+prev.join(','));
 console.log('errs',errs);process.exit(0);
})();
