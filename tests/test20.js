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

// 할 일·일정 나누기, 여러 날 일정 선, 색 설정, 알람(.ics)
const pad=n=>String(n).padStart(2,'0'),dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const now=new Date(),y=now.getFullYear(),m=now.getMonth(),ym=y+'-'+pad(m+1);
const D=i=>ym+'-'+pad(i);
DB.prefs={user_id:'u1',data:{ex:{}}};
(async()=>{
 await sleep(80);
 const adds=[...d.querySelectorAll('.adds [data-act="new"]')].map(b=>b.dataset.type+':'+b.childNodes[0].textContent);
 console.log('adds',adds.join(' '));
 if(adds[0]!=='todo:할 일'||adds[1]!=='ev:일정')errs.push('add buttons order/name');
 // 여러 날 일정 + 알람
 click($('[data-act="new"][data-type="ev"]'));await sleep(20);
 if(!$('#f-to'))errs.push('ev has no end date');
 if(!$('#f-alarm'))errs.push('ev has no alarm');
 $('#f-title').value='연수';$('#f-date').value=D(10);$('#f-to').value=D(14);$('#f-time').value='0900';$('#f-alarm').value='10';
 // 알람만 있고 시간이 없으면 막기
 $('#f-time').value='';click($('[data-act="save"]'));await sleep(30);
 if(!$('#f-title'))errs.push('alarm without time saved');
 $('#f-time').value='0900';
 // .ics 내용
 let icsBlob=null;const oc=w.URL.createObjectURL;w.URL.createObjectURL=b=>{icsBlob=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};
 click($('[data-act="ics"]'));await sleep(30);
 const ics=icsBlob?await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(icsBlob)}):'';
 console.log(ics.split('\r\n').filter(l=>/DTSTART|DTEND|TRIGGER|SUMMARY/.test(l)).join(' | '));
 for(const k of ['BEGIN:VEVENT','SUMMARY:연수','DTSTART;TZID=Asia/Seoul:'+ym.replace('-','')+'10T090000','DTEND;TZID=Asia/Seoul:'+ym.replace('-','')+'14T100000','TRIGGER:-PT10M'])if(!ics.includes(k))errs.push('ics missing '+k);
 click($('[data-act="save"]'));await sleep(200);
 const ser=Object.values(DB.days).flatMap(r=>r.entries).filter(e=>e.title==='연수');
 console.log('series',ser.length,'t',ser[0]?.t,'alarm',ser[0]?.alarm);
 if(ser.length!==5||ser[0].t!=='ev'||ser[0].alarm!==10)errs.push('ev series save');
 // 따로 있는 할 일 (점으로 보여야 함)
 click($('[data-act="new"][data-type="todo"]'));await sleep(20);
 if($('#f-to'))errs.push('todo should not show end date');
 $('#f-title').value='보고서';$('#f-date').value=D(12);click($('[data-act="save"]'));await sleep(200);
 // 달력: 선
 click($('[data-tab="cal"]'));await sleep(50);
 const cell=i=>d.querySelector(`.cell[data-day="${D(i)}"]`);
 const bar=i=>cell(i)?.querySelector('.lanes i.on');
 for(const i of [10,11,12,13,14])if(!bar(i))errs.push('no line on '+i);
 if(!bar(10).classList.contains('s'))errs.push('start not rounded');
 if(!bar(14).classList.contains('e'))errs.push('end not rounded');
 if(bar(9)||bar(15))errs.push('line outside span');
 const dots12=[...cell(12).querySelectorAll('.dots i')].map(x=>x.getAttribute('style'));
 console.log('dots12',dots12.join(','),'dots11',cell(11).querySelectorAll('.dots i').length);
 if(cell(11).querySelectorAll('.dots i').length!==0)errs.push('span day still has dot');
 if(!dots12.some(s=>/--todo/.test(s)))errs.push('todo dot missing on 12');
 if(!/선으로 이어진/.test($('#v-cal').textContent))errs.push('no span legend');
 // 겹치는 일정은 다른 줄
 click($('[data-tab="day"]'));await sleep(20);
 click($('[data-act="new"][data-type="ev"]'));await sleep(20);
 $('#f-title').value='캠프';$('#f-date').value=D(13);$('#f-to').value=D(16);click($('[data-act="save"]'));await sleep(200);
 click($('[data-tab="cal"]'));await sleep(30);
 w.eval('renderCal()');await sleep(20);
 const on13=cell(13).querySelectorAll('.lanes i.on').length,on16=cell(16).querySelectorAll('.lanes i.on').length;
 console.log('lanes 13',on13,'16',on16);
 if(on13!==2||on16!==1)errs.push('overlap lanes');
 // 알람이 울리면 알림 글이 뜸
 w.eval(`fireAlarm({id:'a1',t:'ev',time:'09:00',title:'연수',alarm:10},'a1@1')`);await sleep(20);
 console.log('toast',$('#toastT').textContent);
 if(!/🔔 09:00 연수/.test($('#toastT').textContent))errs.push('alarm toast');
 // 색 설정
 click($('[data-tab="set"]'));await sleep(30);
 const inp=d.querySelector('[data-colk="ev"]');
 if(!inp)errs.push('no color input');else{inp.value='#00aa55';inp.dispatchEvent(new w.Event('input',{bubbles:true}));inp.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(200)}
 console.log('css --ev',d.documentElement.style.getPropertyValue('--ev'),'prefs',JSON.stringify(DB.prefs?.data?.colors));
 if(d.documentElement.style.getPropertyValue('--ev')!=='#00aa55')errs.push('color not applied');
 if(DB.prefs?.data?.colors?.ev!=='#00aa55')errs.push('color not saved');
 click($('[data-act="set-colreset"]'));await sleep(200);
 if(d.documentElement.style.getPropertyValue('--ev'))errs.push('color not reset');
 // 하루 화면 일정 줄에 알람 표시
 click($('[data-tab="day"]'));await sleep(20);
 w.eval(`sel='${D(10)}';renderAll()`);await sleep(30);
 console.log('day row',$('#v-day').textContent.includes('🔔 10분 전'));
 if(!$('#v-day').textContent.includes('🔔 10분 전'))errs.push('alarm not shown in row');
 console.log('errs',errs);process.exit(0);
})();
