import { TextDecoder, promisify } from 'node:util';
import { execFile, spawn } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const MAX_MESSAGE_BYTES=8*1024*1024;
export const MAX_CONTROLS=256;

// Bound bytes before joining chunks or decoding JSON. Stop exactly once on error.
export function readMessages(stream,onValue,onError,{maxBytes=MAX_MESSAGE_BYTES}={}){
  let chunks=[],bytes=0,closed=false;
  const fail=message=>{
    if(closed)return;
    closed=true;chunks=[];bytes=0;
    stream.off('data',data);stream.off('end',end);stream.off('error',error);
    stream.destroy();onError(Error(message));
  };
  const error=()=>fail('Renderer output stream failed');
  const end=()=>fail(bytes?'Incomplete renderer message':'Renderer output closed');
  const data=chunk=>{
    if(closed)return;
    const buffer=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
    let offset=0;
    while(offset<buffer.length&&!closed){
      const newline=buffer.indexOf(10,offset),stop=newline<0?buffer.length:newline;
      const fragment=buffer.subarray(offset,stop);
      if(bytes+fragment.length>maxBytes){fail('Renderer message exceeds byte limit');return;}
      chunks.push(fragment);bytes+=fragment.length;
      if(newline<0)break;
      try{
        const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,bytes)));
        chunks=[];bytes=0;onValue(value);
      }catch{fail('Invalid renderer message');return;}
      offset=newline+1;
    }
  };
  stream.on('data',data);stream.on('end',end);stream.on('error',error);
  return ()=>{if(!closed){closed=true;chunks=[];bytes=0;stream.off('data',data);stream.off('end',end);stream.off('error',error);}};
}

// Reconstruct an allowed response rather than forwarding arbitrary child keys.
export function snapshot(value,expectedId){
  if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isSafeInteger(value.id)||value.id!==expectedId)throw Error('Unexpected renderer response');
  if(value.unchanged===true)return {id:value.id,unchanged:true};
  if(Object.hasOwn(value,'error')){
    if(typeof value.error!=='string'||value.error.length>512)throw Error('Invalid renderer error');
    return {id:value.id,error:value.error};
  }
  if(typeof value.html!=='string'||Buffer.byteLength(value.html)>MAX_MESSAGE_BYTES||!Array.isArray(value.ids)||value.ids.length>MAX_CONTROLS)throw Error('Invalid renderer snapshot');
  if(value.ids.some(id=>typeof id!=='string'||!/^\d{1,8}:\d{1,8}$/.test(id))||new Set(value.ids).size!==value.ids.length)throw Error('Invalid renderer controls');
  if(value.focusedId!==null&&!value.ids.includes(value.focusedId))throw Error('Invalid renderer focus');
  return {id:value.id,html:value.html,ids:[...value.ids],focusedId:value.focusedId};
}

/** No exposed browser port, repository mount, socket mount or external network. */
export function dockerLauncher({ image, rendererPath, playwrightDir, timeoutMs = 90_000 }) {
  if (!/^sha256:[a-f0-9]{64}$/.test(image)) throw Error('An exact local image digest is required');
  const exec = promisify(execFile);
  return async signal => {
    if (signal.aborted) throw Error('Source preview stopped before launch');
    const name = 'dsc-source-preview-' + randomUUID();
    let child, pending, id = 0, closed = false, cleanup, dispose, stderrBytes = 0;
    const close = () => {
      if (cleanup) return cleanup;
      closed = true; signal.removeEventListener('abort', abort); dispose?.();
      if (pending) { clearTimeout(pending.timer); pending.reject(Error('Source preview stopped')); pending = undefined; }
      child?.stdin.end();
      cleanup = exec('docker', ['rm', '-f', name], { timeout: 20_000 }).then(() => {});
      return cleanup;
    };
    const abort = () => { void close().catch(() => {}); };
    const fail = error => {
      if (pending) { clearTimeout(pending.timer); pending.reject(error); pending = undefined; }
      void close().catch(() => {});
    };
    const args = ['create', '--name', name, '-i', '--platform', 'linux/amd64', '--network', 'none', '--user', '1000:1000',
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--read-only', '--memory', '1g', '--cpus', '2', '--pids-limit', '256',
      '--tmpfs', '/run/browser:rw,nosuid,size=256m,mode=700,uid=1000,gid=1000', '--tmpfs', '/tmp:rw,nosuid,size=64m,mode=1777',
      '-e', 'TMPDIR=/run/browser', '-e', 'HOME=/run/browser', '--mount', `type=bind,source=${resolve(rendererPath)},target=/runner/renderer.mjs,readonly`,
      '--mount', `type=bind,source=${resolve(playwrightDir)},target=/runner/playwright,readonly`, image, 'node', '/runner/renderer.mjs'];
    try {
      // Observe cancellation after create, so a late create cannot outlive an earlier rm.
      await exec('docker', args, { timeout: 20_000 });
      if (signal.aborted) throw Error('Source preview stopped before launch');
      signal.addEventListener('abort', abort, { once: true });
      child = spawn('docker', ['start', '-ai', name], { stdio: ['pipe', 'pipe', 'pipe'] });
      child.on('error', fail); child.stdin.on('error', fail);
      child.stderr.on('data', bytes => { stderrBytes += bytes.length; if (stderrBytes > 65_536) fail(Error('Renderer diagnostic limit exceeded')); });
      dispose = readMessages(child.stdout, value => {
        if (!pending) throw Error('Unexpected renderer response');
        const result = snapshot(value, pending.id), waiter = pending; pending = undefined; clearTimeout(waiter.timer);
        if (result.error) { waiter.reject(Error(result.error)); void close().catch(() => {}); } else waiter.resolve(result);
      }, fail);
      child.once('exit', () => fail(Error('Source renderer exited')));
      return {
        request(command) {
          if (closed || signal.aborted) return Promise.reject(Error('Source preview stopped'));
          if (pending) return Promise.reject(Error('Renderer already has a pending command'));
          const bytes = JSON.stringify({ ...command, id: ++id }) + '\n';
          if (Buffer.byteLength(bytes) > 5 * 1024 * 1024) return Promise.reject(Error('Preview command exceeds 5 MB'));
          return new Promise((resolve, reject) => {
            const timer = setTimeout(() => fail(Error('Source renderer timed out')), timeoutMs);
            pending = { id, resolve, reject, timer }; child.stdin.write(bytes);
          });
        },
        close,
      };
    } catch (error) {
      try { await close(); }
      catch (cleanupError) {
        throw Object.assign(new Error('Source preview cleanup failed during startup', { cause: new AggregateError([error, cleanupError]) }), { code: 'source-preview-cleanup-failed' });
      }
      throw error;
    }
  };
}

const exec = promisify(execFile);
export async function resolvePreviewRuntime(moduleURL = import.meta.url) {
  const directory = dirname(fileURLToPath(moduleURL)), inSource = moduleURL.endsWith('.mjs');
  const source = inSource ? join(directory, '../../../scripts/storybook-reader-image') : join(directory, 'storybook-reader-image');
  let playwrightDir;
  try { playwrightDir = dirname(createRequire(moduleURL).resolve('playwright-core/package.json')); }
  catch { throw Error('source-preview-playwright-unavailable: install the CLI optional dependencies'); }
  const version = JSON.parse(readFileSync(join(playwrightDir, 'package.json'), 'utf8')).version;
  const dockerfile = readFileSync(join(source, 'Dockerfile'), 'utf8'), base = /^FROM (\S+)/m.exec(dockerfile)?.[1];
  if (!base?.includes(`:v${version}-`) || !/@sha256:[a-f0-9]{64}$/.test(base)) throw Error('source-preview-image-version-mismatch');
  const sum = createHash('sha256');
  for (const file of readdirSync(source).sort()) sum.update(`${file}\0`).update(readFileSync(join(source, file))).update('\0');
  const imageSourceSHA256 = sum.digest('hex'), tag = `ds-contracts-reader:${imageSourceSHA256.slice(0, 16)}`;
  const docker = async (...args) => (await exec('docker', args, { timeout: args[0] === 'build' ? 600_000 : 10_000, maxBuffer: 1024 * 1024 })).stdout.trim();
  let image;
  try { image = await docker('image', 'inspect', '--format', '{{.Id}}', tag); }
  catch (error) {
    if (error.code === 'ENOENT') throw Error('source-preview-docker-unavailable: start Docker to run the isolated preview');
    try { await docker('build', '--platform', 'linux/amd64', '-t', tag, source); image = await docker('image', 'inspect', '--format', '{{.Id}}', tag); }
    catch { throw Error('source-preview-image-unavailable: start Docker and prepare the pinned browser image'); }
  }
  if (!/^sha256:[a-f0-9]{64}$/.test(image)) throw Error('source-preview-image-identity-invalid');
  return { image, imageSourceSHA256, playwrightDir, rendererPath: join(directory, inSource ? 'source-preview-renderer.mjs' : 'source-preview-renderer.js') };
}
