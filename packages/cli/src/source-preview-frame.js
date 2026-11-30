(async()=>{
  const channel=location.hash.slice(1),parentOrigin='__PARENT_ORIGIN__';
  const send=value=>parent.postMessage({channel,...value},parentOrigin);
  const forbidden=['script','iframe','frame','frameset','object','embed','portal','link','meta','base','template','foreignObject','animate','animateMotion','animateTransform','set'];
  const forbiddenAttrs=['href','xlink:href','srcdoc','action','formaction','target','formtarget','ping','autofocus','nonce','integrity'];
  let quiet=false,serial=0,lastHtml='';
  const keyNames=new Set([' ','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End']);
  const native='parseHTML' in Document;
  if(!native&&!globalThis.DOMPurify){send({type:'error',message:'HTML sanitizer unavailable'});return;}
  const trustedHead=[...document.head.childNodes];
  function sanitize(html){
    const clean=native?Document.parseHTML(html,{sanitizer:{removeElements:forbidden,removeAttributes:forbiddenAttrs}}):DOMPurify.sanitize(html,{WHOLE_DOCUMENT:true,RETURN_DOM:true,FORBID_TAGS:forbidden,FORBID_ATTR:forbiddenAttrs,KEEP_CONTENT:false});
    const root=native?clean.documentElement:clean;
    for(const element of root.querySelectorAll('*')){
      if(element.localName.includes('-')||forbidden.map(v=>v.toLowerCase()).includes(element.localName.toLowerCase())){element.remove();continue;}
      // oxlint-disable-next-line unicorn/no-useless-spread -- Snapshot the live map before removal.
      for(const attr of [...element.attributes])if(attr.name.startsWith('on')||forbiddenAttrs.includes(attr.name.toLowerCase()))element.removeAttribute(attr.name);
      if(element.hasAttribute('src')&&!element.getAttribute('src').startsWith('data:'))element.removeAttribute('src');
      element.removeAttribute('srcset');
    }
    return root;
  }
  const restoreFocus=(id,active)=>{if(active)[...document.querySelectorAll('[data-remote-id]')].find(e=>e.dataset.remoteId===id)?.focus({preventScroll:true});};
  const report=()=>{send({type:'painted',sanitizer:native?'native':'DOMPurify',serial,controls:[...document.querySelectorAll('[data-remote-id]')].map(e=>({id:e.dataset.remoteId,tag:e.localName,type:e.type,checked:e.checked,indeterminate:e.indeterminate,disabled:e.disabled}))});};
  addEventListener('message',event=>{
    if(event.source!==parent||event.origin!==parentOrigin||event.data?.channel!==channel||event.data.type!=='snapshot')return;
    const data=event.data;if(data.serial<serial)return;serial=data.serial;
    try{
      const hadFocus=document.hasFocus()&&document.activeElement?.closest?.('[data-remote-id]')?.dataset.remoteId;
      if(data.html===lastHtml){quiet=true;restoreFocus(data.focusedId,hadFocus);quiet=false;report();return;}
      const clean=sanitize(data.html),head=clean.querySelector('head'),body=clean.querySelector('body');
      if(!body)throw Error('Sanitizer did not produce a body');
      quiet=true;
      document.head.replaceChildren(...trustedHead,...(head?[...head.querySelectorAll('style')]:[]));
      // oxlint-disable-next-line unicorn/no-useless-spread -- Snapshot the live map before removal.
      for(const attr of [...document.body.attributes])document.body.removeAttribute(attr.name);
      for(const attr of body.attributes)document.body.setAttribute(attr.name,attr.value);
      document.body.replaceChildren(...body.childNodes);
      for(const input of document.querySelectorAll('input[data-remote-indeterminate]'))input.indeterminate=input.dataset.remoteIndeterminate==='true';
      restoreFocus(data.focusedId,hadFocus);
      quiet=false;lastHtml=data.html;
      report();
    }catch(error){quiet=false;send({type:'error',message:String(error)});}
  });
  document.addEventListener('focusin',event=>{const node=event.target.closest('[data-remote-id]');if(!quiet&&node)send({type:'input',action:'focus',target:node.dataset.remoteId});});
  document.addEventListener('click',event=>{
    event.preventDefault();const node=event.target.closest('[data-remote-id]')||event.target.closest('label')?.control;
    if(node&&!node.disabled)send({type:'input',action:'activate',target:node.dataset.remoteId});
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();send({type:'exit'});return;}
    const node=event.target.closest('[data-remote-id]');if(!node||!keyNames.has(event.key)||event.metaKey||event.ctrlKey||event.altKey)return;
    event.preventDefault();if(!node.disabled)send({type:'input',action:'key',target:node.dataset.remoteId,key:event.key===' '?'Space':event.key});
  },true);
  document.addEventListener('submit',event=>event.preventDefault(),true);
  send({type:'ready',sanitizer:native?'native':'DOMPurify'});
})();
