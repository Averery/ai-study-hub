// Durable overrides are kept separately from the original localStorage maps.
window.StudyFiles=(()=>{
  const legacy='ai-study-hub-note-overrides-v1';
  const dbName='study-editor-v1:'+location.pathname;
  const fallback='study-editor-fallback:';
  let connection;
  function open(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const req=indexedDB.open(dbName,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('files');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    return connection;
  }
  async function file(key,val){
    const write=arguments.length>1;
    let db;
    try{db=await open();}catch{
      if(!write)return JSON.parse(localStorage.getItem(fallback+key)||'null');
      if(val===null)localStorage.removeItem(fallback+key);
      else localStorage.setItem(fallback+key,JSON.stringify(val));
      return;
    }
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('files',write?'readwrite':'readonly'),store=tx.objectStore('files');
      const req=!write?store.get(key):val===null?store.delete(key):store.put(val,key);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  function ids(){return JSON.parse(localStorage.getItem(dbName)||'[]');}
  async function overrides(){
    const map=JSON.parse(localStorage.getItem(legacy)||'{}');
    await Promise.all(ids().map(async path=>{
      const val=await file('note:'+path);
      if(typeof val==='string')map[path]=val;
    }));
    return map;
  }
  async function save(path,md,previous){
    if(typeof md!=='string')throw Error('无效笔记');
    let db;
    try{db=await open();}catch{}
    const key='note:'+path;
    if(!db)await file(key,md);
    else await new Promise((resolve,reject)=>{
      const tx=db.transaction('files','readwrite'),store=tx.objectStore('files');
      const req=store.get(key);
      req.onsuccess=()=>{
        if(previous!==undefined && typeof req.result==='string' && req.result!==previous && req.result!==md){
          reject(Error('其他页面已更新，刷新后核对草稿'));tx.abort();return;
        }
        store.put(md,key);
      };
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
    });
    const keys=ids();
    if(!keys.includes(path))localStorage.setItem(dbName,JSON.stringify([...keys,path]));
  }
  async function reset(path){
    const map=JSON.parse(localStorage.getItem(legacy)||'{}');
    delete map[path];
    localStorage.setItem(legacy,JSON.stringify(map));
    await file('note:'+path,null);
    localStorage.setItem(dbName,JSON.stringify(ids().filter(x=>x!==path)));
  }
  function validatedNotes(backup){
    const entries=backup.custom_notes===undefined?[]:backup.custom_notes;
    const edits=backup.note_overrides===undefined?{}:backup.note_overrides;
    if(!Array.isArray(entries)||!edits||typeof edits!=='object'||Array.isArray(edits))throw Error('备份笔记结构无效');
    const notes=new Map();
    function add(path,md){
      if(typeof path!=='string'||!path.endsWith('.md')||path.includes('\\')||path.includes('\0')||
        path.split('/').some(p=>!p||p==='.'||p==='..')||typeof md!=='string')throw Error('笔记路径或正文无效');
      notes.set(path,md);
    }
    for(const entry of entries){
      if(!entry||typeof entry.title!=='string'||typeof entry.section!=='string'||notes.has(entry.rel_path))throw Error('个人笔记元数据无效或路径重复');
      add(entry.rel_path,entry.markdown);
    }
    for(const [path,md] of Object.entries(edits))add(path,md);
    return notes;
  }

  // Stage all note writes in one transaction. Only publish the index after every
  // put succeeds. Revert synchronous storage if a quota error aborts commit.
  async function importBatch(notes,updates){
    const db=await open();
    const keys=[...new Set([...ids(),...notes.keys()])];
    const next={...updates,[dbName]:keys};
    const before=Object.keys(next).map(k=>[k,localStorage.getItem(k)]);
    const encoded=Object.entries(next).map(([k,v])=>[k,JSON.stringify(v)]);
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('files','readwrite'),store=tx.objectStore('files');
      const prior={values:before,notes:[],time:Date.now()};
      let failure,published=false;
      tx.onabort=()=>{
        if(published){
          for(const [k] of before)localStorage.removeItem(k);
          for(const [k,v] of before)if(v!==null)localStorage.setItem(k,v);
        }
        reject(failure||tx.error||Error('备份导入中止'));
      };
      tx.oncomplete=resolve;
      for(const [path,md] of notes){
        const key='note:'+path;
        const read=store.get(key);
        read.onsuccess=()=>prior.notes.push([key,read.result]);
        store.put(md,key);
      }
      const barrier=store.get('before-import');
      barrier.onsuccess=()=>{
        const saved=store.put(prior,'before-import');
        saved.onsuccess=()=>{
          try{
            published=true;
            for(const [k,v] of encoded)localStorage.setItem(k,v);
          }catch(err){failure=err;tx.abort();}
        };
      };
    });
  }
  let loading;
  async function load(){
    if(window.StudyEditor)return;
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='./vendor/study/editor.js?v=25';
      script.onload=()=>window.StudyEditor?resolve():reject(Error('加载编辑器失败'));
      script.onerror=()=>{loading=null;reject(Error('编辑器未缓存，请联网重试'));};
      document.head.append(script);
    });
    await loading;
  }
  return {file,overrides,save,reset,load,validatedNotes,importBatch};
})();
