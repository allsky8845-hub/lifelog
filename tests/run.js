// 모든 테스트를 차례로 돌려요. 하나라도 오류가 나면 실패로 끝나요.
// 실행: npm test
const {spawnSync}=require('child_process');const fs=require('fs');const path=require('path');
const files=fs.readdirSync(__dirname).filter(f=>/^test.*\.js$/.test(f)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
let bad=0;
for(const f of files){
  const r=spawnSync(process.execPath,[path.join(__dirname,f)],{encoding:'utf8',timeout:60000});
  const out=(r.stdout||'')+(r.stderr||'');
  // 각 테스트는 마지막에 'errs [...]'나 'errors [...]'를 찍어요. 빈 목록이 아니면 화면 오류가 난 거예요.
  const ok=r.status===0&&/(errs|errors) \[\]/.test(out)&&!/(errs|errors) \[(?!\])/.test(out);
  console.log((ok?'통과 ':'실패 ')+f);
  if(!ok){bad++;console.log(out.slice(-2000))}
}
console.log(bad?`${bad}개 실패`:`${files.length}개 모두 통과`);
process.exit(bad?1:0);
