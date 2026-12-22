// The bridge is injected only into the bundled, trusted Android workspace.
type NativeBridge = { postMessage(value:string):void; onmessage:((event:MessageEvent<string>)=>void)|null };
const bridge = (window as Window & { KBWorkspace?: NativeBridge }).KBWorkspace;
export const isEmbeddedWorkspace = Boolean(bridge);
const owner = new URLSearchParams(location.search).get('owner') || '';
const legacyKey = 'kb_smart_print_release_v1';
export function workspaceStorageKey(base:string):string {
  if (!isEmbeddedWorkspace) return base;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(owner)) throw new Error('Workspace account unavailable.');
  return base + ':owner:' + owner;
}
let serial=0;
const waiting=new Map<number,{resolve:()=>void,reject:(e:Error)=>void,timer:number}>();
if(bridge) bridge.onmessage=(event)=>{
  try {const r=JSON.parse(event.data);const p=waiting.get(r.id);if(!p)return;window.clearTimeout(p.timer);waiting.delete(r.id);if(r.ok)p.resolve();else p.reject(new Error(r.error||'Workspace action failed.'));}catch{/* ignore malformed reply */}
};
async function send(cmd:string, fields:Record<string,unknown>={}):Promise<void>{
  if(!bridge) throw new Error('Open the native KB Smart Print workspace.');
  const id=++serial;
  return new Promise((resolve,reject)=>{
    const timer=window.setTimeout(()=>{waiting.delete(id);reject(new Error('Workspace action timed out.'));},30000);
    waiting.set(id,{resolve,reject,timer});
    try{bridge.postMessage(JSON.stringify({id,cmd,...fields}));}catch(e){window.clearTimeout(timer);waiting.delete(id);reject(e);}
  });
}
export const workspaceCommand=(cmd:'pick'|'track'|'cloud'|'logout')=>send(cmd);
let transferring=false;
export async function transferWorkspaceFile(file:File,kind:'print'|'export'):Promise<void>{
  if(transferring)throw new Error('An existing file transfer is running.');
  const limit=kind==='print'?10*1024*1024:32*1024*1024;
  if(file.size===0||file.size>limit)throw new Error('File is empty or exceeds the '+(limit/1024/1024)+' MB limit.');
  transferring=true;
  try{
    await send('begin',{name:file.name,size:file.size,kind});
    for(let offset=0;offset<file.size;offset+=64*1024){
      const bytes=new Uint8Array(await file.slice(offset,offset+64*1024).arrayBuffer());
      let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
      await send('chunk',{data:btoa(binary)});
    }
    await send('end');
  }catch(e){try{await send('cancel');}catch{}throw e;}
  finally{transferring=false;}
}
export async function exportWorkspaceBackup(){
  const key=workspaceStorageKey(legacyKey), raw=localStorage.getItem(key);
  if(!raw)throw new Error('No workspace data saved yet.');
  // The backup uses the exact stored JSON unchanged, including unknown fields.
  await transferWorkspaceFile(new File([raw],'KB-Smart-Print-workspace-backup.json',{type:'application/json'}),'export');
}
type State=Record<string,unknown>;
function object(value:unknown):State {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid workspace backup.');
  return value as State;
}
export async function importWorkspaceBackup(file:File){
  if(!isEmbeddedWorkspace||!file.size||file.size>8*1024*1024)throw new Error('Choose a workspace JSON backup, up to 8 MB.');
  const raw=await file.text(), incoming=object(JSON.parse(raw));
  const fields=['documents','queuedFiles','orders','branches'];
  if(!fields.some(k=>Array.isArray(incoming[k])))throw new Error('Not an original KB Smart Print workspace backup.');
  for(const k of fields)if(k in incoming && (!Array.isArray(incoming[k]) || (incoming[k] as unknown[]).some(r=>!r||typeof r!=='object'||Array.isArray(r)||typeof (r as State).id!=='string')))throw new Error('Invalid backup records: '+k);
  const key=workspaceStorageKey(legacyKey), previous=localStorage.getItem(key), current=previous?object(JSON.parse(previous)):{};
  // Preserve existing settings, save the exact old data separately, and append distinct records.
  const merged:State={...incoming,...current};
  for(const k of fields){
    const rows=Array.isArray(current[k])?[...(current[k] as State[])]:[];
    const old=Array.isArray(incoming[k])?incoming[k] as State[]:[];
    for(const row of old){
      const match=rows.find(x=>x.id===row.id);
      if(!match)rows.push(row);
      else if(JSON.stringify(match)!==JSON.stringify(row)){
        if(k==='branches'||k==='orders')continue; // exact conflicting record remains in the original backup archive
        rows.push({...row,id:String(row.id)+'-import-'+crypto.randomUUID()});
      }
    }
    merged[k]=rows;
  }
  if(!window.confirm('Import this backup into the current account? Existing documents and settings are kept.'))return;
  const archive=key+':import:'+crypto.randomUUID();
  // Archive first, then publish the merged state. If quota is exhausted, do not replace existing data.
  localStorage.setItem(archive,raw);
  if(previous!==null)localStorage.setItem(archive+':previous',previous);
  localStorage.setItem(key,JSON.stringify(merged));
  location.reload();
}
// Existing original editors use blob-anchor downloads; keep these inside Android's document picker.
if(isEmbeddedWorkspace){
  const click=HTMLAnchorElement.prototype.click;
  const exportAnchor=(a:HTMLAnchorElement):boolean=>{
    if(!a.download||!(/^(blob:|data:)/.test(a.href)))return false;
    void fetch(a.href).then(r=>r.blob()).then(blob=>transferWorkspaceFile(new File([blob],a.download,{type:blob.type}),'export')).catch(e=>alert(String(e)));
    return true;
  };
  HTMLAnchorElement.prototype.click=function(){if(!exportAnchor(this))click.call(this);};
  document.addEventListener('click',e=>{const a=(e.target as Element|null)?.closest?.('a');if(a instanceof HTMLAnchorElement&&exportAnchor(a))e.preventDefault();},true);
}
