const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'').replace(/<link rel="stylesheet" href="https:[^"]+">/,'');
const DB={days:{},prefs:null},ST={},SUBD={};let authCb=null;const errs=[];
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
  if(table==='feed_keys'){if(st.op==='upsert'){DB.feed=st.row;return{error:null}}return{data:DB.feed||null,error:null}}
  if(table==='push_subs'){if(st.op==='upsert'){DB.subs=st.row;return{error:null}}if(st.op==='delete'){DB.subsDel=st.filters.endpoint;DB.subs=null;return{error:null}}return{data:[],error:null}}
  if(table==='prefs'){if(st.op==='upsert'){DB.prefs=JSON.parse(JSON.stringify(st.row));return{error:null}}return {data:DB.prefs?{data:DB.prefs.data}:null,error:null}}
 }).then(res,rej)}};return api}
const mock={createClient(u,k,o){return{from:q,storage:{from(){return{upload:async(p,b)=>{ST[p]=b;return{error:null}},createSignedUrls:async(l)=>({data:l.map(p=>({path:p,signedUrl:'https://x/'+p}))})}}},
 auth:{onAuthStateChange(cb){authCb=cb;setTimeout(()=>cb('INITIAL_SESSION',{user:{id:'u1',email:'a@b.c'}}),5)},signOut:async()=>{authCb('SIGNED_OUT',null)},signInWithOtp:async()=>({error:null}),verifyOtp:async()=>({error:null})}}}};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://me.github.io/lifelog/',beforeParse(w){

 w.supabase=mock;w.localStorage.setItem('lifelog.cfg',JSON.stringify({url:'https://x.supabase.co',key:'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x'}));
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){setTimeout(()=>ok({coords:{latitude:37.5665,longitude:126.978}}),10)}}});
 w.Notification=class{static permission='default';static async requestPermission(){w.Notification.permission='granted';return 'granted'}};
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/xyz',unsubscribe:async()=>{SUBD.unsub=true}};
 Object.defineProperty(w.navigator,'serviceWorker',{value:{ready:Promise.resolve({pushManager:{getSubscription:async()=>SUBD.on?sub:null,subscribe:async(o)=>{SUBD.key=o.applicationServerKey;SUBD.on=true;return sub}}}),register:async()=>({}),getRegistration:async()=>null}});
 w.PushManager=function(){};w.Response=class{constructor(b){this.b=b}async text(){return this.b}};
 w.caches={open:async()=>({put:async(k,r)=>{SUBD.cache=[k,await r.text()]}})};
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{SUBD.clip=t}}});
 w.confirm=()=>true;
 w.fetch=async(u)=>String(u).includes('vapid=1')?{json:async()=>({key:'BPub_'+'A'.repeat(82)})}:({json:async()=>({name:'서울시청',address:{}}),blob:async()=>new w.Blob(['x'])});
 w.addEventListener('error',e=>errs.push(e.message));
 w.HTMLCanvasElement.prototype.getContext=()=>null;
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// 휴대폰 알림(푸시) 켜기·끄기, 구글 캘린더 구독 주소
DB.prefs={user_id:'u1',data:{ex:{}}};
(async()=>{
 await sleep(80);
 click($('[data-tab="set"]'));await sleep(30);
 if(!$('[data-act="set-push"]'))errs.push('no push button');
 if(!$('[data-act="set-feed"]'))errs.push('no feed button');
 click($('[data-act="set-push"]'));await sleep(80);
 console.log('sub',JSON.stringify(DB.subs),'cache',JSON.stringify(SUBD.cache),'keylen',SUBD.key&&SUBD.key.length);
 if(!DB.subs||DB.subs.endpoint!=='https://fcm.googleapis.com/fcm/send/xyz'||DB.subs.user_id!=='u1')errs.push('push sub not saved');
 if(!SUBD.cache||SUBD.cache[1]!=='https://x.supabase.co/functions/v1/nanal')errs.push('fn url not cached');
 if(!(SUBD.key instanceof w.Uint8Array)||SUBD.key.length!==65)errs.push('server key not decoded');
 if(!$('[data-act="set-pushoff"]'))errs.push('no off button after on');
 if(w.localStorage.getItem('lifelog.push')===null)errs.push('push flag not stored');
 click($('[data-act="set-pushoff"]'));await sleep(60);
 if(!SUBD.unsub||DB.subsDel!=='https://fcm.googleapis.com/fcm/send/xyz')errs.push('push off');
 if(!$('[data-act="set-push"]')||$('[data-act="set-pushoff"]'))errs.push('buttons after off');
 // 구독 주소
 click($('[data-act="set-feed"]'));await sleep(60);
 const k1=DB.feed&&DB.feed.key;console.log('feed',SUBD.clip);
 if(!k1||k1.length<32||SUBD.clip!=='https://x.supabase.co/functions/v1/nanal?feed='+k1)errs.push('feed url');
 if(!$('#feed-url')||$('#feed-url').value!==SUBD.clip)errs.push('feed url box');
 click($('[data-act="set-feed"]'));await sleep(60);
 if(DB.feed.key!==k1)errs.push('feed key changed without asking');
 click($('[data-act="set-feednew"]'));await sleep(60);
 if(DB.feed.key===k1||!SUBD.clip.endsWith(DB.feed.key))errs.push('feed key not rotated');
 console.log('errs',JSON.stringify(errs));process.exit(0);
})();
