// One MCP host owns the transport; borrowed workflows cannot close it.
export function ownBridge(connect) {
 let pending,server,controller,closed=false,closing;
 const borrow=async(file,{signal}={})=>{
  if(closed)throw Error('bridge-owner-closed');signal?.throwIfAborted();
  if(server!==undefined&&server!==file)throw Error('bridge-owner-server-changed');server=file;
  if(!pending){
   const startup=new AbortController();controller=startup;const abort=()=>startup.abort(signal.reason);signal?.addEventListener('abort',abort,{once:true});
   const started=Promise.resolve().then(()=>{startup.signal.throwIfAborted();return connect(file,{signal:startup.signal});});
   pending=started;started.catch(()=>{if(pending===started)pending=undefined;}).finally(()=>signal?.removeEventListener('abort',abort));
  }
  const backend=await pending;signal?.throwIfAborted();if(closed)throw Error('bridge-owner-closed');return {...backend,close:async()=>{}};
 };
 const close=()=>closing??=(async()=>{closed=true;controller?.abort();const started=pending;if(started){let backend;try{backend=await started;}catch{return;}await backend.close();}})();
 return {borrow,close};
}
