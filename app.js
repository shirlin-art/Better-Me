/* Better-Me: static app, one JSON payload per signed-in user in Supabase. */

// Public browser configuration: the publishable key is meant for client-side use; RLS protects the data.
const SUPABASE_URL='https://opkwgrwpgrjawukmwmoh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_NAnK8seGaN70eMoP1tMeBw_Pl4RoAQ6';
const MEDIA_BUCKET='becoming-her-media';

/* ---------- Constants ---------- */
const ATTRS=['事业力','财务力','健康力','成长力','幸福力','社交力'];
const GOAL_TYPES=['事业','财务','健康','成长','爱情与家庭','旅行与体验','个人品牌','个人成长'];
const PLAN_TYPES=['计划','工作','运动','学习','生活'];
const THEMES={cream:['奶油','#f7f0e8','#54755f'],ocean:['海盐','#edf3f5','#3f6f86'],rose:['玫瑰','#faeeed','#a5566a'],lavender:['薰衣草','#f2eff8','#6b5c99']};
const TYPE_COLORS=['#5b8a72','#4f7ea3','#cf7a5c','#8a6fb0','#c29a3a','#b85f7f','#4d9a9a','#8b7a68'];
const PAGES={
  home:['我的世界','home'],tasks:['每日任务','check'],gratitude:['感恩日记','gem'],calendar:['成长日历','calendar'],goals:['年度目标','target'],
  vision:['我的远景板','image'],reports:['成长报告','chart'],attributes:['人生属性','gem'],tree:['我的成长树','tree'],
  wishes:['心愿商店','gift'],badges:['成就徽章','medal'],settings:['个人设置','settings']
};
const TABS=['home','tasks','calendar','goals'];
const ICONS={
  home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  check:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>',
  calendar:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 6-5 3 3 3-3 5 4"/>',
  chart:'<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>',
  gem:'<path d="M7 4h10l4 6-9 11L3 10z"/><path d="M3 10h18M12 21 8 10l2-6M12 21l4-11-2-6"/>',
  tree:'<path d="M12 21v-9M12 15l-3-2"/><path d="M12 3a5 5 0 0 1 5 5 4 4 0 0 1-1 8H8a4 4 0 0 1-1-8 5 5 0 0 1 5-5z"/>',
  gift:'<rect x="4" y="9" width="16" height="12" rx="2"/><path d="M4 13h16M12 9v12M12 9C9 9 7 8 7 6s4-3 5 3c1-6 5-5 5-3s-2 3-5 3z"/>',
  medal:'<circle cx="12" cy="15" r="6"/><path d="M8 10 5 3h5l2 5 2-5h5l-3 7"/>',
  settings:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  download:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'
};

/* ---------- Helpers ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const pad=n=>String(n).padStart(2,'0');
const dateKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayKey=()=>dateKey(),monthKey=()=>todayKey().slice(0,7);
const parseKey=k=>new Date(k+'T12:00:00');
const addDays=(k,n)=>{const d=parseKey(k);d.setDate(d.getDate()+n);return dateKey(d);};
const getLanguage=()=>['zh','en','ms'].includes(data?.settings?.language)?data.settings.language:'zh';
const getLocale=()=>({zh:'zh-CN',en:'en-MY',ms:'ms-MY'})[getLanguage()];
const fmtDate=k=>new Intl.DateTimeFormat(getLocale(),{month:'long',day:'numeric',weekday:'long'}).format(parseKey(k));
const num=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const same=(a,b)=>Number(a)===Number(b);
const option=(v,label,sel)=>`<option value="${esc(v)}" ${sel?'selected':''}>${esc(label)}</option>`;
const bar=p=>`<div class="progress"><span style="width:${clamp(p,0,100)}%"></span></div>`;
// Strictly increasing, so two items added in the same millisecond never share an id.
let lastId=0;const newId=()=>lastId=Math.max(Date.now(),lastId+1);
let toastTimer;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200);}

/* ---------- Data model ---------- */
const emptyData=()=>({tasks:[],goals:[],wishes:[],visionCards:[],gratitude:{},planner:{},completionLog:[],missedLog:{},reflections:{},history:{},redeemed:[],
  xp:0,coins:0,streak:0,attributes:Object.fromEntries(ATTRS.map(a=>[a,0])),profile:{name:''},settings:null});

const defaultSettings=()=>{const d=new Date();return {year:d.getFullYear()+(d.getMonth()>=10?1:0),title:'BETTER ME',motto:'今天比昨天前进一点，就已经在成长了。',theme:'cream',language:'zh',reminderEnabled:false,reminderTime:'20:00',reminderDays:[0,1,2,3,4,5,6],reminderChannel:'both',weekStart:0,goalTypes:[...GOAL_TYPES],planTypes:[...PLAN_TYPES],onboarded:false};};

function newUserData(){
  const d=emptyData();
  d.settings=defaultSettings();
  d.tasks=[['运动 30 分钟','健康力',15],['阅读或学习 15 分钟','成长力',10],['记录今天的一件小进步','幸福力',5]].map(([name,category,xp],i)=>({id:i+1,name,category,xp,done:false,repeat:'daily'}));
  d.wishes=[{id:1,name:'一趟想去的旅行',cost:1000,icon:'✈️'},{id:2,name:'一件喜欢很久的礼物',cost:500,icon:'🎀'}];
  d.visionCards=[['事业','我想成为怎样的专业人士？'],['健康','我想拥有怎样的身体和精力？'],['关系','我想和谁一起创造回忆？'],['体验','我想去哪里，学会什么？']].map(([title,detail],i)=>({id:i+1,title,detail}));
  return d;
}

// Accounts from before planners were customisable. The board's text used to live in the code; move it into the account.
const LEGACY_CARDS=[
  ['事业与自信','继续做好 Spine Implant Rep。更主动地拜访 Spine Surgeons，自信沟通、跟进病例，也敢于表达自己的专业价值。',2,'Confident & capable','敢于主动接触 Surgeon，自信表达'],
  ['财务与 RM100K','把健康食品小事业一步步做起来，发展姜枣膏、姜汁与桂花糖蜜，朝 RM100,000 年度额外收入目标前进。',1,'RM100K extra income','发展姜枣膏、姜汁与桂花糖蜜'],
  ['健康与力量','每周运动 4 次。练出有力量的身体，持续力量训练、跑步、爬山与球类运动。',3,'Strong, healthy body','每周运动 4 次：力量、跑步、hiking'],
  ['爱情与婚礼','和爱的人一起筹备一场真正喜欢的婚礼。以 KL 为主要计划，也为槟城保留合适的空间。',5,'Love & wedding','和爱的人一起筹备喜欢的婚礼'],
  ['旅行与冒险','和家人、伴侣一起旅行，探索台湾与中国；完成潜水与自由潜水学习，继续登山，也带忆思一起创造回忆。',6,'Travel & adventure','家人旅行、潜水、登山，带忆思旅行'],
  ['个人品牌与 AI','建立真实、有温度的个人 IP，持续练习英文与表达，学习 AI，并把技能转化为实际收入。',4,'Personal brand & AI','建立真实个人IP，持续学习AI']
];
function upgradeLegacy(d){
  d.settings={...defaultSettings(),year:2027,title:'BECOMING HER',motto:"Don't just dream about her. Become her.",onboarded:true};
  const old=Array.isArray(d.visionCards)?d.visionCards:[];
  d.visionCards=LEGACY_CARDS.map(([title,detail,goalId,oldTitle,oldDetail],i)=>{
    const c=old.find(x=>same(x.id,i+1))||{};
    return {...c,id:i+1,goalId,title:c.title&&c.title!==oldTitle?c.title:title,detail:c.detail&&c.detail!==oldDetail?c.detail:detail};
  });
  d.visionCards.push({id:7,title:'在海里自由呼吸',detail:'完成自由潜水学习，感受海洋、安静与自由。一步一步，安全地探索更大的世界。'});
}
function normalize(raw){
  const d={...emptyData(),...raw};
  for(const k of ['tasks','goals','wishes','visionCards','completionLog','redeemed'])if(!Array.isArray(d[k]))d[k]=[];
  for(const k of ['planner','missedLog','reflections','history','attributes','profile','gratitude'])if(!d[k]||typeof d[k]!=='object')d[k]={};
  if(!d.settings)upgradeLegacy(d);
  d.settings={...defaultSettings(),...d.settings};
  // Photos used to ship with the site; they are now only in each account's private storage.
  d.visionCards.forEach(c=>{delete c.img;});delete d.profile.coverImg;
  d.goals.forEach(g=>{g.year=Number(g.year)||d.settings.year;g.progress=Number(g.progress)||0;});
  return d;
}

let data=emptyData(),page='home',user=null;
let authChecked=false,loaded=false,loadFailed=false;
let rolled=false;                            // a new day was started on this copy but not sent yet
let syncBase=null,dirty=false;               // cloud version this copy came from; whether it has unsent edits
let calDate=todayKey(),calMonth=monthKey(),goalYear=null,refMonth=monthKey();
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);

/* ---------- Saving and syncing ---------- */
const cacheKey=()=>'better-me:'+user.id;     // one cache per account: people can share a device
function saveLocal(){if(!user)return;try{localStorage.setItem(cacheKey(),JSON.stringify({data,base:syncBase,dirty}));}catch(e){console.error(e);}}
function readCache(){try{return JSON.parse(localStorage.getItem(cacheKey()));}catch(e){return null;}}
function setSync(t){$('sync-label').textContent=t;}
function save(){dirty=true;rolled=false;saveLocal();return push();}
let pushing=null,pushAgain=false;
function push(){
  if(pushing){pushAgain=true;return pushing;}
  pushing=(async()=>{
    do{
      pushAgain=false;
      const uid=user?.id;if(!uid)return;
      if(!navigator.onLine){setSync('离线 · 已存在本机');return;}
      setSync('正在同步…');
      const stamp=new Date().toISOString();let error;
      try{({error}=await sb.from('growth_profiles').upsert({user_id:uid,payload:data,updated_at:stamp},{onConflict:'user_id'}));}catch(e){error=e;}
      if(user?.id!==uid)return;
      if(error){console.error(error);setSync('同步失败 · 已存在本机');return;}
      syncBase=stamp;if(!pushAgain)dirty=false;saveLocal();setSync('已同步');
    }while(pushAgain);
  })().finally(()=>{pushing=null;});
  return pushing;
}
async function load(){
  const uid=user?.id;if(!uid)return;
  if(!loaded){
    const c=readCache();
    if(c?.data){data=normalize(c.data);syncBase=c.base;dirty=!!c.dirty;loaded=true;startDay();render();}
  }
  if(pushing)await pushing;
  if(user?.id!==uid)return;
  if(!navigator.onLine){setSync('离线 · 已存在本机');if(!loaded){loadFailed=true;render();}else if(startDay())render();return;}
  const startBase=syncBase;let row,error;
  try{({data:row,error}=await sb.from('growth_profiles').select('payload,updated_at').eq('user_id',uid).maybeSingle());}catch(e){error=e;}
  if(user?.id!==uid)return;
  // Never fall through to a blank profile here: saving one would overwrite the real account.
  if(error){console.error(error);setSync('读取失败');if(!loaded){loadFailed=true;render();}return;}
  if(loaded&&syncBase!==startBase)return;    // an edit was sent while this was loading; it is newer
  const unchanged=row&&syncBase&&Date.parse(row.updated_at)===Date.parse(syncBase);
  if(loaded&&dirty){
    if(!row||unchanged||confirm('这台设备有尚未同步的修改，但云端已被另一台设备更新。\n\n「确定」保留本机版本，「取消」改用云端版本。')){if(startDay())render();await save();return;}
  }else if(loaded&&unchanged){const fresh=startDay();if(rolled)save();else setSync('已同步');if(fresh)render();return;}
  const hasRow=row?.payload&&Object.keys(row.payload).length;
  const legacy=hasRow&&!row.payload.settings;
  data=hasRow?normalize(row.payload):newUserData();
  syncBase=row?.updated_at||null;dirty=rolled=false;loaded=true;loadFailed=false;goalYear=null;
  if(rollover()||legacy)save();else{saveLocal();setSync('已同步');}
  render();
}
function setUser(next){
  authChecked=true;
  if(next?.id===user?.id){user=next||null;if(!next)render();return;}
  user=next||null;data=emptyData();loaded=loadFailed=dirty=rolled=false;syncBase=null;goalYear=null;
  document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove());
  render();if(user)load();
}
// Offline, an expired session cannot be refreshed, so read who is signed in from the stored one.
function storedUser(){try{return JSON.parse(localStorage.getItem('sb-'+new URL(SUPABASE_URL).hostname.split('.')[0]+'-auth-token'))?.user||null;}catch(e){return null;}}
// Starting a new day waits for the cloud check in load(), so it never overwrites newer edits from another device.
function startDay(){const r=rollover();if(r)rolled=true;return r;}
const isBusy=()=>!!document.querySelector('.modal-backdrop')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&document.activeElement.type!=='checkbox';
function refresh(){
  if(user&&!document.hidden&&!isBusy())load();
}

/* ---------- Tasks, goals, history ---------- */
// At the start of a new day: daily tasks reopen, finished one-off tasks leave the list, and the day before is kept for the calendar.
function rollover(){
  const today=todayKey(),prev=data.taskDate;
  if(prev&&prev>=today)return false;
  if(prev){const missed=data.tasks.filter(t=>!t.done).map(t=>({name:t.name,category:t.category}));if(missed.length)data.missedLog[prev]=missed;}
  const doneToday=t=>data.completionLog.some(x=>same(x.taskId,t.id)&&x.date===today);
  data.tasks=data.tasks.filter(t=>!(t.done&&t.repeat==='once'&&!doneToday(t)));
  data.tasks.forEach(t=>{if(t.done&&!doneToday(t)){t.done=false;t.appliedGoalContribution=0;}});
  data.taskDate=today;
  return true;
}
const isNumeric=g=>Number(g?.target)>0;
const unitOf=g=>isNumeric(g)?(g.unit||''):'%';
function setProgress(g,v){
  if(isNumeric(g)){g.current=Math.max(0,Math.round(v*100)/100);g.progress=clamp(Math.floor(g.current/g.target*100),0,100);}
  else g.progress=clamp(Math.round(v),0,100);
}
const progressValue=g=>isNumeric(g)?Number(g.current)||0:g.progress;
function applyContribution(t){
  const g=data.goals.find(x=>same(x.id,t.goalId)),n=Number(t.goalContribution)||0;if(!g||!n)return;
  const before=progressValue(g);setProgress(g,before+n);
  t.appliedGoalContribution=progressValue(g)-before;t.appliedUnit=isNumeric(g)?'number':'percent';
}
function reverseContribution(t){
  const g=data.goals.find(x=>same(x.id,t.goalId)),n=t.appliedGoalContribution;t.appliedGoalContribution=0;
  if(g&&n&&(t.appliedUnit||'percent')===(isNumeric(g)?'number':'percent'))setProgress(g,progressValue(g)-n);
}
function setTaskDone(t,done){
  if(t.done===done)return;
  const key=todayKey(),coins=Math.max(1,Math.round(t.xp/5)),points=Math.max(2,Math.round(t.xp/3)),cat=t.category||'成长力',s=done?1:-1;
  t.done=done;
  data.xp=Math.max(0,data.xp+s*t.xp);data.coins=Math.max(0,data.coins+s*coins);
  data.attributes[cat]=Math.max(0,(data.attributes[cat]||0)+s*points);
  data.history[key]=Math.max(0,(data.history[key]||0)+s);
  if(done){applyContribution(t);data.completionLog.push({taskId:t.id,name:t.name,category:cat,goalId:t.goalId||null,xp:t.xp,date:key});}
  else{reverseContribution(t);data.completionLog=data.completionLog.filter(x=>!(same(x.taskId,t.id)&&x.date===key));}
  data.streak=streak();
}
const level=()=>Math.floor(data.xp/500)+1,levelPct=()=>data.xp%500/5;
function streak(){let k=todayKey(),n=0;if(!(data.history[k]>0))k=addDays(k,-1);while(data.history[k]>0){n++;k=addDays(k,-1);}return n;}
function bestStreak(){let best=0;for(const k of Object.keys(data.history)){if(!(data.history[k]>0)||data.history[addDays(k,-1)]>0)continue;let n=0,d=k;while(data.history[d]>0){n++;d=addDays(d,1);}best=Math.max(best,n);}return best;}
const totalDone=()=>Object.values(data.history).reduce((a,b)=>a+Number(b||0),0);
const yearGoals=(y=data.settings.year)=>data.goals.filter(g=>g.year===y);
const goalName=id=>data.goals.find(g=>same(g.id,id))?.name;
const typeColor=t=>{const i=data.settings.planTypes.indexOf(t);return TYPE_COLORS[(i<0?TYPE_COLORS.length-1:i)%TYPE_COLORS.length];};
function day(k){
  const logged=data.completionLog.filter(x=>x.date===k),plans=data.planner[k]||[];
  // Older versions counted completions without recording their names.
  const count=Math.max(logged.length,Number(data.history[k])||0);
  return {logged,plans,missed:k<todayKey()?data.missedLog[k]||[]:[],count,unnamed:count-logged.length};
}
function weekly(){
  const today=todayKey(),days=Array.from({length:7},(_,i)=>{const key=addDays(today,i-6),d=parseKey(key);return {key,label:`${d.getMonth()+1}/${d.getDate()}`,count:day(key).count};});
  const recent=data.completionLog.filter(x=>x.date>=days[0].key&&x.date<=today);
  const counts=ATTRS.map(name=>({name,count:recent.filter(x=>x.category===name).length})).filter(x=>x.count).sort((a,b)=>b.count-a.count);
  const untouched=yearGoals().filter(g=>g.progress<100&&!recent.some(x=>same(x.goalId,g.id)));
  const linked=recent.filter(x=>x.goalId).length;
  const advice=!recent.length?'先从一件小事开始。完成任务就会累积对应的人生属性，不必每件事都关联年度目标。'
    :linked?`本周有 ${linked} 项行动推进了年度目标。其他行动也同样有价值，会累积对应的人生属性。`
    :`本周你最投入「${counts[0]?.name||'成长力'}」。若某项行动确实推进某个年度目标，可以在添加任务时关联它。`;
  return {days,recent,counts,untouched,advice};
}

/* ---------- Shared pieces ---------- */
const stat=(label,value,note='')=>`<div class="stat"><small>${label}</small><strong>${value}</strong>${note?`<em>${note}</em>`:''}</div>`;
const empty=t=>`<p class="empty">${t}</p>`;
function taskRows(){
  if(!data.tasks.length)return empty('还没有任务。添加一件今天想完成的小事吧。');
  return data.tasks.map(t=>{const g=data.goals.find(x=>same(x.id,t.goalId)),n=Number(t.goalContribution)||0;
    return `<div class="row task ${t.done?'done':''}"><label class="check"><input type="checkbox" data-task="${t.id}" ${t.done?'checked':''}><span><b>${esc(t.name)}</b><small>${esc(t.category||'成长力')} · +${t.xp} XP${g?` · 推进「${esc(g.name)}」${n?` +${num(n)}${esc(unitOf(g))}`:''}`:''}</small></span></label>
    <button class="pill" data-act="repeat" data-id="${t.id}" title="点击切换：每天重复 / 只做一次">${t.repeat==='once'?'一次':'每天'}</button><button class="icon-btn" data-act="del-task" data-id="${t.id}" aria-label="删除任务 ${esc(t.name)}">${icon('close')}</button></div>`;}).join('');
}
function taskForm(){
  return `<form class="add-form" data-form="task"><input id="nt-name" required maxlength="120" placeholder="添加一个想完成的小任务" aria-label="任务名称">
  <div class="add-options"><select id="nt-cat" aria-label="人生属性">${ATTRS.map(a=>option(a,a,a==='成长力')).join('')}</select>
  <select id="nt-repeat" aria-label="重复">${option('daily','每天重复')}${option('once','只做一次')}</select>
  <select id="nt-goal" aria-label="关联年度目标">${option('','不关联目标')}${yearGoals().map(g=>option(g.id,g.name)).join('')}</select>
  <label class="contrib" id="nt-contrib" hidden>完成后 +<input id="nt-amount" type="number" min="0" step="any" value="1"><span id="nt-unit">%</span></label>
  <button class="primary">添加任务</button></div></form>`;
}
function goalCard(g){
  return `<article class="goal ${g.progress>=100?'achieved':''}"><div class="goal-top"><div><small class="kind">${esc(g.type||'个人成长')}</small><h4>${esc(g.name)}</h4></div><strong class="pct">${g.progress}%</strong></div>
  ${g.detail?`<p>${esc(g.detail)}</p>`:''}${bar(g.progress)}
  ${isNumeric(g)?`<div class="goal-num"><span><b>${num(g.current)}</b> / ${num(g.target)} ${esc(g.unit||'')}</span><form data-form="log-goal" data-id="${g.id}"><input type="number" step="any" required placeholder="+ 数量" aria-label="为 ${esc(g.name)} 增加的数量"><button class="secondary">记录</button></form></div>`:''}
  <div class="goal-foot"><small>${g.nextAction?`下一步：${esc(g.nextAction)}`:''}</small><button class="text-btn" data-act="edit-goal" data-id="${g.id}">编辑</button></div></article>`;
}
const attrCards=()=>`<div class="attrs">${ATTRS.map(k=>`<div><span>${k}</span><b>${data.attributes[k]||0}</b>${bar(data.attributes[k]||0)}</div>`).join('')}</div>`;
const STAGES=[[0,'一颗种子'],[100,'萌芽期'],[500,'小树苗'],[1200,'茁壮成长'],[2500,'繁盛结果']];
const stage=()=>STAGES.findLastIndex(s=>data.xp>=s[0]);
// The tree grows with XP; each achieved goal adds a blossom.
function treeArt(){
  const s=stage(),h=[14,46,84,112,132][s],top=214-h;
  const crowns=[[],[],[[0,0,34],[-24,16,24],[24,16,24]],[[0,-8,44],[-38,16,34],[38,16,34],[0,24,38]],[[0,-18,50],[-46,6,40],[46,6,40],[-24,30,38],[26,30,38],[0,8,46]]][s];
  const spots=[[0,-30],[-40,2],[38,-4],[-14,12],[20,20],[-52,18],[54,16],[4,-6],[-26,-18],[28,-26]];
  const blossoms=s>=2?spots.slice(0,data.goals.filter(g=>g.progress>=100).length):[],k=s===2?.6:1;
  return `<svg class="tree-art" viewBox="0 0 320 250" role="img" aria-label="成长树：${STAGES[s][1]}"><ellipse cx="160" cy="222" rx="118" ry="16" class="ground"/>
  ${s===0?'<ellipse cx="160" cy="212" rx="11" ry="8" class="trunk"/><path d="M160 206c0-9 5-13 12-14 0 8-4 13-12 14z" class="leaf-a"/>'
  :`<path d="M160 218C157 ${216-h*.5} 162 ${216-h*.7} 160 ${top}" class="stem" stroke-width="${[0,5,8,12,16][s]}"/>`}
  ${s===1?`<path d="M160 ${top+14}c-4-26-26-32-44-32 2 24 18 36 44 32z" class="leaf-a"/><path d="M160 ${top+6}c2-24 20-34 40-34 0 24-16 38-40 34z" class="leaf-b"/>`:''}
  ${crowns.map(([x,y,r],i)=>`<circle cx="${160+x}" cy="${top+y}" r="${r}" class="${i%2?'leaf-b':'leaf-a'}"/>`).join('')}
  ${blossoms.map(([x,y])=>`<circle cx="${160+x*k}" cy="${top+y*k}" r="6" class="blossom"/>`).join('')}</svg>`;
}
const planRow=(x,i,k)=>`<div class="row"><label class="check"><input type="checkbox" data-plan="${i}" data-date="${k}" ${x.done?'checked':''}><span><b>${esc(x.text)}</b><small><i class="dot" style="background:${typeColor(x.type)}"></i>${esc(x.type||'计划')}${x.goalId&&goalName(x.goalId)?` · ${esc(goalName(x.goalId))}`:''}</small></span></label><button class="icon-btn" data-act="del-plan" data-i="${i}" data-date="${k}" aria-label="删除计划 ${esc(x.text)}">${icon('close')}</button></div>`;

/* ---------- Pages ---------- */
const VIEWS={
  home(){
    const s=data.settings,done=data.tasks.filter(t=>t.done).length,total=data.tasks.length,pct=total?Math.round(done/total*100):0,h=new Date().getHours(),k=todayKey(),plans=data.planner[k]||[];
    const hi=h<5?'夜深了':h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好',goals=[...yearGoals()].sort((a,b)=>(a.progress>=100)-(b.progress>=100)).slice(0,3);
    return `<section class="hero"><div><h2>${hi}${data.profile.name?`，${esc(data.profile.name)}`:''}</h2><p>${esc(s.motto)}</p>
      <div class="hero-progress"><span>今日任务 <b>${done}/${total}</b></span>${bar(pct)}</div>
      <div class="hero-stats"><span><b>Lv.${level()}</b>等级</span><span><b>${data.coins}</b>金币</span><span><b>${streak()}</b>天连续</span></div></div>
      <button class="hero-tree" data-go="tree" aria-label="查看我的成长树">${treeArt()}</button></section>
    ${installBanner()}
    <div class="cols"><div>
      <section class="panel"><div class="head"><h3>今日任务</h3><small>${pct}% 完成</small></div>${taskRows()}${taskForm()}</section>
      <section class="panel"><div class="head"><h3>今日安排</h3><button class="text-btn" data-go="calendar">打开日历</button></div>${plans.length?plans.map((x,i)=>planRow(x,i,k)).join(''):empty('今天没有特别安排。')}</section>
    </div><div>
      <section class="panel"><div class="head"><h3>${s.year} 年度目标</h3><button class="text-btn" data-go="goals">全部</button></div>${goals.length?goals.map(g=>`<div class="mini-goal"><div><b>${esc(g.name)}</b><span>${g.progress}%</span></div>${bar(g.progress)}</div>`).join(''):empty('还没有年度目标。')}</section>
      <section class="panel"><div class="head"><h3>人生属性</h3></div>${attrCards()}</section>
      <section class="panel"><div class="head"><h3>本周洞察</h3><button class="text-btn" data-go="reports">报告</button></div><p class="note">${esc(weekly().advice)}</p></section>
    </div></div>`;
  },
  tasks(){
    return `<section class="panel"><div class="head"><h3>今天，做一点点就很好</h3><small>${data.tasks.filter(t=>t.done).length}/${data.tasks.length} 完成</small></div>
    <p class="muted">「每天」的任务隔天会自动重新开始，「一次」的任务完成后会收进日历。点击标签可以切换。</p>${taskRows()}${taskForm()}
    <button class="text-btn" data-act="open-day" data-date="${addDays(todayKey(),-1)}">回看昨天的任务</button></section>`;
  },
  calendar(){
    const [y,m]=calMonth.split('-').map(Number),ws=Number(data.settings.weekStart)||0,first=(new Date(y,m-1,1).getDay()-ws+7)%7,n=new Date(y,m,0).getDate(),today=todayKey();
    const names=['日','一','二','三','四','五','六'];let cells='',doneSum=0,active=0;
    for(let i=1;i<=n;i++){
      const k=`${calMonth}-${pad(i)}`,d=day(k);doneSum+=d.count;if(d.count)active++;
      const items=[...d.plans.map(p=>[p.text,typeColor(p.type),p.done]),...d.logged.map(x=>[x.name,'var(--accent)',true])];
      cells+=`<button class="day heat-${d.count?Math.min(4,Math.ceil(d.count/2)):0} ${k===today?'is-today':''}" data-act="pick-day" data-date="${k}" aria-pressed="${k===calDate}" aria-label="${i}日，完成 ${d.count} 项，计划 ${d.plans.length} 项"><b>${i}</b><span class="day-items">${items.slice(0,2).map(([t,c,f])=>`<i class="${f?'fin':''}" style="--c:${c}">${esc(t)}</i>`).join('')}${items.length>2?`<em>+${items.length-2}</em>`:''}</span><span class="day-dots">${items.slice(0,3).map(([,c])=>`<i style="background:${c}"></i>`).join('')}</span></button>`;
    }
    const d=day(calDate),xp=d.logged.reduce((a,x)=>a+(Number(x.xp)||0),0);
    return `<div class="cal-layout"><section class="panel"><div class="head cal-head"><h3>${y} 年 ${m} 月</h3><div class="btns"><button class="icon-btn" data-act="month" data-n="-1" aria-label="上个月">${icon('left')}</button><button class="secondary" data-act="cal-today">今天</button><button class="icon-btn" data-act="month" data-n="1" aria-label="下个月">${icon('right')}</button></div></div>
      <div class="cal">${Array.from({length:7},(_,i)=>`<div class="wd">${names[(i+ws)%7]}</div>`).join('')}${'<div></div>'.repeat(first)}${cells}</div>
      <p class="cal-sum">这个月完成 <b>${doneSum}</b> 项任务，行动了 <b>${active}</b> 天。颜色越深，完成越多。</p></section>
    <section class="panel day-detail" id="day-detail"><div class="head"><div><h3>${fmtDate(calDate)}</h3><small>${calDate===today?'今天':calDate<today?'过去的记录':'未来的安排'}</small></div><input type="date" id="cal-date" value="${calDate}" aria-label="跳到日期"></div>
      <h4>完成的任务 <span>${d.count}${xp?` · +${xp} XP`:''}</span></h4>
      ${d.logged.map(x=>`<div class="row log"><span class="tick">${icon('check')}</span><span><b>${esc(x.name)}</b><small>${esc(x.category||'')}${x.goalId&&goalName(x.goalId)?` · ${esc(goalName(x.goalId))}`:''}</small></span></div>`).join('')}
      ${d.unnamed>0?`<p class="muted">另有 ${d.unnamed} 项完成记录来自旧版本，当时没有保存任务名称。</p>`:''}${d.count?'':empty(calDate>today?'这一天还没到。':'这一天没有完成记录。')}
      ${d.missed.length?`<h4>当天未完成 <span>${d.missed.length}</span></h4>${d.missed.map(x=>`<div class="row log missed"><span class="tick"></span><span><b>${esc(x.name)}</b><small>${esc(x.category||'')}</small></span></div>`).join('')}`:''}
      <h4>计划安排 <span>${d.plans.filter(x=>x.done).length}/${d.plans.length}</span></h4>${d.plans.map((x,i)=>planRow(x,i,calDate)).join('')}
      <form class="add-form" data-form="plan"><input id="np-text" required maxlength="160" placeholder="为这一天添加安排" aria-label="计划内容"><div class="add-options"><select id="np-type" aria-label="计划类型">${data.settings.planTypes.map(t=>option(t,t)).join('')}</select><select id="np-goal" aria-label="关联年度目标">${option('','不关联目标')}${data.goals.filter(g=>g.year===data.settings.year||g.year===Number(calDate.slice(0,4))).map(g=>option(g.id,g.name)).join('')}</select><button class="primary">添加安排</button></div></form>
      <button class="text-btn" data-go="settings">自定义计划类型</button></section></div>`;
  },
  goals(){
    goalYear=goalYear||data.settings.year;
    const goals=yearGoals(goalYear),done=goals.filter(g=>g.progress>=100).length,avg=goals.length?Math.round(goals.reduce((a,g)=>a+g.progress,0)/goals.length):0;
    const types=[...new Set([...data.settings.goalTypes,...goals.map(g=>g.type||'个人成长')])];
    return `<section class="year-hero"><div class="year-pick"><button class="icon-btn" data-act="year" data-n="-1" aria-label="上一年">${icon('left')}</button><strong>${goalYear}</strong><button class="icon-btn" data-act="year" data-n="1" aria-label="下一年">${icon('right')}</button></div>
      <div><h2>${goals.length?`${goals.length} 个目标，已实现 ${done} 个`:'这一年还没有目标'}</h2>${bar(avg)}<p>平均进度 ${avg}%${goalYear!==data.settings.year?` · <button class="text-btn" data-act="use-year">把 ${goalYear} 设为当前年度</button>`:''}</p></div><button class="primary" data-act="new-goal">新增目标</button></section>
    ${goals.length?types.map(t=>{const g=goals.filter(x=>(x.type||'个人成长')===t);return g.length?`<section class="goal-group"><h3>${esc(t)}</h3><div class="goal-grid">${g.map(goalCard).join('')}</div></section>`:'';}).join(''):`<section class="panel">${empty('写下一个你真正想实现的目标。可以设定数字，例如「存款 10,000 元」或「运动 150 次」。')}</section>`}`;
  },
  vision(){
    const p=data.profile,s=data.settings;
    return `<section class="vision-cover ${p.coverPath?'':'plain'}"><div><h2>${esc(s.year)}<br>${esc(s.title)}</h2><p>${esc(s.motto)}</p><button class="secondary" data-act="edit-cover">更换封面</button></div>${p.coverPath?photo(p.coverPath,p.coverX,p.coverY,'愿景封面'):''}</section>
    <div class="vision-grid">${data.visionCards.map((c,i)=>`<article class="vision-card">${photo(c.imagePath,c.imageX,c.imageY,c.title)||`<div class="no-photo" style="--c:${TYPE_COLORS[i%8]}"><button class="secondary" data-act="edit-card" data-id="${c.id}">添加照片</button></div>`}<div><h3>${esc(c.title)}</h3><p>${esc(c.detail)}</p><div class="btns"><button class="text-btn" data-act="edit-card" data-id="${c.id}">编辑</button>${goalName(c.goalId)?`<button class="text-btn" data-act="edit-goal" data-id="${c.goalId}">查看目标</button>`:''}</div></div></article>`).join('')}
    <button class="vision-add" data-act="edit-card">＋ 新增愿景</button></div>`;
  },
  gratitude(){
    const saved=data.gratitude[todayKey()]||[];
    const history=Object.keys(data.gratitude).filter(k=>Array.isArray(data.gratitude[k])&&data.gratitude[k].length).sort().reverse();
    return `<section class="panel"><div class="head"><h3>今天，感恩五件事</h3><small>${saved.filter(x=>String(x||'').trim()).length}/5</small></div>
      <p class="muted">可以是任何事情：一个人、一件小事、一份礼物、一段经历，也可以是自己的身体、心情、勇气或内在力量。没有大小之分，真实就好。</p>
      <form data-form="gratitude"><label>今天的感恩记录 <small class="muted">每一行写一件事，至少五件</small><textarea id="gratitude-text" rows="9" placeholder="1. 感恩今天身体健康，有力气完成事情。&#10;2. 感恩有人关心我。&#10;3. 感恩一顿温暖的饭。&#10;4. 感恩自己愿意学习和成长。&#10;5. 感恩今天给自己的一点时间。">${esc(saved.join('\n'))}</textarea></label>
      <button class="primary">保存今天的感恩日记</button></form>
      <p class="note">小提醒：写下五件就很好，不需要刻意正面，也不必和别人比较。</p></section>
      ${history.length?'<section class="panel"><div class="head"><h3>感恩足迹</h3><small>'+history.length+' 天有记录</small></div>'+history.map(k=>`<div class="row log"><span class="grow"><b>${esc(k)}</b><small>${data.gratitude[k].length} 件感恩的事</small></span><button class="text-btn" data-act="open-gratitude" data-date="${esc(k)}">查看</button></div>`).join('')+'</section>':''}`;
  },
  reports(){
    const w=weekly(),max=Math.max(1,...w.days.map(x=>x.count)),keys=Object.keys(data.reflections).filter(k=>String(data.reflections[k]||'').trim()).sort().reverse(),opts=[...new Set([monthKey(),refMonth,...keys])].sort().reverse(),linked=w.recent.filter(x=>x.goalId&&goalName(x.goalId)).reverse();
    return `<div class="stats">${stat('近 7 天完成',w.days.reduce((a,x)=>a+x.count,0))}${stat('累计完成',totalDone())}${stat('累计经验',num(data.xp),'Lv.'+level())}${stat('最长连续',bestStreak()+' 天')}</div>
    <p class="note">${esc(w.advice)}</p>
    <div class="cols"><section class="panel"><div class="head"><h3>最近 7 天</h3></div><div class="week">${w.days.map(x=>`<button data-act="open-day" data-date="${x.key}" aria-label="${x.label} 完成 ${x.count} 项"><b>${x.count||''}</b><i style="height:${x.count/max*100}%"></i><small>${x.label}</small></button>`).join('')}</div></section>
    <section class="panel"><div class="head"><h3>行动分布</h3></div>${w.counts.length?w.counts.map(x=>`<div class="mini-goal"><div><b>${x.name}</b><span>${x.count} 项</span></div>${bar(x.count/w.recent.length*100)}</div>`).join(''):empty('完成任务后，这里会显示你的行动分布。')}</section></div>
    <div class="cols"><section class="panel"><div class="head"><h3>推进目标的行动</h3><small>最近 7 天</small></div>${linked.length?linked.map(x=>`<div class="row log"><span class="tick">${icon('check')}</span><span><b>${esc(x.name)}</b><small>${esc(goalName(x.goalId))} · ${esc(x.date)}</small></span></div>`).join(''):empty('添加任务时选择年度目标，完成后会显示在这里。')}</section>
    <section class="panel"><div class="head"><h3>本周还没推进的目标</h3></div>${w.untouched.length?w.untouched.slice(0,4).map(g=>`<div class="row log"><span><b>${esc(g.name)}</b><small>${esc(g.nextAction||'安排一个最小的下一步')}</small></span></div>`).join(''):empty('没有遗漏，做得很好。')}</section></div>
    <section class="panel"><div class="head"><h3>月度回顾</h3><select id="ref-month" aria-label="回顾月份">${opts.map(k=>option(k,k+(k===monthKey()?' · 本月':''),k===refMonth)).join('')}</select></div>
      <textarea id="ref-text" rows="6" aria-label="月度回顾内容" placeholder="这个月我最骄傲的一件事是？我克服了什么？下个月想为自己做什么？">${esc(data.reflections[refMonth]||'')}</textarea>
      <div class="btns"><button class="primary" data-act="save-ref">保存回顾</button>${data.reflections[refMonth]?'<button class="secondary" data-act="del-ref">删除这篇</button>':''}</div>
      ${keys.length?`<h4>过往回顾 <span>${keys.length}</span></h4>${keys.map(k=>`<button class="row ref" data-act="open-ref" data-k="${esc(k)}"><span><b>${esc(k)}</b><small>${esc(data.reflections[k].slice(0,80))}</small></span></button>`).join('')}`:''}</section>`;
  },
  attributes(){return `<section class="panel"><p class="muted">分数会随你完成的任务累积。它不是对你的评价，而是成长记录。</p>${attrCards()}</section><section class="panel"><dl class="defs"><dt>事业力</dt><dd>工作推进、客户与专业能力</dd><dt>财务力</dt><dd>收入、储蓄与理财行动</dd><dt>健康力</dt><dd>运动、饮食与休息</dd><dt>成长力</dt><dd>学习新技能、阅读与练习</dd><dt>幸福力</dt><dd>自我照顾、关系与生活体验</dd><dt>社交力</dt><dd>主动沟通、建立连接</dd></dl></section>`;},
  tree(){const s=stage(),next=STAGES[s+1];return `<section class="panel tree-page">${treeArt()}<h2>${STAGES[s][1]}</h2><p class="muted">Lv.${level()} · 累计 ${num(data.xp)} XP${next?` · 再 ${num(next[0]-data.xp)} XP 进入「${next[1]}」`:''}</p>${bar(levelPct())}<p class="muted">长成小树苗之后，每实现一个年度目标，树上就会多开一朵花。</p></section>`;},
  wishes(){return `<section class="panel"><div class="head"><h3>把努力兑换成喜欢的生活</h3><strong class="coins">${data.coins} 金币</strong></div><p class="muted">金币是游戏内的奖励积分，不代表真实货币。</p>
    ${data.wishes.map(w=>`<div class="row"><span class="wish-icon">${esc(w.icon||'🎁')}</span><span class="grow"><b>${esc(w.name)}</b><small>${num(w.cost)} 金币</small></span><button class="secondary" data-act="redeem" data-id="${w.id}">兑换</button><button class="icon-btn" data-act="del-wish" data-id="${w.id}" aria-label="删除心愿 ${esc(w.name)}">${icon('close')}</button></div>`).join('')||empty('还没有心愿。')}
    <form class="add-form inline" data-form="wish"><input id="nw-name" required maxlength="80" placeholder="想奖励自己什么？" aria-label="心愿"><input id="nw-cost" type="number" min="1" required placeholder="金币" aria-label="所需金币"><button class="primary">添加心愿</button></form>
    <h4>最近兑换</h4>${data.redeemed.length?data.redeemed.slice(-5).reverse().map(x=>`<div class="row log"><span><b>${esc(x.name)}</b><small>${esc(x.date||'')} · ${num(x.cost)} 金币</small></span></div>`).join(''):empty('还没有兑换记录，慢慢来。')}</section>`;},
  badges(){
    const n=c=>data.completionLog.filter(x=>x.category===c).length,t=totalDone();
    const list=[['🌱','初次启程','完成第一项任务',t,1],['🔥','连续行动','连续成长 7 天',bestStreak(),7],['💬','勇敢开口','完成 5 项社交力任务',n('社交力'),5],['🏃','身体行动派','完成 20 项健康力任务',n('健康力'),20],['📚','持续学习','完成 30 项成长力任务',n('成长力'),30],['💼','专业推进','完成 30 项事业力任务',n('事业力'),30],['💰','财富播种者','完成 10 项财务力任务',n('财务力'),10],['🌟','说到做到','实现第一个年度目标',data.goals.filter(g=>g.progress>=100).length,1],['🌳','茁壮成长','累计 1,000 XP',data.xp,1000],['✨','百次行动','完成 100 项任务',t,100]];
    return `<div class="badges">${list.map(([i,name,how,v,max])=>`<div class="panel badge ${v>=max?'got':''}"><span>${i}</span><b>${name}</b><small>${how}</small>${v>=max?'<em>已解锁</em>':`${bar(v/max*100)}<small>${num(Math.min(v,max))}/${num(max)}</small>`}</div>`).join('')}</div>`;
  },
  settings(){
    const p=data.profile,s=data.settings;
    return `<div class="cols"><div><section class="panel"><div class="head"><h3>个人资料</h3></div><div class="avatar-row"><span class="avatar big">${avatar()}</span><div class="btns"><label class="secondary file">更换头像<input type="file" accept="image/*" data-upload="avatar"></label>${p.avatarPath?'<button class="text-btn" data-act="rm-avatar">移除</button>':''}</div></div>
      ${p.avatarPath?[['avatarZoom','缩放',100,250,100],['avatarX','左右',0,100,50],['avatarY','上下',0,100,50]].map(([k,l,a,b,d])=>`<label class="slider">${l}<input type="range" min="${a}" max="${b}" value="${p[k]??d}" data-avatar="${k}"></label>`).join(''):''}
      <form data-form="profile"><label>显示名称<input id="pf-name" maxlength="40" value="${esc(p.name)}"></label><label>关于我<textarea id="pf-bio" rows="2" maxlength="180">${esc(p.bio)}</textarea></label><button class="primary">保存资料</button></form></section>
      <section class="panel"><div class="head"><h3>账号</h3></div><p class="muted">已登录：${esc(user.email||'账户')}<br>每个账号都有自己独立的计划本、目标和照片。</p><button class="secondary" data-act="sign-out">退出登录</button></section>
      <section class="panel"><div class="head"><h3>安装 App</h3></div><p class="muted">${isInstalled()?'你正在使用已安装的 Better-Me。':'安装到手机或电脑桌面，全屏打开，离线也能查看。'}</p>${isInstalled()?'':`<button class="primary" data-act="install">${icon('download')}安装 Better-Me</button>`}</section></div>
    <div><section class="panel"><div class="head"><h3>我的计划本</h3></div><form data-form="planner"><div class="two"><label>当前年度<input id="st-year" type="number" min="2000" max="2100" required value="${s.year}"></label><label>界面语言<select id="st-language">${option('zh','简体中文',getLanguage()==='zh')}${option('en','English',getLanguage()==='en')}${option('ms','Bahasa Melayu',getLanguage()==='ms')}</select></label></div><label>一周从哪天开始<select id="st-week">${option(0,'星期日',s.weekStart==0)}${option(1,'星期一',s.weekStart==1)}</select></label></div><label>计划本标题<input id="st-title" maxlength="40" value="${esc(s.title)}"></label><label>给自己的一句话<input id="st-motto" maxlength="120" value="${esc(s.motto)}"></label><h4>个人提醒设置</h4><p class="muted">按自己的生活节奏安排提醒时间，你可以随时修改或关闭。</p><label><input id="st-reminder-enabled" type="checkbox" ${s.reminderEnabled?'checked':''}> 开启每日提醒</label><label>提醒时间<input id="st-reminder-time" type="time" value="${esc(s.reminderTime||'20:00')}"></label><label>通知方式<select id="st-reminder-channel">${option('inapp','仅 App 内提醒',(s.reminderChannel||'both')==='inapp')}${option('push','Push 通知',s.reminderChannel==='push')}${option('both','两者都要',(s.reminderChannel||'both')==='both')}</select></label><button class="primary">保存计划本与提醒设置</button></form>
      <h4>主题颜色</h4><div class="themes">${Object.entries(THEMES).map(([k,[n,bg,ac]])=>`<button data-act="theme" data-k="${k}" aria-pressed="${s.theme===k}"><i style="background:linear-gradient(135deg,${bg} 50%,${ac} 50%)"></i>${n}</button>`).join('')}</div></section>
      ${chipEditor('goalTypes','年度目标分类','例如：副业')}${chipEditor('planTypes','日历计划类型','例如：带孩子')}</div></div>`;
  }
};
const chipEditor=(k,title,ph)=>`<section class="panel"><div class="head"><h3>${title}</h3></div><div class="chips">${data.settings[k].map((t,i)=>`<span class="chip">${k==='planTypes'?`<i class="dot" style="background:${typeColor(t)}"></i>`:''}${esc(t)}<button data-act="del-chip" data-k="${k}" data-i="${i}" aria-label="移除 ${esc(t)}">${icon('close')}</button></span>`).join('')}</div><form class="add-form inline" data-form="chip" data-k="${k}"><input id="chip-${k}" required maxlength="16" placeholder="${ph}" aria-label="新增${title}"><button class="secondary">添加</button></form></section>`;
const photo=(path,x=50,y=50,alt='')=>path?`<img data-storage-path="${esc(path)}" alt="${esc(alt)}" style="object-position:${Number(x??50)}% ${Number(y??50)}%">`:'';
function avatar(){
  const p=data.profile;if(!p.avatarPath&&!p.avatarUrl)return p.name?esc([...p.name][0]):icon('user');
  return `<img ${p.avatarPath?`data-storage-path="${esc(p.avatarPath)}"`:`src="${esc(p.avatarUrl)}"`} alt="" style="${avatarCrop()}">`;
}
function avatarCrop(){const p=data.profile,z=(p.avatarZoom||100)/100;return `transform:translate(${(50-(p.avatarX??50))*(z-1)*.5}%,${(50-(p.avatarY??50))*(z-1)*.5}%) scale(${z})`;}

/* ---------- First visit ---------- */
const STARTERS=[['存款','财务',10000,'元'],['运动','健康',150,'次'],['阅读','成长',12,'本书'],['旅行','旅行与体验',2,'次'],['学会一项新技能','成长','',''],['陪伴家人','爱情与家庭',50,'次']];
const starterRow=([n,t,g,u]=['','个人成长','',''])=>`<div class="starter"><input class="s-name" maxlength="100" placeholder="目标名称" aria-label="目标名称" value="${esc(n)}"><select class="s-type" aria-label="分类">${GOAL_TYPES.map(x=>option(x,x,x===t)).join('')}</select><input class="s-target" type="number" min="0" step="any" placeholder="数字" aria-label="目标数字" value="${g}"><input class="s-unit" maxlength="12" placeholder="单位" aria-label="单位" value="${esc(u)}"><button type="button" class="icon-btn" data-act="rm-starter" aria-label="移除这个目标">${icon('close')}</button></div>`;
function onboarding(){
  const s=data.settings;
  return `<form class="panel onboard" data-form="onboard"><h2>先把计划本变成你的</h2><p class="muted">之后都可以在设置里修改。</p>
  <div class="two"><label>怎么称呼你？<input id="ob-name" required maxlength="40"></label><label>计划哪一年？<input id="ob-year" type="number" min="2000" max="2100" required value="${s.year}"></label></div>
  <div class="two stack"><label>计划本标题<input id="ob-title" maxlength="40" value="${esc(s.title)}"></label><label>给自己的一句话<input id="ob-motto" maxlength="120" value="${esc(s.motto)}"></label></div>
  <h4>这一年的目标</h4><p class="muted">选几个开始，或写自己的。有数字的目标会自动计算进度，没有数字也可以。</p>
  <div class="chips">${STARTERS.map((x,i)=>`<button type="button" class="chip" data-act="starter" data-i="${i}">＋ ${x[0]}</button>`).join('')}<button type="button" class="chip" data-act="starter">＋ 自己写</button></div><div id="starters"></div>
  <button class="primary wide">开始使用</button></form>`;
}

/* ---------- Install ---------- */
let installEvent=null;
const isInstalled=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function installBanner(){return isInstalled()||localStorage.getItem('better-me-install-hidden')?'':`<div class="install-banner"><img src="icons/icon.svg" alt="" width="40" height="40"><span><b>把 Better-Me 装到桌面</b><small>像 App 一样打开</small></span><button class="primary" data-act="install">安装</button><button class="icon-btn" data-act="hide-install" aria-label="不再显示">${icon('close')}</button></div>`;}
async function install(){
  if(installEvent){const e=installEvent;installEvent=null;e.prompt();await e.userChoice;return;}
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,android=/Android/.test(navigator.userAgent);
  const steps=ios?['用 Safari 打开这个网页','点「分享」按钮','选择「添加到主屏幕」，再点「添加」']:android?['用 Chrome 打开这个网页','点右上角的「⋮」菜单','选择「安装应用」或「添加到主屏幕」']:['用 Chrome 或 Edge 打开这个网页','点地址栏右侧的安装图标，或在菜单中选择「安装 Better-Me」','Mac 的 Safari：选择「文件」里的「添加到程序坞」'];
  openModal(`<h2>安装 Better-Me</h2><ol class="steps">${steps.map(s=>`<li>${s}</li>`).join('')}</ol><p class="muted">安装后请再登录一次，你的资料会自动同步过来。</p>`);
}

/* ---------- Dialogs ---------- */
function openModal(html){
  const el=document.createElement('div'),back=document.activeElement;el.className='modal-backdrop';
  el.innerHTML=`<div class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="icon-btn close" data-close aria-label="关闭">${icon('close')}</button>${html}</div>`;
  el.close=()=>{el.remove();back?.isConnected&&back.focus();};
  el.addEventListener('mousedown',e=>{if(e.target===el)el.close();});
  el.addEventListener('click',e=>{if(e.target.closest('[data-close]'))el.close();});
  document.body.append(el);el.firstChild.focus();return el;
}
function authModal(){
  const m=openModal(`<h2>登录 Better-Me</h2><p class="muted">每个账号都有自己的计划本和年度目标。</p><form id="auth-form"><label>电子邮件<input id="email" type="email" required autocomplete="email"></label><label>密码<input id="password" type="password" required minlength="6" autocomplete="current-password" placeholder="至少 6 个字符"></label><div class="btns"><button class="primary" value="in">登录</button><button class="secondary" value="up">创建账号</button></div><button type="button" class="text-btn" id="forgot-password">忘记密码？发送重设邮件</button><p class="muted" id="auth-message" role="status"></p></form>`);
  m.querySelector('#forgot-password').addEventListener('click',async()=>{
    const email=m.querySelector('#email').value.trim(),msg=m.querySelector('#auth-message');
    if(!email){msg.textContent='请先输入注册邮箱。';m.querySelector('#email').focus();return;}
    msg.textContent='正在发送重设邮件…';
    let result;try{result=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});}catch(error){result={error};}
    msg.textContent=result.error?'发送失败：'+result.error.message:'如果该邮箱已注册，请检查收件箱及垃圾邮件文件夹。';
  });
  m.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const up=e.submitter?.value==='up',msg=m.querySelector('#auth-message'),email=m.querySelector('#email').value.trim(),password=m.querySelector('#password').value;
    msg.textContent='请稍候…';let r;
    try{r=up?await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});}catch(err){r={error:err};}
    msg.textContent=r.error?r.error.message:up&&!r.data.session?'请查看邮箱，完成验证后再登录。':'登录成功，正在读取资料…';
  });
}
function passwordRecoveryModal(){
  const m=openModal(`<h2>设置新密码</h2><p class="muted">请输入至少 6 个字符的新密码。</p><form id="recovery-form"><label>新密码<input id="new-password" type="password" required minlength="6" autocomplete="new-password"></label><label>再次输入新密码<input id="confirm-password" type="password" required minlength="6" autocomplete="new-password"></label><button class="primary">更新密码</button><p class="muted" id="recovery-message" role="status"></p></form>`);
  m.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const msg=m.querySelector('#recovery-message'),password=m.querySelector('#new-password').value,confirmPassword=m.querySelector('#confirm-password').value;
    if(password!==confirmPassword){msg.textContent='两次输入的密码不一致。';return;}
    msg.textContent='正在更新密码…';let result;try{result=await sb.auth.updateUser({password});}catch(error){result={error};}
    msg.textContent=result.error?'更新失败：'+result.error.message:'密码已更新，可以使用新密码登录。';
    if(!result.error)setTimeout(()=>m.close(),1800);
  });
}
function goalModal(id){
  const g=data.goals.find(x=>same(x.id,id))||{year:goalYear||data.settings.year,progress:0},isNew=!g.id,types=[...new Set([...data.settings.goalTypes,...(g.type?[g.type]:[])])];
  const m=openModal(`<h2>${isNew?'新增':'编辑'}年度目标</h2><form><label>目标名称<input id="g-name" required maxlength="100" value="${esc(g.name)}"></label>
  <div class="two"><label>分类<select id="g-type">${types.map(t=>option(t,t,t===g.type)).join('')}</select></label><label>年度<input id="g-year" type="number" min="2000" max="2100" required value="${g.year}"></label></div>
  <div class="three"><label>目标数字（可选）<input id="g-target" type="number" min="0" step="any" value="${g.target||''}" placeholder="150"></label><label>单位<input id="g-unit" maxlength="12" value="${esc(g.unit)}" placeholder="次"></label><label>目前<input id="g-current" type="number" min="0" step="any" value="${g.current||0}"></label></div>
  <label id="g-slider">完成进度 <b>${g.progress}%</b><input id="g-progress" type="range" min="0" max="100" value="${g.progress}"></label>
  <label>说明<textarea id="g-detail" rows="2" maxlength="400">${esc(g.detail)}</textarea></label><label>下一步行动<input id="g-next" maxlength="160" value="${esc(g.nextAction)}"></label>
  <div class="btns"><button class="primary">保存目标</button>${isNew?'':'<button type="button" class="danger" id="g-del">删除</button>'}</div></form>`);
  const q=s=>m.querySelector(s),sync=()=>{const n=Number(q('#g-target').value)>0;q('#g-slider').hidden=n;q('#g-current').disabled=!n;q('#g-slider b').textContent=q('#g-progress').value+'%';};
  sync();m.addEventListener('input',sync);
  q('form').addEventListener('submit',e=>{
    e.preventDefault();const name=q('#g-name').value.trim();if(!name)return;
    Object.assign(g,{name,type:q('#g-type').value,year:Number(q('#g-year').value),detail:q('#g-detail').value.trim(),nextAction:q('#g-next').value.trim(),target:Number(q('#g-target').value)||0,unit:q('#g-unit').value.trim()});
    setProgress(g,Number(q(isNumeric(g)?'#g-current':'#g-progress').value)||0);
    if(isNew){g.id=newId();data.goals.push(g);}
    goalYear=g.year;m.close();save();render();
  });
  q('#g-del')?.addEventListener('click',()=>{if(!confirm('确定删除这个年度目标吗？'))return;data.goals=data.goals.filter(x=>x!==g);m.close();save();render();});
}
// Edits a vision card, or the cover when `cover` is set.
function photoModal(id,cover){
  const p=data.profile,found=data.visionCards.find(x=>same(x.id,id)),c=cover?{imagePath:p.coverPath,imageX:p.coverX,imageY:p.coverY}:{...found};let file=null,removed=false,blob=null;
  const m=openModal(`<h2>${cover?'愿景封面':found?'编辑愿景':'新增愿景'}</h2><form><div class="photo-edit">${photo(c.imagePath,c.imageX,c.imageY,'')||'<span>还没有照片</span>'}</div><div class="btns"><label class="secondary file">选择照片<input type="file" accept="image/*" id="c-file"></label><button type="button" class="text-btn" id="c-rm">移除照片</button></div>
  <div class="two"><label class="slider">左右<input type="range" min="0" max="100" id="c-x" value="${c.imageX??50}"></label><label class="slider">上下<input type="range" min="0" max="100" id="c-y" value="${c.imageY??50}"></label></div>
  ${cover?'':`<label>标题<input id="c-title" required maxlength="60" value="${esc(c.title)}"></label><label>我想要的画面<textarea id="c-detail" rows="3" maxlength="400">${esc(c.detail)}</textarea></label><label>关联年度目标<select id="c-goal">${option('','不关联')}${data.goals.map(g=>option(g.id,`${g.year} · ${g.name}`,same(g.id,c.goalId))).join('')}</select></label>`}
  <div class="btns"><button class="primary">保存</button>${found&&!cover?'<button type="button" class="danger" id="c-del">删除愿景</button>':''}</div></form>`);
  const q=s=>m.querySelector(s),box=q('.photo-edit');hydrate(m);
  const place=()=>{const i=box.querySelector('img');if(i)i.style.objectPosition=`${q('#c-x').value}% ${q('#c-y').value}%`;};
  q('#c-x').addEventListener('input',place);q('#c-y').addEventListener('input',place);
  q('#c-file').addEventListener('change',e=>{file=e.target.files[0]||null;if(!file)return;removed=false;if(blob)URL.revokeObjectURL(blob);blob=URL.createObjectURL(file);box.innerHTML=`<img src="${blob}" alt="">`;place();});
  q('#c-rm').addEventListener('click',()=>{file=null;removed=true;box.innerHTML='<span>还没有照片</span>';});
  q('form').addEventListener('submit',async e=>{
    e.preventDefault();const btn=q('.primary');btn.disabled=true;let path=removed?'':c.imagePath||'';const uid=user?.id;
    if(file){path=await uploadImage(file,cover?'vision-cover':'vision-'+(found?.id||'new'));if(user?.id!==uid)return;if(!path){btn.disabled=false;return;}}
    const x=Number(q('#c-x').value),y=Number(q('#c-y').value);
    if(cover)Object.assign(data.profile,{coverPath:path,coverX:x,coverY:y});
    else{
      // Look the card up again: a sync during the upload may have replaced the data.
      let t=data.visionCards.find(v=>same(v.id,id));if(!t){t={id:newId()};data.visionCards.push(t);}
      Object.assign(t,{title:q('#c-title').value.trim(),detail:q('#c-detail').value.trim(),goalId:Number(q('#c-goal').value)||null,imagePath:path,imageX:x,imageY:y});
    }
    m.close();save();render();
  });
  q('#c-del')?.addEventListener('click',()=>{if(!confirm('确定删除这个愿景吗？'))return;data.visionCards=data.visionCards.filter(v=>!same(v.id,id));m.close();save();render();});
}
function moreModal(){
  const m=openModal(`<h2>更多</h2><div class="more-grid">${Object.keys(PAGES).filter(k=>!TABS.includes(k)).map(k=>`<button data-go="${k}" data-close>${icon(PAGES[k][1])}${PAGES[k][0]}</button>`).join('')}</div>`);m.classList.add('sheet');
}

/* ---------- Photos ---------- */
async function uploadImage(file,label){
  if(!file.type.startsWith('image/')){toast('请选择图片文件。');return null;}
  if(file.size>8*1024*1024){toast('图片请小于 8MB。');return null;}
  const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg',path=`${user.id}/${label}-${Date.now()}.${ext}`;
  let error;try{({error}=await sb.storage.from(MEDIA_BUCKET).upload(path,file,{upsert:true,contentType:file.type}));}catch(e){error=e;}
  if(error){toast('照片上传失败：'+error.message);return null;}
  return path;
}
const signed=new Map();
async function hydrate(root=document){
  await Promise.all([...root.querySelectorAll('img[data-storage-path]:not([src])')].map(async n=>{
    const path=n.dataset.storagePath;let s=signed.get(path);
    if(!s||s.until<Date.now()){
      try{const {data:r}=await sb.storage.from(MEDIA_BUCKET).createSignedUrl(path,3600);if(!r?.signedUrl)return;s={url:r.signedUrl,until:Date.now()+50*60e3};signed.set(path,s);}catch(e){return;}
    }
    n.src=s.url;
  }));
}

/* ---------- Rendering ---------- */
let renderedPage='';
function render(){
  const ready=!!user&&loaded,s=ready?data.settings:{year:'Better-Me',title:'',theme:'cream'},setup=ready&&!s.onboarded;
  document.body.classList.toggle('locked',!ready||setup);
  document.documentElement.dataset.theme=THEMES[s.theme]?s.theme:'cream';
  document.querySelector('meta[name=theme-color]').content=(THEMES[s.theme]||THEMES.cream)[1];
  $('brand-year').textContent=s.year;$('brand-title').textContent=s.title;
  document.title=ready?`${s.year} ${s.title}`:'Better-Me';
  $('today').textContent=fmtDate(todayKey());
  const c=$('content');
  if(!ready){
    renderedPage='';$('page-title').textContent='';
    c.innerHTML=user&&!loadFailed||!authChecked?'<div class="gate"><p class="muted">正在打开你的计划本…</p></div>'
      :user?'<div class="gate"><h2>暂时读不到你的资料</h2><p>请检查网络后再试。为了保护云端资料，读取成功前不会做任何修改。</p><button class="primary" data-act="retry">重试</button></div>'
      :`<div class="gate"><img src="icons/icon.svg" alt="" width="84" height="84"><h2>把想要的一年，<br>过成每一天。</h2><p>每日任务、日历回顾和年度目标，都在你自己的计划本里。</p><div class="btns"><button class="primary" data-act="login">登录 / 创建账号</button>${isInstalled()?'':'<button class="secondary" data-act="install">安装 App</button>'}</div></div>`;
    return;
  }
  // A half-typed entry survives a re-render of the same page.
  const typed=renderedPage===page?[...c.querySelectorAll('.add-form [id]')].filter(x=>'value' in x).map(x=>[x.id,x.value]):[];
  $('page-title').textContent=setup?'欢迎':PAGES[page][0];
  c.innerHTML=setup?onboarding():VIEWS[page]();renderedPage=setup?'':page;
  typed.forEach(([id,v])=>{const el=$(id);if(el&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===v)))el.value=v;});
  syncContribution();
  $('side-avatar').innerHTML=avatar();$('side-name').textContent=data.profile.name||'我的成长旅程';
  $('nav').innerHTML=Object.entries(PAGES).map(([k,[t,i]])=>`<button data-go="${k}" ${k===page?'aria-current="page"':''}>${icon(i)}${t}</button>`).join('');
  $('tabbar').innerHTML=TABS.map(k=>`<button data-go="${k}" ${k===page?'aria-current="page"':''}>${icon(PAGES[k][1])}${({home:'首页',tasks:'任务',calendar:'日历',goals:'目标'})[k]}</button>`).join('')+`<button data-act="more" ${TABS.includes(page)?'':'aria-current="page"'}>${icon('more')}更多</button>`;
  const link=document.querySelector('.install-link');link.hidden=isInstalled();link.innerHTML=icon('download')+'安装 App';
  hydrate();
}
function go(p){if(!PAGES[p])return;page=p;if(location.hash!=='#'+p)history.pushState(null,'','#'+p);render();scrollTo(0,0);}
function pickDay(k){if(!k)return;calDate=k;calMonth=k.slice(0,7);}
function syncContribution(reset){
  const sel=$('nt-goal');if(!sel)return;const g=data.goals.find(x=>same(x.id,sel.value));
  $('nt-contrib').hidden=!g;$('nt-unit').textContent=g?unitOf(g):'';if(reset)$('nt-amount').value=g&&!isNumeric(g)?0:1;
}

/* ---------- Events ---------- */
const byId=(list,id)=>data[list].find(x=>same(x.id,id));
const commit=()=>{save();render();};
const ACTIONS={
  login:authModal,install,more:moreModal,retry(){loadFailed=false;render();load();},
  'hide-install'(){localStorage.setItem('better-me-install-hidden','1');render();},
  async 'sign-out'(){
    if(dirty)await push();
    if(dirty&&!confirm('还有修改没有同步到云端，退出后会丢失。确定退出吗？'))return;
    const key=cacheKey();
    let error;try{({error}=await sb.auth.signOut({scope:'local'}));}catch(e){error=e;}
    if(error){toast('退出失败：'+error.message);return;}
    localStorage.removeItem(key);signed.clear();setUser(null);
  },
  repeat(b){const t=byId('tasks',b.dataset.id);t.repeat=t.repeat==='once'?'daily':'once';commit();},
  'del-task'(b){const t=byId('tasks',b.dataset.id);if(!confirm(t.done?'删除这个任务？今天的完成记录和 XP 也会撤回，过去的记录会保留。':'删除这个任务？过去的完成记录会保留。'))return;if(t.done)setTaskDone(t,false);data.tasks=data.tasks.filter(x=>x!==t);commit();},
  'pick-day'(b){pickDay(b.dataset.date);render();if(innerWidth<1100)$('day-detail').scrollIntoView({behavior:'smooth',block:'start'});else document.querySelector(`.day[data-date="${calDate}"]`)?.focus();},
  'open-day'(b){pickDay(b.dataset.date);go('calendar');if(innerWidth<1100)$('day-detail').scrollIntoView();},
  month(b){const [y,m]=calMonth.split('-').map(Number);calMonth=dateKey(new Date(y,m-1+Number(b.dataset.n),1)).slice(0,7);render();},
  'cal-today'(){pickDay(todayKey());render();},
  'del-plan'(b){const k=b.dataset.date;if(!confirm('删除这项安排？'))return;data.planner[k].splice(Number(b.dataset.i),1);if(!data.planner[k].length)delete data.planner[k];commit();},
  year(b){goalYear+=Number(b.dataset.n);render();},
  'use-year'(){data.settings.year=goalYear;commit();},
  'new-goal'(){goalModal();},'edit-goal'(b){goalModal(b.dataset.id);},
  'edit-card'(b){photoModal(b.dataset.id);},'edit-cover'(){photoModal(null,true);},
  redeem(b){const w=byId('wishes',b.dataset.id);if(data.coins<w.cost){toast(`还差 ${num(w.cost-data.coins)} 金币，继续加油！`);return;}if(!confirm(`确定兑换「${w.name}」？`))return;data.coins-=w.cost;data.redeemed.push({name:w.name,cost:w.cost,date:todayKey()});commit();},
  'del-wish'(b){if(!confirm('删除这个心愿？'))return;data.wishes=data.wishes.filter(x=>!same(x.id,b.dataset.id));commit();},
  'open-gratitude'(b){const k=b.dataset.date;const items=data.gratitude[k]||[];openModal(`<h2>${esc(k)} · 感恩日记</h2><ol>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`);},
  'save-ref'(){const v=$('ref-text').value.trim();if(!v){toast('内容为空，还没有保存。');return;}data.reflections[refMonth]=v;commit();toast(refMonth+' 回顾已保存。');},
  'del-ref'(){if(!confirm(`确定删除 ${refMonth} 的回顾吗？删除后无法恢复。`))return;delete data.reflections[refMonth];commit();},
  'open-ref'(b){refMonth=b.dataset.k;render();$('ref-text').scrollIntoView({behavior:'smooth',block:'center'});},
  theme(b){data.settings.theme=b.dataset.k;commit();},
  'rm-avatar'(){delete data.profile.avatarPath;commit();},
  'del-chip'(b){const l=data.settings[b.dataset.k];if(l.length<2){toast('至少保留一个分类。');return;}l.splice(Number(b.dataset.i),1);commit();},
  starter(b){const i=b.dataset.i;$('starters').insertAdjacentHTML('beforeend',starterRow(i===undefined?undefined:STARTERS[i]));if(i!==undefined)b.hidden=true;$('starters').lastElementChild.querySelector('input').focus();},
  'rm-starter'(b){b.closest('.starter').remove();}
};
const FORMS={
  gratitude(){
    const lines=$('gratitude-text').value.split('\n').map(x=>x.trim()).filter(Boolean);
    if(lines.length<5){toast('再写几件吧，至少记录五件感恩的事。');return;}
    data.gratitude[todayKey()]=lines;commit();toast('今天的五件感恩已保存。');
  },
  task(){
    const name=$('nt-name').value.trim();if(!name)return;const goalId=Number($('nt-goal').value)||null;
    data.tasks.push({id:newId(),name,category:$('nt-cat').value,xp:10,done:false,repeat:$('nt-repeat').value,goalId,goalContribution:goalId?Math.max(0,Number($('nt-amount').value)||0):0,appliedGoalContribution:0});
    $('nt-name').value='';commit();$('nt-name').focus();
  },
  plan(){
    const text=$('np-text').value.trim();if(!text)return;
    (data.planner[calDate]=data.planner[calDate]||[]).push({text,type:$('np-type').value,goalId:Number($('np-goal').value)||null,done:false});
    $('np-text').value='';commit();$('np-text').focus();
  },
  wish(){const name=$('nw-name').value.trim(),cost=Number($('nw-cost').value);if(!name||!(cost>0))return;data.wishes.push({id:newId(),name,cost,icon:'🎁'});$('nw-name').value=$('nw-cost').value='';commit();},
  'log-goal'(f){const g=byId('goals',f.dataset.id),n=Number(f.querySelector('input').value);if(!n)return;setProgress(g,progressValue(g)+n);commit();toast(`${g.name}：${num(g.current)} / ${num(g.target)} ${g.unit||''}`);},
  profile(){data.profile.name=$('pf-name').value.trim();data.profile.bio=$('pf-bio').value.trim();commit();toast('个人资料已保存。');},
  planner(){Object.assign(data.settings,{year:Number($('st-year').value),language:['zh','en','ms'].includes($('st-language').value)?$('st-language').value:'zh',reminderEnabled:$('st-reminder-enabled').checked,reminderTime:$('st-reminder-time').value||'20:00',reminderChannel:['inapp','push','both'].includes($('st-reminder-channel').value)?$('st-reminder-channel').value:'both',title:$('st-title').value.trim()||'BETTER ME',motto:$('st-motto').value.trim(),weekStart:Number($('st-week').value)});goalYear=null;commit();toast('计划本与提醒设置已保存。');},
  chip(f){const k=f.dataset.k,i=f.querySelector('input'),v=i.value.trim();if(!v)return;if(data.settings[k].includes(v)){toast('这个分类已经有了。');return;}data.settings[k].push(v);i.value='';commit();},
  onboard(f){
    const year=Number($('ob-year').value);data.profile.name=$('ob-name').value.trim();
    Object.assign(data.settings,{year,title:$('ob-title').value.trim()||'BETTER ME',motto:$('ob-motto').value.trim(),onboarded:true});
    f.querySelectorAll('.starter').forEach(r=>{const v=c=>r.querySelector(c).value.trim(),name=v('.s-name');if(name)data.goals.push({id:newId(),name,type:v('.s-type'),target:Number(v('.s-target'))||0,unit:v('.s-unit'),current:0,progress:0,year,detail:''});});
    save();go('home');
  }
};
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return;}
  const a=e.target.closest('[data-act]');if(a)ACTIONS[a.dataset.act]?.(a);
});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(f){e.preventDefault();FORMS[f.dataset.form](f);}});
document.addEventListener('input',e=>{const k=e.target.dataset.avatar;if(k){data.profile[k]=Number(e.target.value);document.querySelectorAll('.avatar img').forEach(i=>i.style.cssText=avatarCrop());}});
document.addEventListener('change',async e=>{
  const el=e.target,d=el.dataset;
  if(d.task){if(rollover()){toast('新的一天开始了，任务已更新。');commit();return;}const t=byId('tasks',d.task);if(t){setTaskDone(t,el.checked);commit();document.querySelector(`[data-task="${t.id}"]`)?.focus();}}
  else if(d.plan){const x=data.planner[d.date]?.[Number(d.plan)];if(x){x.done=el.checked;commit();}}
  else if(d.avatar)save();
  else if(d.upload==='avatar'&&el.files[0]){const uid=user.id,path=await uploadImage(el.files[0],'avatar');if(path&&user?.id===uid){data.profile.avatarPath=path;delete data.profile.avatarUrl;commit();}}
  else if(el.id==='nt-goal')syncContribution(true);
  else if(el.id==='cal-date'&&el.value){pickDay(el.value);render();}
  else if(el.id==='ref-month'){refMonth=el.value;render();}
});
document.addEventListener('keydown',e=>{
  const m=[...document.querySelectorAll('.modal-backdrop')].pop();if(!m)return;
  if(e.key==='Escape')m.close();
  if(e.key==='Tab'){
    const f=[...m.querySelectorAll('button,input,select,textarea')].filter(x=>!x.disabled&&x.offsetParent),a=document.activeElement;
    if(e.shiftKey&&(a===f[0]||a===m.firstChild)){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&a===f.at(-1)){e.preventDefault();f[0].focus();}
  }
});
const hashPage=()=>PAGES[location.hash.slice(1)]?location.hash.slice(1):'home';
addEventListener('popstate',()=>{page=hashPage();render();});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
addEventListener('appinstalled',()=>{installEvent=null;toast('已安装，可以从桌面打开 Better-Me 了。');});
document.addEventListener('visibilitychange',refresh);
addEventListener('online',()=>{loadFailed=false;load();});
addEventListener('offline',()=>{if(user)setSync('离线 · 已存在本机');});
setInterval(()=>{if(loaded&&data.taskDate!==todayKey())refresh();},30000);

/* ---------- Start ---------- */
page=hashPage();
if(!navigator.onLine&&storedUser())setUser(storedUser());else render();
// Deferred: Supabase must not be called from inside its own auth callback.
sb.auth.onAuthStateChange((event,session)=>setTimeout(()=>{if(!session&&!navigator.onLine&&event!=='SIGNED_OUT'&&user)return;setUser(session?.user||null);if(event==='PASSWORD_RECOVERY')passwordRecoveryModal();},0));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(console.error);
