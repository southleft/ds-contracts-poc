import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root=process.cwd(), action=process.argv[3], flags=Object.fromEntries(process.argv.slice(4).reduce((a,v,i,all)=>i%2?a:[...a,[v.slice(2),all[i+1]]],[]));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')), save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v)), sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const control=read(path.join(root,'control.json')), log=path.join(root,'calls.jsonl'), records=fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
const count=records.filter(x=>x.action===action).length+1; fs.appendFileSync(log,JSON.stringify({action,count,pid:process.pid})+'\n');
const session=flags.session??flags.out??path.join(root,'session'), stateFile=path.join(session,'session.json'); fs.mkdirSync(session,{recursive:true});
if(control.holdAction===action){
 fs.writeFileSync(path.join(session,'.lock'),'held'); const timer=setInterval(()=>{},1000);
 process.on('SIGINT',()=>{fs.writeFileSync(path.join(root,'interrupt-seen'),'yes');setTimeout(()=>{fs.rmSync(path.join(session,'.lock'),{force:true});fs.writeFileSync(path.join(root,'drained'),'yes');clearInterval(timer);process.exit(130);},200)});
 fs.writeFileSync(path.join(root,'child.pid'),String(process.pid));
}else{
 const s=fs.existsSync(stateFile)?read(stateFile):read(path.join(root,'template.json')); let result;
 if(action==='inspect') result={status:'declarations-valid'};
 else if(action==='status') result={stage:s.stage};
 else if(action==='start') { s.stage=control.startFailOnce&&count===1?'starting':'awaiting-figma';save(stateFile,s); if(s.stage==='starting'){console.error('first-capture-failed');process.exit(1)} result={status:'awaiting-figma'}; }
 else if(action==='read') { if(s.stage!=='ready')throw Error('not-ready');result={program:'unused'}; }
 else if(action==='review'&&control.reviewBeforeFail) {console.error('unsupported-native-edit');process.exit(1)}
 else if(action==='discard'&&s.stage==='ready'&&fs.existsSync(path.join(session,'source-review.json'))) {fs.unlinkSync(path.join(session,'source-review.json'));result={status:'ready',discarded:'source proposal'};}
 else if(action==='discard') {if(s.stage!=='reviewed')throw Error('not-reviewed');s.stage='ready';delete s.reviewed;save(stateFile,s);result={status:'ready'};}
 else if(action==='refresh') {s.stage='awaiting-figma';s.inputs=[{file:path.join(root,'input.txt'),sha256:sha(fs.readFileSync(path.join(root,'input.txt')))}];delete s.captureDirectory;save(stateFile,s);result={status:'awaiting-figma'};}
 else if(action==='review-source') {save(path.join(session,'source-review.json'),{digest:'b'.repeat(64)});result={status:'source-review',digest:'b'.repeat(64),edits:[{field:'radius',before:6,after:10}]};}
 else if(action==='apply-source') {if(flags.digest!==read(path.join(session,'source-review.json')).digest)throw Error('source review digest mismatch');s.stage='awaiting-figma';s.sourceUpdate=[{variant:'default',part:'root',field:'radius',before:6,after:10}];s.captureDirectory='source-review-a';save(stateFile,s);result={status:'awaiting-figma'};}
 else if(action==='accept') {delete s.sourceUpdate;s.stage='ready';s.native=read(flags.snapshot);s.policy={version:1,fixture:true};save(stateFile,s);result={status:'synchronized'};}
 else if(action==='review') {const n=read(flags.snapshot), before=fs.readFileSync(path.join(root,'input.txt'));const plan={digest:'a'.repeat(64),files:[{file:'input.txt',beforeSha256:sha(before),afterSha256:sha('after')}],edits:[{file:'input.txt',before:'before',after:'after'}]}; if(control.unchangedReview){plan.files=[];plan.edits=[];result={status:'unchanged',edits:[]};}else{s.stage='reviewed';s.reviewed=n;save(stateFile,s);result={status:'review',digest:plan.digest,edits:plan.edits};}save(path.join(session,'plan.json'),plan);}
 else if(action==='apply') {if(control.applyBeforeFail){console.error('before-apply-failed');process.exit(1)}fs.writeFileSync(path.join(root,'input.txt'),'after');if(control.applyPartialFail){console.error('partial-apply-failed');process.exit(1)}s.stage='awaiting-figma';s.native=s.reviewed;delete s.reviewed;delete s.captureDirectory;s.inputs=[{file:path.join(root,'input.txt'),sha256:sha('after')}];save(stateFile,s);result={status:'awaiting-figma'};}
 else throw Error('unknown-fixture-action:'+action);
 if(control.failAfterOnce===action&&count===1){console.error('after-commit-failed:'+action);process.exit(1)}
 console.log(JSON.stringify(result));
}
