(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StudyLearning = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const levels = ['not_started','learning','understood','practiced','mastered'];
  const clone = value => JSON.parse(JSON.stringify(value));
  function migrate(raw, catalog) {
    const out = clone(raw || {});
    out.schema_version = 2;
    out.knowledge_progress ||= {};
    out.learning_settings ||= {mode:'120',day:1};
    out.project_progress ||= {};
    out.learning_events ||= [];
    for (const n of (catalog?.knowledge || [])) {
      const prior = [n.id,...(n.legacy_ids||[])].map(k=>out.item_status?.[k]).find(x=>levels.includes(x)) || out.note_status?.[n.note_path] || out.note_status?.[n.legacy_note];
      if (levels.includes(prior) && !out.knowledge_progress[n.id]) out.knowledge_progress[n.id] = {status:prior,origin:'legacy-manual',correct_dates:[],practice:0,mock:0,wrong:0};
    }
    for (const pair of catalog?.legacy_flashcard_map||[]) {
      const srs=out.flashcard_srs||{};
      if(srs[pair.legacy_id]&&!srs[pair.question_id])srs[pair.question_id]=clone(srs[pair.legacy_id]);
    }
    return out;
  }
  function merge(current, incoming, catalog) {
    if (!incoming || typeof incoming!=='object' || Array.isArray(incoming)) throw Error('backup must be object');
    const maps=['item_status','note_status','flashcard_srs','leetcode_user','plan21_done','plan21_lesson_edits','plan30_v1','question_user','knowledge_progress','project_progress','learning_settings','note_overrides'];
    for(const key of maps) if(key in incoming && (!incoming[key]||typeof incoming[key]!=='object'||Array.isArray(incoming[key]))) throw Error('invalid map '+key);
    for(const key of ['learning_events','custom_questions','custom_notes']) if(key in incoming && (!Array.isArray(incoming[key])||incoming[key].some(x=>!x||typeof x!=='object'||Array.isArray(x)))) throw Error('invalid collection '+key);
    const walk=value=>{if(value&&typeof value==='object')for(const [key,child]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))throw Error('unsafe object key');walk(child);}};
    walk(incoming);
    const result = clone(current || {});
    for (const [key,value] of Object.entries(incoming || {})) {
      if (Array.isArray(value) && Array.isArray(result[key])) {
        const ids = new Set(result[key].filter(x => x && x.id).map(x => String(x.id)));
        for (const entry of value) {
          if (entry && typeof entry === 'object' && entry.id) {
            if (ids.has(String(entry.id))) continue;
            ids.add(String(entry.id));
          } else if (result[key].some(x=>JSON.stringify(x)===JSON.stringify(entry))) continue;
          result[key].push(clone(entry));
        }
      } else if (value && typeof value === 'object' && !Array.isArray(value) && result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) result[key] = {...result[key],...clone(value)};
      else result[key] = clone(value);
    }
    return migrate(result,catalog);
  }
  function event(progress, id, kind, day, eventId) {
    if (!['read','good','easy','hard','again','practice','mock'].includes(kind)) throw Error('unsupported event kind');
    const events = progress.learning_events ||= [];
    if (events.some(x=>x.id===eventId)) return progress;
    const stats = (progress.knowledge_progress ||= {})[id] ||= {};
    stats.correct_dates ||= []; stats.practice ||= 0; stats.mock ||= 0; stats.wrong ||= 0;
    stats.view_count ||= 0; stats.quiz_count ||= 0; if (stats.viewed === undefined) stats.viewed = false;
    if (kind==='read') {
      stats.viewed = true; stats.view_count++; stats.last_viewed = day;
      const prev = stats.status;
      const status = ['understood','practiced','mastered'].includes(prev) ? prev : 'learning';
      Object.assign(stats,{status,last_event:kind,last_date:day});
      events.push({id:eventId,knowledge_id:id,kind,date:day});
      return progress;
    }
    if (['good','easy','hard','again'].includes(kind)) stats.quiz_count++;
    if ((kind==='good'||kind==='easy') && !stats.correct_dates.includes(day)) stats.correct_dates.push(day);
    if (kind==='practice'||kind==='mock') stats[kind]++;
    if (kind==='again') {stats.wrong++;stats.last_wrong=day;}
    let status='learning';
    if (stats.correct_dates.length>=2) status='understood';
    if (stats.correct_dates.length>=2 && stats.practice) status='practiced';
    if (stats.correct_dates.length>=3 && stats.practice && stats.mock) status='mastered';
    if (kind==='again'||kind==='hard') status='learning';
    Object.assign(stats,{status,last_event:kind,last_date:day});
    events.push({id:eventId,knowledge_id:id,kind,date:day});
    return progress;
  }
  function review(current,rating,day) {
    if (!['again','hard','good','easy'].includes(rating)) throw Error('invalid rating');
    const sched=[1,3,7,15,30,60];
    let reps=Number(current?.reps)||0, lapses=Number(current?.lapses)||0, interval=1;
    const prevInterval=Number(current?.interval)||(reps>0?sched[Math.min(reps-1,5)]:1);
    if(rating==='again') {reps=0;interval=1;lapses++;}
    else if(rating==='hard') {
      if(reps<=1) interval=1;
      else {reps=Math.max(1,reps-1);interval=Math.max(1,Math.floor(prevInterval*0.6+0.5));}
    }
    else if(rating==='easy') {reps+=2;interval=sched[Math.min(reps,5)];}
    else {reps++;interval=sched[Math.min(reps-1,5)];}
    const date=new Date(day+'T00:00:00Z'); date.setUTCDate(date.getUTCDate()+interval);
    return {reps,interval,lapses,last_rating:rating,last_review:day,next_due:date.toISOString().slice(0,10)};
  }
  function weak(catalog,progress) {
    return (catalog.knowledge||[]).map(n=>{
      const s=progress.knowledge_progress?.[n.id]||{};
      const rank=levels.indexOf(s.status||'not_started');
      return {...n,evidence:s,weakness:(s.last_event==='again'?20:0)+(s.wrong||0)*2+(n.priority==='P0'?5:0)-rank};
    }).filter(n=>n.evidence.last_date).sort((a,b)=>b.weakness-a.weakness);
  }
  return {levels,migrate,merge,event,review,weak};
});
