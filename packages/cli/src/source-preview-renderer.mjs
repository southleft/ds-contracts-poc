import {chromium} from '/runner/playwright/index.mjs';
import {createInterface} from 'node:readline';
import {createHash} from 'node:crypto';
import {networkInterfaces} from 'node:os';
let browser,page,source,registry,documentEpoch=0,nodes=new Map(),lastFrameHash='';
const selector='button,input,select,textarea,a[href],[tabindex],[contenteditable="true"]';
const keys=new Set(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End']);
async function render(id){
  const variant=source.variants.find(v=>v.nodeId===id);if(!variant)throw Error('Unknown captured variant');
  for(const handle of nodes.values())await handle.dispose();nodes.clear();documentEpoch++;
  if(!page){
    page=await browser.newPage({viewport:{width:400,height:160}});
    console.error('setContent',Date.now());await page.setContent(source.html);
    console.error('contentReady',Date.now());
  }
  await page.evaluate(props=>window.render(props),variant.props);
  await page.evaluate(()=>document.fonts.ready);console.error('renderReady',Date.now());
  registry=await page.evaluateHandle(()=>({ids:new WeakMap(),next:1}));
}
async function snapshot(){
  const transfer=await page.evaluateHandle(({registry,selector,prefix})=>{
    const controls=[...document.querySelectorAll(selector)];
    if(controls.length>256)throw Error('Too many preview controls');
    const copy=document.documentElement.cloneNode(true),targets=copy.querySelectorAll(selector);
    copy.querySelectorAll('[data-remote-id]').forEach(e=>e.removeAttribute('data-remote-id'));
    const ids=controls.map((element,index)=>{
      if(!registry.ids.has(element))registry.ids.set(element,registry.next++);
      const id=prefix+':'+registry.ids.get(element),target=targets[index];target.setAttribute('data-remote-id',id);
      if(element instanceof HTMLInputElement){target.toggleAttribute('checked',element.checked);target.setAttribute('data-remote-indeterminate',String(element.indeterminate));target.setAttribute('value',element.value);}
      if(element instanceof HTMLTextAreaElement)target.textContent=element.value;
      return id;
    });
    copy.querySelectorAll('script').forEach(e=>e.remove());
    return {value:{html:'<!doctype html>'+copy.outerHTML,ids,focusedId:ids[controls.indexOf(document.activeElement)]||null},controls};
  },{registry,selector,prefix:documentEpoch});
  let valueHandle,controlsHandle;
  try{
    valueHandle=await transfer.getProperty('value');const value=await valueHandle.jsonValue();
    controlsHandle=await transfer.getProperty('controls');const handles=await controlsHandle.getProperties();
    for(const handle of nodes.values())await handle.dispose();
    nodes=new Map(value.ids.map((id,i)=>[id,handles.get(String(i)).asElement()]));
    for(const [key,handle] of handles)if(!/^\d+$/.test(key))await handle.dispose();
    if(Buffer.byteLength(value.html)>7*1024*1024)throw Error('Preview snapshot exceeds byte limit');
    return value;
  }finally{await valueHandle?.dispose();await controlsHandle?.dispose();await transfer.dispose();}
}

try{
  for await(const line of createInterface({input:process.stdin})){
    const request=JSON.parse(line);
    try{
      if(request.action==='start'){
        if(browser)throw Error('Already started');source=request.source;
        if(Object.values(networkInterfaces()).flat().some(i=>!i.internal))throw Error('External network interface present');
        console.error('launch',Date.now());browser=await chromium.launch({headless:true});console.error('launched',Date.now());await render(request.variant);
      }else if(!browser)throw Error('Not started');
      else if(request.action==='variant')await render(request.variant);
      else if(['focus','activate','key'].includes(request.action)){
        const node=nodes.get(request.target);if(!node||!await node.evaluate(e=>e.isConnected))throw Error('Stale preview control');
        if(request.action==='focus')await node.focus();
        else if(await node.isEnabled()){
          if(request.action==='activate')await node.click({timeout:2000});
          else{if(!keys.has(request.key))throw Error('Unsupported key');await node.focus();await page.keyboard.press(request.key);}
        }
      }else if(request.action!=='frame')throw Error('Unsupported command');
      const value=await snapshot(),digest=createHash('sha256').update(value.html).update(String(value.focusedId)).digest('hex');
      console.log(JSON.stringify(request.action==='frame'&&digest===lastFrameHash?{id:request.id,unchanged:true}:{id:request.id,...value}));lastFrameHash=digest;
    }catch(error){console.log(JSON.stringify({id:request.id,error:String(error).slice(0,512)}));}
  }
}finally{await browser?.close();}
