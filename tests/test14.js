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
 click($('#pjbtn'));await sleep(20);
 console.log('drawer open',$('#pjd').classList.contains('open'),'empty',/아직 프로젝트가 없어요/.test($('#pjlist').textContent));
 click($('[data-pj="new"]'));await sleep(10);
 $('#pj-name').value='테스트 사업';$('#pj-end').value='2026-12-31';
 d.querySelector('[data-pjt="0"]').value='교구 구입';d.querySelector('[data-pjd="0"]').value='2026-11-30';
 click($('[data-pj="iadd"]'));await sleep(5);
 console.log('first kept',d.querySelector('[data-pjt="0"]').value);
 d.querySelector('[data-pjt="1"]').value='수업';d.querySelector('[data-pjd="1"]').value='2026-12-11';
 click($('[data-pj="iadd"]'));await sleep(5);
 click($('[data-pj="save"]'));await sleep(100);
 console.log('saved prefs',JSON.stringify(DB.prefs?.data?.projects?.map(p=>[p.name,p.end,p.items.map(i=>i.title+'@'+i.due)])));
 console.log('bar',$('#pjlist').textContent.replace(/\s+/g,' ').slice(0,200));
 click($('[data-pj="ichk"]'));await sleep(80);
 console.log('after chk',$('.pjsub').textContent, DB.prefs.data.projects[0].items.map(i=>i.done).join());
 click($('[data-pj="tog"]'));await sleep(5);console.log('collapsed body',!!$('.pjbody'));
 click($('[data-pj="close"]'));await sleep(5);console.log('closed',!$('#pjd').classList.contains('open'));
 click($('[data-day="2026-12-11"]'));await sleep(30);
 console.log('day shows deadline',/프로젝트 기한/.test($('#v-day').textContent),/수업/.test($('#v-day').textContent));
 click($('#v-day [data-pj="goto"]'));await sleep(10);console.log('goto opens',$('#pjd').classList.contains('open'),!!$('.pjbody'));
 click($('[data-pj="edit"]'));await sleep(5);click($('[data-pj="del"]'));await sleep(5);console.log('armed',/한 번 더/.test($('[data-pj="del"]').textContent));
 click($('[data-pj="del"]'));await sleep(80);console.log('deleted',DB.prefs.data.projects.length);
 click($('#toastB'));await sleep(80);console.log('undo',DB.prefs.data.projects.length);
 console.log('errs',errs);process.exit(0);
})();
