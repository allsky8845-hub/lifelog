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
 console.log('view',d.body.dataset.view,'note',JSON.stringify($('#note').textContent));
 click($('[data-act="new"][data-type="fit"]'));await sleep(50);
 console.log('locline',$('#locline')?$('#locline').textContent:'(chip stage)');
 click(d.querySelector('[data-ex]'));await sleep(30);
 console.log('fit sheet name',$('#panel b')?.textContent,'locline',$('#locline')?.textContent.trim());
 click($('[data-act="save"]'));await sleep(80);
 console.log('DB days',Object.keys(DB.days),JSON.stringify(Object.values(DB.days)[0]?.entries[0]).slice(0,300));
 click($('[data-act="close"]'));
 click($('[data-act="new"][data-type="spend"]'));await sleep(40);
 $('#f-amt').value='12,000';$('#f-memo').value='점심 김밥';click($('[data-act="save"]'));await sleep(80);
 console.log('day entries',Object.values(DB.days)[0].entries.length,'map',!!$('#daymap'),'place in DB',JSON.stringify(Object.values(DB.days)[0].entries[1].place));
 console.log('prefs',JSON.stringify(DB.prefs?.data?.places),DB.prefs&&Object.keys(DB.prefs.data.ex));
 // toggle-less: search
 click(d.querySelector('[data-tab="search"]'));await sleep(50);$('#q').value='김밥';$('#q').dispatchEvent(new w.Event('input',{bubbles:true}));await sleep(10);
 console.log('search',$('#qres').textContent.slice(0,80));
 click(d.querySelector('[data-tab="stats"]'));await sleep(50);console.log('stats',$('#v-stats').textContent.slice(0,120));
 click(d.querySelector('[data-tab="set"]'));await sleep(20);console.log('set',$('#v-set').textContent.slice(0,90));
 // import
 const imp={days:[{date:'2026-11-03',entries:[{id:'old1',t:'food',meal:'점심',items:['국밥'],photos:['abc'],place:{}}]}],prefs:{foods:{'국밥':{n:3}},ex:{},memos:{},places:{}},photos:{abc:'data:image/jpeg;base64,AAAA'}};
 $('#imp-text').value=JSON.stringify(imp);click($('[data-act="set-imp"]'));await sleep(120);
 console.log('imp',$('#imp-status').textContent,JSON.stringify(DB.days['2026-11-03']?.entries[0].photos),Object.keys(ST));
 // delete + undo
 click(d.querySelector('[data-tab="day"]'));await sleep(10);
 const row=d.querySelector('[data-edit]');click(row);await sleep(20);click($('[data-act="del"]'));await sleep(60);
 console.log('after del',Object.values(DB.days).find(x=>x.date!=='2026-11-03')?.entries.length);
 click($('#toastB'));await sleep(60);console.log('after undo',Object.values(DB.days).find(x=>x.date!=='2026-11-03')?.entries.length);
 // second fit entry: prefill from last + nearest place
 click($('[data-act="new"][data-type="fit"]'));await sleep(60);click(d.querySelector('[data-ex]'));await sleep(30);console.log('second place input',JSON.stringify($('#f-place').value),$('#locline').textContent.trim());
 click($('[data-act="close"]'));
 // logout
 click(d.querySelector('[data-tab="set"]'));await sleep(10);click($('[data-act="set-out"]'));await sleep(30);console.log('after logout view',d.body.dataset.view,$('#v-set').textContent.slice(0,40));
 console.log('errors',errs);
 process.exit(0);
})().catch(e=>{console.log('FAIL',e,errs);process.exit(1)});
