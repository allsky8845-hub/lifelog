const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'').replace(/<link rel="stylesheet" href="https:[^"]+">/,'');
async function run(state,url){
 let calls=0;const errs=[];
 const q=()=>{const api={select:()=>api,eq:()=>api,order:()=>api,range:()=>api,upsert:()=>api,maybeSingle:()=>api,then:(r)=>Promise.resolve({data:null,error:null}).then(r)};return api};
 const mock={createClient(){return{from:q,channel(){const c={on:()=>c,subscribe:()=>c};return c},removeChannel(){},storage:{from(){return{}}},auth:{onAuthStateChange(cb){setTimeout(()=>cb('INITIAL_SESSION',{user:{id:'u1',email:'a@b.c'}}),5)},getSession:async()=>({data:{session:null}})}}}};
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url,beforeParse(w){
  w.supabase=mock;
  Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){calls++;setTimeout(()=>ok({coords:{latitude:37.5,longitude:127}}),5)}}});
  Object.defineProperty(w.navigator,'permissions',{value:{query:async()=>({state})}});
  w.fetch=async()=>({json:async()=>({})});w.addEventListener('error',e=>errs.push(e.message));w.HTMLCanvasElement.prototype.getContext=()=>null;
 }});
 const w=dom.window,d=w.document,sleep=ms=>new Promise(r=>setTimeout(r,ms));
 await sleep(80);
 w.openNew('spend');await sleep(60);
 const auto=calls;
 const b=d.querySelector('#locline [data-act="locate"]');
 if(b){b.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await sleep(40)}
 console.log(state,url.includes('wall')?'wall':'app','auto',auto,'button',!!b,'after click',calls,'errs',errs);
}
(async()=>{await run('prompt','https://me.github.io/lifelog/');await run('granted','https://me.github.io/lifelog/');await run('granted','https://me.github.io/lifelog/?wall=1');process.exit(0);})();
