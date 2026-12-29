// Both legacy and current snapshots use this store. Only the local record contains recovery history.
function readRecord(raw) {
  const safe=fn=>{try{return fn()}catch{return null}};
  const record=safe(()=>JSON.parse(raw));
  const state=safe(()=>validatedState(record?.state));
  const backup=safe(()=>checkedSnapshot(record?.backup));
  const checkpoints=Array.isArray(record?.checkpoints)
    ? record.checkpoints.slice(0,3).map(item=>safe(()=>checkedSnapshot(item))).filter(Boolean)
    : [];
  const savedAt=typeof record?.savedAt==='string' && Number.isFinite(Date.parse(record.savedAt))?record.savedAt:null;
  return {state,backup,checkpoints,savedAt};
}

class ProgressStore {
  constructor(key,storage,locks){
    this.key=key;
    this.storage=storage;
    this.locks=locks;
    this.queue=Promise.resolve();
    this.status='';
    this.history=[];
  }
  load(){
    try {
      const storage=this.storage();
      this.base=storage.getItem(this.key);
      const current=readRecord(this.base);
      if(current.state){
        this.current=current;
      } else {
        const old=storage.getItem(this.key+'.previous');
        const previous=readRecord(old);
        const fallback=previous.state?previous:current.backup||current.checkpoints[0]||
          previous.backup||previous.checkpoints[0];
        const state=fallback?.state;
        this.current={
          state,savedAt:fallback?.savedAt,backup:current.backup||previous.backup,
          checkpoints:current.checkpoints.length?current.checkpoints:previous.checkpoints
        };
        if(state)this.status='recovered';
        else if(this.base!==null||old!==null)this.status='damaged';
      }
      this.history=this.current.checkpoints;
      // The live board mutates during animation. Keep a separate stable copy.
      return this.current.state?validatedState(this.current.state):null;
    } catch {
      this.status='error';
      return null;
    }
  }
  // A reload can interrupt a queued Web Lock. The journal stays in this tab,
  // and is replayed only if the shared save still matches the original.
  stash(session){
    if(this.pending && !this.status && !this.changed()){
      session.setItem(this.key+'.pending',JSON.stringify({...this.pending,base:this.base}));
    }
  }
  resume(session){
    const key=this.key+'.pending';
    const raw=session.getItem(key);
    if(!raw)return null;
    session.removeItem(key);
    const item=JSON.parse(raw);
    if(item.base!==this.base || this.status)return null;
    return {state:validatedState(item.state),checkpoint:item.checkpoint===true};
  }
  changed(){
    try {
      const raw=this.storage().getItem(this.key);
      return raw!==(this.base??null);
    } catch {return false}
  }
  save(game,{backup,checkpoint=false,replace=false}={}){
    let next;
    try {next=validatedState(game)}
    catch {return Promise.resolve('error')}
    const pending={state:next,checkpoint};
    this.pending=replace?null:pending;
    const write=()=>{
      const storage=this.storage();
      // Compare under the same exclusive lock used by imports and restores.
      const actual=storage.getItem(this.key);
      if(actual!==(this.base??null))return 'conflict';
      if((this.status==='damaged'||this.status==='recovered')&&!replace)return this.status;
      let checkpoints=this.history;
      if(checkpoint){
        checkpoints=[snapshot(next),...checkpoints.filter(s=>s.state.level!==next.level)].slice(0,3);
      }
      const record={state:next,backup:backup??this.current?.backup??null,checkpoints,savedAt:new Date().toISOString()};
      const raw=JSON.stringify(record);
      // Keep the last healthy board separately. Never rotate a corrupt primary over it.
      if(this.current?.state)storage.setItem(this.key+'.previous',JSON.stringify({
        ...this.current,savedAt:this.current.savedAt||record.savedAt
      }));
      storage.setItem(this.key,raw);
      if(!this.current?.state){
        try{storage.setItem(this.key+'.previous',raw)}catch{}
      }
      this.base=raw;
      this.current=record;
      this.history=checkpoints;
      this.status='';
      return 'ok';
    };
    this.queue=this.queue.then(async()=>{
      try {
        const locks=this.locks?.();
        return locks?await locks.request(this.key,write):write();
      } catch {return 'error'}
      finally{if(this.pending===pending)this.pending=null}
    });
    return this.queue;
  }
}
