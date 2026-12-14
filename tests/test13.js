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

(async()=>{
 await sleep(60);
 // school plan 27~29
 click($('#tab-sch'));await sleep(20);
 click($('[data-act="schnew"][data-k="plan"]'));await sleep(10);
 console.log('s-to exists',!!$('#s-to'),'s-time type',$('#s-time').type);
 $('#s-title').value='수학여행';$('#s-date').value='2026-12-27';$('#s-to').value='2026-12-29';$('#s-time').value='940';
 click($('[data-act="schsave"]'));await sleep(150);
 const sp=Object.values(DB.days).flatMap(r=>r.entries).filter(e=>e.title==='수학여행');
 console.log('series',sp.map(e=>e.date+' '+e.time+' '+e.id.split('_')[1]+' '+e.from+'~'+e.to).join(' | '));
 // day view shows school
 click($('[data-tab="day"]'));await sleep(20);
 click($('[data-day="2026-12-28"]'));await sleep(40);
 console.log('day shows', /수학여행/.test($('#v-day').textContent), /12월 27일~29일/.test($('#v-day').textContent));
 const cell=$('[data-day="2026-12-28"]');console.log('dot sch',/var\(--sch\)/.test(cell.innerHTML));
 // edit series: rename from day 28
 click($('#v-day [data-sedit]'));await sleep(20);
 console.log('edit date',$('#s-date').value,'to',$('#s-to').value);
 $('#s-title').value='수학여행(변경)';$('#s-to').value='2026-12-28';click($('[data-act="schsave"]'));await sleep(200);
 const sp2=Object.values(DB.days).flatMap(r=>r.entries).filter(e=>/수학여행/.test(e.title));
 console.log('after edit',sp2.map(e=>e.date+' '+e.title).join(' | '));
 // delete series
 click($('[data-day="2026-12-27"]'));await sleep(30);click($('#v-day [data-sedit]'));await sleep(20);click($('[data-act="schdel"]'));await sleep(200);
 console.log('after del',Object.values(DB.days).flatMap(r=>r.entries).filter(e=>/수학여행/.test(e.title)).length);
 // todo series + bad time
 click($('[data-act="new"][data-type="todo"]'));await sleep(20);
 $('#f-title').value='연수';$('#f-date').value='2026-12-21';$('#f-to').value='2026-12-22';$('#f-time').value='25:99';click($('[data-act="save"]'));await sleep(50);
 console.log('bad time blocked',!!$('#f-title'));
 $('#f-time').value='1900';click($('[data-act="save"]'));await sleep(200);
 console.log('todo series',Object.values(DB.days).flatMap(r=>r.entries).filter(e=>e.title==='연수').map(e=>e.date+' '+e.time).join(' | '));
 console.log('errs',errs);process.exit(0);
})();
