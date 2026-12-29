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
  home:['我的世界','home'],tasks:['每日任务','check'],gratitude:['感恩日记','heart'],calendar:['成长日历','calendar'],goals:['年度目标','target'],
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
  heart:'<path d="M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-2 6.500-9 11.500z"/>',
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
// Chinese text is the key; i18n.js holds the other languages. Categories are stored in Chinese and translated on display.
const LANGS={zh:['简体中文','zh-CN'],en:['English','en-MY'],ms:['Bahasa Melayu','ms-MY']};
let deviceLang=localStorage.getItem('better-me-lang')||navigator.language.slice(0,2);if(!LANGS[deviceLang])deviceLang='zh';
const lang=()=>{const l=loaded&&data.settings?.language;return LANGS[l]?l:deviceLang;};
const L=(key,...args)=>((lang()!=='zh'&&window.I18N[key]?.[lang()==='en'?0:1])||key).replace(/\{(\d)\}/g,(_,i)=>args[i]);
const fmt=(k,o)=>new Intl.DateTimeFormat(LANGS[lang()][1],o).format(parseKey(k));
const fmtDate=k=>fmt(k,{month:'long',day:'numeric',weekday:'long'});
const langSelect=()=>`<select data-lang aria-label="Language">${Object.entries(LANGS).map(([k,[n]])=>option(k,n,k===lang())).join('')}</select>`;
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

const defaultSettings=()=>{const d=new Date();return {year:d.getFullYear()+(d.getMonth()>=10?1:0),title:'BETTER ME',motto:L('今天比昨天前进一点，就已经在成长了。'),theme:'cream',language:deviceLang,reminderEnabled:false,reminderTime:'20:00',reminderDays:[0,1,2,3,4,5,6],weekStart:0,goalTypes:[...GOAL_TYPES],planTypes:[...PLAN_TYPES],onboarded:false};};

function newUserData(){
  const d=emptyData();
  d.settings=defaultSettings();
  d.tasks=[[L('运动 30 分钟'),'健康力',15],[L('阅读或学习 15 分钟'),'成长力',10],[L('记录今天的一件小进步'),'幸福力',5]].map(([name,category,xp],i)=>({id:i+1,name,category,xp,done:false,repeat:'daily'}));
  d.wishes=[{id:1,name:L('一趟想去的旅行'),cost:1000,icon:'✈️'},{id:2,name:L('一件喜欢很久的礼物'),cost:500,icon:'🎀'}];
  d.visionCards=[[L('事业'),L('我想成为怎样的专业人士？')],[L('健康'),L('我想拥有怎样的身体和精力？')],[L('关系'),L('我想和谁一起创造回忆？')],[L('体验'),L('我想去哪里，学会什么？')]].map(([title,detail],i)=>({id:i+1,title,detail}));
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
  d.settings={...defaultSettings(),language:'zh',...d.settings};
  if(!Array.isArray(d.settings.reminderDays))d.settings.reminderDays=[0,1,2,3,4,5,6];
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
// Public OAuth client ID (not the secret) for "Save to Google Drive".
const GOOGLE_CLIENT_ID='901422048587-l7otnirts0v6jef3eccbh8beo7kro7ck.apps.googleusercontent.com';
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';   // only files this app creates
// Coming back from Google's Drive permission page: take the answer out of the address before Supabase reads it as a sign-in.
const driveReturn=(()=>{
  const h=new URLSearchParams(location.hash.slice(1)),state=h.get('state')||'';if(!state.startsWith('drive-'))return null;
  let want=null;try{want=JSON.parse(sessionStorage.getItem('better-me-drive'));}catch(e){}
  sessionStorage.removeItem('better-me-drive');history.replaceState(null,'',location.pathname+'#settings');
  if(!want||want.state!==state)return {error:'state'};
  return {uid:want.uid,mode:want.mode,error:h.get('error')||(h.get('access_token')&&(h.get('scope')||'').split(' ').includes(DRIVE_SCOPE)?'':'access_denied'),token:h.get('access_token')};
})();
// An expired or already used e-mail link comes back with an error in the address; read it before Supabase clears it.
let badLink=/[#?&]error(_code)?=/.test(location.search+location.hash);
// The same kind of address comes back when a Google sign-in is cancelled or fails.
const badLinkText=k=>new URLSearchParams(location.hash.slice(1)).get(k)||new URLSearchParams(location.search).get(k)||'';
const linkError=badLinkText('error'),linkReason=badLinkText('error_description').slice(0,200);
const fromGoogle=sessionStorage.getItem('better-me-google')==='1';sessionStorage.removeItem('better-me-google');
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
      if(!navigator.onLine){setSync(L('离线 · 已存在本机'));return;}
      setSync(L('正在同步…'));
      const stamp=new Date().toISOString();let error;
      try{({error}=await sb.from('growth_profiles').upsert({user_id:uid,payload:data,updated_at:stamp},{onConflict:'user_id'}));}catch(e){error=e;}
      if(user?.id!==uid)return;
      if(error){console.error(error);setSync(L('同步失败 · 已存在本机'));return;}
      syncBase=stamp;if(!pushAgain)dirty=false;saveLocal();setSync(L('已同步'));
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
  if(!navigator.onLine){setSync(L('离线 · 已存在本机'));if(!loaded){loadFailed=true;render();}else if(startDay())render();return;}
  const startBase=syncBase;let row,error;
  try{({data:row,error}=await sb.from('growth_profiles').select('payload,updated_at').eq('user_id',uid).maybeSingle());}catch(e){error=e;}
  if(user?.id!==uid)return;
  // Never fall through to a blank profile here: saving one would overwrite the real account.
  if(error){console.error(error);setSync(L('读取失败'));if(!loaded){loadFailed=true;render();}return;}
  if(loaded&&syncBase!==startBase)return;    // an edit was sent while this was loading; it is newer
  const unchanged=row&&syncBase&&Date.parse(row.updated_at)===Date.parse(syncBase);
  if(loaded&&dirty){
    if(!row||unchanged||confirm(L('这台设备有尚未同步的修改，但云端已被另一台设备更新。\n\n「确定」保留本机版本，「取消」改用云端版本。'))){if(startDay())render();await save();return;}
  }else if(loaded&&unchanged){const fresh=startDay();if(rolled)save();else setSync(L('已同步'));if(fresh)render();return;}
  const hasRow=row?.payload&&Object.keys(row.payload).length;
  const legacy=hasRow&&!row.payload.settings;
  data=hasRow?normalize(row.payload):newUserData();
  syncBase=row?.updated_at||null;dirty=rolled=false;loaded=true;loadFailed=false;goalYear=null;
  if(rollover()||legacy)save();else{saveLocal();setSync(L('已同步'));}
  render();
}
function setUser(next){
  authChecked=true;
  if(next?.id===user?.id){user=next||null;if(!next)render();return;}
  user=next||null;data=emptyData();loaded=loadFailed=dirty=rolled=false;syncBase=null;goalYear=null;
  document.querySelectorAll('.modal-backdrop').forEach(m=>m.remove());
  render();if(user){load();initPush();}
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
  const advice=!recent.length?L('先从一件小事开始。完成任务就会累积对应的人生属性，不必每件事都关联年度目标。')
    :linked?L('本周有 {0} 项行动推进了年度目标。其他行动也同样有价值，会累积对应的人生属性。',linked)
    :L('本周你最投入「{0}」。若某项行动确实推进某个年度目标，可以在添加任务时关联它。',L(counts[0]?.name||'成长力'));
  return {days,recent,counts,untouched,advice};
}

/* ---------- Shared pieces ---------- */
const stat=(label,value,note='')=>`<div class="stat"><small>${label}</small><strong>${value}</strong>${note?`<em>${note}</em>`:''}</div>`;
const empty=t=>`<p class="empty">${t}</p>`;
function taskRows(){
  if(!data.tasks.length)return empty(L('还没有任务。添加一件今天想完成的小事吧。'));
  return data.tasks.map(t=>{const g=data.goals.find(x=>same(x.id,t.goalId)),n=Number(t.goalContribution)||0;
    return `<div class="row task ${t.done?'done':''}"><label class="check"><input type="checkbox" data-task="${t.id}" ${t.done?'checked':''}><span><b>${esc(t.name)}</b><small>${esc(L(t.category||'成长力'))} · +${t.xp} XP${g?` · ${L('推进「{0}」',esc(g.name))}${n?` +${num(n)}${esc(unitOf(g))}`:''}`:''}</small></span></label>
    <button class="pill" data-act="repeat" data-id="${t.id}" title="${L('点击切换：每天重复 / 只做一次')}">${t.repeat==='once'?L('一次'):L('每天')}</button><button class="icon-btn" data-act="del-task" data-id="${t.id}" aria-label="${L('删除任务 {0}',esc(t.name))}">${icon('close')}</button></div>`;}).join('');
}
function taskForm(){
  return `<form class="add-form" data-form="task"><input id="nt-name" required maxlength="120" placeholder="${L('添加一个想完成的小任务')}" aria-label="${L('任务名称')}">
  <div class="add-options"><select id="nt-cat" aria-label="${L('人生属性')}">${ATTRS.map(a=>option(a,L(a),a==='成长力')).join('')}</select>
  <select id="nt-repeat" aria-label="${L('重复')}">${option('daily',L('每天重复'))}${option('once',L('只做一次'))}</select>
  <select id="nt-goal" aria-label="${L('关联年度目标')}">${option('',L('不关联目标'))}${yearGoals().map(g=>option(g.id,g.name)).join('')}</select>
  <label class="contrib" id="nt-contrib" hidden>${L('完成后 +')}<input id="nt-amount" type="number" min="0" step="any" value="1"><span id="nt-unit">%</span></label>
  <button class="primary">${L('添加任务')}</button></div></form>`;
}
function goalCard(g){
  return `<article class="goal ${g.progress>=100?'achieved':''}"><div class="goal-top"><div><small class="kind">${esc(L(g.type||'个人成长'))}</small><h4>${esc(g.name)}</h4></div><strong class="pct">${g.progress}%</strong></div>
  ${g.detail?`<p>${esc(g.detail)}</p>`:''}${bar(g.progress)}
  ${isNumeric(g)?`<div class="goal-num"><span><b>${num(g.current)}</b> / ${num(g.target)} ${esc(g.unit||'')}</span><form data-form="log-goal" data-id="${g.id}"><input type="number" step="any" required placeholder="${L('+ 数量')}" aria-label="${L('为 {0} 增加的数量',esc(g.name))}"><button class="secondary">${L('记录')}</button></form></div>`:''}
  <div class="goal-foot"><small>${g.nextAction?L('下一步：{0}',esc(g.nextAction)):''}</small><button class="text-btn" data-act="edit-goal" data-id="${g.id}">${L('编辑')}</button></div></article>`;
}
const attrCards=()=>`<div class="attrs">${ATTRS.map(k=>`<div><span>${L(k)}</span><b>${data.attributes[k]||0}</b>${bar(data.attributes[k]||0)}</div>`).join('')}</div>`;
const STAGES=[[0,'一颗种子'],[100,'萌芽期'],[500,'小树苗'],[1200,'茁壮成长'],[2500,'繁盛结果']];
const stage=()=>STAGES.findLastIndex(s=>data.xp>=s[0]);
// The tree grows with XP; each achieved goal adds a blossom.
function treeArt(){
  const s=stage(),h=[14,46,84,112,132][s],top=214-h;
  const crowns=[[],[],[[0,0,34],[-24,16,24],[24,16,24]],[[0,-8,44],[-38,16,34],[38,16,34],[0,24,38]],[[0,-18,50],[-46,6,40],[46,6,40],[-24,30,38],[26,30,38],[0,8,46]]][s];
  const spots=[[0,-30],[-40,2],[38,-4],[-14,12],[20,20],[-52,18],[54,16],[4,-6],[-26,-18],[28,-26]];
  const blossoms=s>=2?spots.slice(0,data.goals.filter(g=>g.progress>=100).length):[],k=s===2?.6:1;
  return `<svg class="tree-art" viewBox="0 0 320 250" role="img" aria-label="${L('我的成长树')}: ${L(STAGES[s][1])}"><ellipse cx="160" cy="222" rx="118" ry="16" class="ground"/>
  ${s===0?'<ellipse cx="160" cy="212" rx="11" ry="8" class="trunk"/><path d="M160 206c0-9 5-13 12-14 0 8-4 13-12 14z" class="leaf-a"/>'
  :`<path d="M160 218C157 ${216-h*.5} 162 ${216-h*.7} 160 ${top}" class="stem" stroke-width="${[0,5,8,12,16][s]}"/>`}
  ${s===1?`<path d="M160 ${top+14}c-4-26-26-32-44-32 2 24 18 36 44 32z" class="leaf-a"/><path d="M160 ${top+6}c2-24 20-34 40-34 0 24-16 38-40 34z" class="leaf-b"/>`:''}
  ${crowns.map(([x,y,r],i)=>`<circle cx="${160+x}" cy="${top+y}" r="${r}" class="${i%2?'leaf-b':'leaf-a'}"/>`).join('')}
  ${blossoms.map(([x,y])=>`<circle cx="${160+x*k}" cy="${top+y*k}" r="6" class="blossom"/>`).join('')}</svg>`;
}
const GRATITUDE_MIN=5;
const gratitudeOf=k=>(Array.isArray(data.gratitude[k])?data.gratitude[k]:[]).filter(x=>String(x||'').trim());
const gratitudeRow=(i,v)=>`<div><b>${i+1}</b><input data-gratitude maxlength="200" value="${esc(v)}" placeholder="${L('我感恩…')}" aria-label="${L('第 {0} 件感恩的事',i+1)}"></div>`;
function saveGratitude(){
  const items=[...document.querySelectorAll('[data-gratitude]')].map(i=>i.value.trim()).filter(Boolean),k=document.querySelector('[data-form=gratitude]').dataset.date; // the day it was opened, even past midnight
  if(JSON.stringify(items)===JSON.stringify(gratitudeOf(k)))return;
  if(items.length)data.gratitude[k]=items;else delete data.gratitude[k];
  save();
}
const planRow=(x,i,k)=>`<div class="row"><label class="check"><input type="checkbox" data-plan="${i}" data-date="${k}" ${x.done?'checked':''}><span><b>${esc(x.text)}</b><small><i class="dot" style="background:${typeColor(x.type)}"></i>${esc(L(x.type||'计划'))}${x.goalId&&goalName(x.goalId)?` · ${esc(goalName(x.goalId))}`:''}</small></span></label><button class="icon-btn" data-act="del-plan" data-i="${i}" data-date="${k}" aria-label="${L('删除计划 {0}',esc(x.text))}">${icon('close')}</button></div>`;

/* ---------- Pages ---------- */
const VIEWS={
  home(){
    const s=data.settings,done=data.tasks.filter(t=>t.done).length,total=data.tasks.length,pct=total?Math.round(done/total*100):0,h=new Date().getHours(),k=todayKey(),plans=data.planner[k]||[];
    const hi=h<5?L('夜深了'):h<11?L('早上好'):h<14?L('中午好'):h<18?L('下午好'):L('晚上好'),goals=[...yearGoals()].sort((a,b)=>(a.progress>=100)-(b.progress>=100)).slice(0,3);
    return `<section class="hero"><div><h2>${hi}${data.profile.name?`${lang()==='zh'?'，':', '}${esc(data.profile.name)}`:''}</h2><p>${esc(s.motto)}</p>
      <div class="hero-progress"><span>${L('今日任务')} <b>${done}/${total}</b></span>${bar(pct)}</div>
      <div class="hero-stats"><span><b>Lv.${level()}</b>${L('等级')}</span><span><b>${data.coins}</b>${L('金币')}</span><span><b>${streak()}</b>${L('天连续')}</span></div></div>
      <button class="hero-tree" data-go="tree" aria-label="${L('查看我的成长树')}">${treeArt()}</button></section>
    ${installBanner()}
    <div class="cols"><div>
      <section class="panel"><div class="head"><h3>${L('今日任务')}</h3><small>${L('{0}% 完成',pct)}</small></div>${taskRows()}${taskForm()}</section>
      <section class="panel"><div class="head"><h3>${L('今日安排')}</h3><button class="text-btn" data-go="calendar">${L('打开日历')}</button></div>${plans.length?plans.map((x,i)=>planRow(x,i,k)).join(''):empty(L('今天没有特别安排。'))}</section>
    </div><div>
      <section class="panel"><div class="head"><h3>${L('{0} 年度目标',s.year)}</h3><button class="text-btn" data-go="goals">${L('全部')}</button></div>${goals.length?goals.map(g=>`<div class="mini-goal"><div><b>${esc(g.name)}</b><span>${g.progress}%</span></div>${bar(g.progress)}</div>`).join(''):empty(L('还没有年度目标。'))}</section>
      <section class="panel"><div class="head"><h3>${L('人生属性')}</h3></div>${attrCards()}</section>
      <section class="panel"><div class="head"><h3>${L('本周洞察')}</h3><button class="text-btn" data-go="reports">${L('报告')}</button></div><p class="note">${esc(weekly().advice)}</p></section>
    </div></div>`;
  },
  tasks(){
    return `<section class="panel"><div class="head"><h3>${L('今天，做一点点就很好')}</h3><small>${L('{0}/{1} 完成',data.tasks.filter(t=>t.done).length,data.tasks.length)}</small></div>
    <p class="muted">${L('「每天」的任务隔天会自动重新开始，「一次」的任务完成后会收进日历。点击标签可以切换。')}</p>${taskRows()}${taskForm()}
    <button class="text-btn" data-act="open-day" data-date="${addDays(todayKey(),-1)}">${L('回看昨天的任务')}</button></section>`;
  },
  calendar(){
    const [y,m]=calMonth.split('-').map(Number),ws=Number(data.settings.weekStart)||0,first=(new Date(y,m-1,1).getDay()-ws+7)%7,n=new Date(y,m,0).getDate(),today=todayKey();
    let cells='',doneSum=0,active=0;
    for(let i=1;i<=n;i++){
      const k=`${calMonth}-${pad(i)}`,d=day(k);doneSum+=d.count;if(d.count)active++;
      const items=[...d.plans.map(p=>[p.text,typeColor(p.type),p.done]),...d.logged.map(x=>[x.name,'var(--accent)',true])];
      cells+=`<button class="day heat-${d.count?Math.min(4,Math.ceil(d.count/2)):0} ${k===today?'is-today':''}" data-act="pick-day" data-date="${k}" aria-pressed="${k===calDate}" aria-label="${L('{0}：完成 {1} 项，计划 {2} 项',fmtDate(k),d.count,d.plans.length)}"><b>${i}</b>${gratitudeOf(k).length?`<span class="day-heart">${icon('heart')}</span>`:''}<span class="day-items">${items.slice(0,2).map(([t,c,f])=>`<i class="${f?'fin':''}" style="--c:${c}">${esc(t)}</i>`).join('')}${items.length>2?`<em>+${items.length-2}</em>`:''}</span><span class="day-dots">${items.slice(0,3).map(([,c])=>`<i style="background:${c}"></i>`).join('')}</span></button>`;
    }
    const d=day(calDate),xp=d.logged.reduce((a,x)=>a+(Number(x.xp)||0),0);
    return `<div class="cal-layout"><section class="panel"><div class="head cal-head"><h3>${fmt(calMonth+'-01',{year:'numeric',month:'long'})}</h3><div class="btns"><button class="icon-btn" data-act="month" data-n="-1" aria-label="${L('上个月')}">${icon('left')}</button><button class="secondary" data-act="cal-today">${L('今天')}</button><button class="icon-btn" data-act="month" data-n="1" aria-label="${L('下个月')}">${icon('right')}</button></div></div>
      <div class="cal">${Array.from({length:7},(_,i)=>`<div class="wd">${weekdayName((i+ws)%7)}</div>`).join('')}${'<div></div>'.repeat(first)}${cells}</div>
      <p class="cal-sum">${L('这个月完成 {0} 项任务，行动了 {1} 天。颜色越深，完成越多。',`<b>${doneSum}</b>`,`<b>${active}</b>`)}</p></section>
    <section class="panel day-detail" id="day-detail"><div class="head"><div><h3>${fmtDate(calDate)}</h3><small>${calDate===today?L('今天'):calDate<today?L('过去的记录'):L('未来的安排')}</small></div><input type="date" id="cal-date" value="${calDate}" aria-label="${L('跳到日期')}"></div>
      <h4>${L('完成的任务')} <span>${d.count}${xp?` · +${xp} XP`:''}</span></h4>
      ${d.logged.map(x=>`<div class="row log"><span class="tick">${icon('check')}</span><span><b>${esc(x.name)}</b><small>${esc(L(x.category||''))}${x.goalId&&goalName(x.goalId)?` · ${esc(goalName(x.goalId))}`:''}</small></span></div>`).join('')}
      ${d.unnamed>0?`<p class="muted">${L('另有 {0} 项完成记录来自旧版本，当时没有保存任务名称。',d.unnamed)}</p>`:''}${d.count?'':empty(calDate>today?L('这一天还没到。'):L('这一天没有完成记录。'))}
      ${d.missed.length?`<h4>${L('当天未完成')} <span>${d.missed.length}</span></h4>${d.missed.map(x=>`<div class="row log missed"><span class="tick"></span><span><b>${esc(x.name)}</b><small>${esc(L(x.category||''))}</small></span></div>`).join('')}`:''}
      ${gratitudeOf(calDate).length?`<h4>${L('感恩日记')} <span>${gratitudeOf(calDate).length}</span></h4><ul class="thanks">${gratitudeOf(calDate).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
      <h4>${L('计划安排')} <span>${d.plans.filter(x=>x.done).length}/${d.plans.length}</span></h4>${d.plans.map((x,i)=>planRow(x,i,calDate)).join('')}
      <form class="add-form" data-form="plan"><input id="np-text" required maxlength="160" placeholder="${L('为这一天添加安排')}" aria-label="${L('计划内容')}"><div class="add-options"><select id="np-type" aria-label="${L('计划类型')}">${data.settings.planTypes.map(t=>option(t,L(t))).join('')}</select><select id="np-goal" aria-label="${L('关联年度目标')}">${option('',L('不关联目标'))}${data.goals.filter(g=>g.year===data.settings.year||g.year===Number(calDate.slice(0,4))).map(g=>option(g.id,g.name)).join('')}</select><button class="primary">${L('添加安排')}</button></div></form>
      <button class="text-btn" data-go="settings">${L('自定义计划类型')}</button></section></div>`;
  },
  goals(){
    goalYear=goalYear||data.settings.year;
    const goals=yearGoals(goalYear),done=goals.filter(g=>g.progress>=100).length,avg=goals.length?Math.round(goals.reduce((a,g)=>a+g.progress,0)/goals.length):0;
    const types=[...new Set([...data.settings.goalTypes,...goals.map(g=>g.type||'个人成长')])];
    return `<section class="year-hero"><div class="year-pick"><button class="icon-btn" data-act="year" data-n="-1" aria-label="${L('上一年')}">${icon('left')}</button><strong>${goalYear}</strong><button class="icon-btn" data-act="year" data-n="1" aria-label="${L('下一年')}">${icon('right')}</button></div>
      <div><h2>${goals.length?L('{0} 个目标，已实现 {1} 个',goals.length,done):L('这一年还没有目标')}</h2>${bar(avg)}<p>${L('平均进度 {0}%',avg)}${goalYear!==data.settings.year?` · <button class="text-btn" data-act="use-year">${L('把 {0} 设为当前年度',goalYear)}</button>`:''}</p></div><button class="primary" data-act="new-goal">${L('新增目标')}</button></section>
    ${goals.length?types.map(t=>{const g=goals.filter(x=>(x.type||'个人成长')===t);return g.length?`<section class="goal-group"><h3>${esc(L(t))}</h3><div class="goal-grid">${g.map(goalCard).join('')}</div></section>`:'';}).join(''):`<section class="panel">${empty(L('写下一个你真正想实现的目标。可以设定数字，例如「存款 10,000 元」或「运动 150 次」。'))}</section>`}`;
  },
  vision(){
    const p=data.profile,s=data.settings;
    return `<section class="vision-cover ${p.coverPath?'':'plain'}"><div><h2>${esc(s.year)}<br>${esc(s.title)}</h2><p>${esc(s.motto)}</p><button class="secondary" data-act="edit-cover">${L('更换封面')}</button></div>${p.coverPath?photo(p.coverPath,p.coverX,p.coverY,L('愿景封面')):''}</section>
    <div class="vision-grid">${data.visionCards.map((c,i)=>`<article class="vision-card">${photo(c.imagePath,c.imageX,c.imageY,c.title)||`<div class="no-photo" style="--c:${TYPE_COLORS[i%8]}"><button class="secondary" data-act="edit-card" data-id="${c.id}">${L('添加照片')}</button></div>`}<div><h3>${esc(c.title)}</h3><p>${esc(c.detail)}</p><div class="btns"><button class="text-btn" data-act="edit-card" data-id="${c.id}">${L('编辑')}</button>${goalName(c.goalId)?`<button class="text-btn" data-act="edit-goal" data-id="${c.goalId}">${L('查看目标')}</button>`:''}</div></div></article>`).join('')}
    <button class="vision-add" data-act="edit-card">${L('＋ 新增愿景')}</button></div>`;
  },
  gratitude(){
    const saved=gratitudeOf(todayKey()),n=saved.length,days=Object.keys(data.gratitude).filter(k=>k!==todayKey()&&gratitudeOf(k).length).sort().reverse();
    return `<section class="panel"><div class="head"><h3>${L('今天，感恩五件事')}</h3><small>${n>=GRATITUDE_MIN?L('已完成'):`${n}/${GRATITUDE_MIN}`}</small></div>
      <p class="muted">${L('一个人、一件小事、一顿饭，或是自己的勇气都可以。没有大小之分，真实就好。写到一半也会自动保存。')}</p>
      <form data-form="gratitude" data-date="${todayKey()}" class="gratitude"><div id="gratitude-rows">${Array.from({length:Math.max(GRATITUDE_MIN,n)},(_,i)=>gratitudeRow(i,saved[i])).join('')}</div><div class="btns"><button type="button" class="secondary" data-act="add-gratitude">${L('＋ 再写一件')}</button><button class="primary">${L('保存今天的感恩日记')}</button></div></form><p class="muted">${L('想写多少都可以。每天会自动换成空白的一页，之前写的都在日历里。')}</p></section>
    ${days.length?`<section class="panel"><div class="head"><h3>${L('感恩足迹')}</h3><small>${L('{0} 天有记录',days.length)}</small></div>${days.slice(0,30).map(k=>`<button class="row ref" data-act="open-day" data-date="${esc(k)}"><span><b>${fmtDate(k)}</b><small>${esc(gratitudeOf(k).join(' · ').slice(0,90))}</small></span></button>`).join('')}${days.length>30?`<p class="muted">${L('更早的记录可以在日历里查看。')}</p>`:''}</section>`:''}`;
  },
  reports(){
    const w=weekly(),max=Math.max(1,...w.days.map(x=>x.count)),keys=Object.keys(data.reflections).filter(k=>String(data.reflections[k]||'').trim()).sort().reverse(),opts=[...new Set([monthKey(),refMonth,...keys])].sort().reverse(),linked=w.recent.filter(x=>x.goalId&&goalName(x.goalId)).reverse();
    return `<div class="stats">${stat(L('近 7 天完成'),w.days.reduce((a,x)=>a+x.count,0))}${stat(L('累计完成'),totalDone())}${stat(L('累计经验'),num(data.xp),'Lv.'+level())}${stat(L('最长连续'),L('{0} 天',bestStreak()))}</div>
    <p class="note">${esc(w.advice)}</p>
    <div class="cols"><section class="panel"><div class="head"><h3>${L('最近 7 天')}</h3></div><div class="week">${w.days.map(x=>`<button data-act="open-day" data-date="${x.key}" aria-label="${L('{0}：完成 {1} 项',x.label,x.count)}"><b>${x.count||''}</b><i style="height:${x.count/max*100}%"></i><small>${x.label}</small></button>`).join('')}</div></section>
    <section class="panel"><div class="head"><h3>${L('行动分布')}</h3></div>${w.counts.length?w.counts.map(x=>`<div class="mini-goal"><div><b>${L(x.name)}</b><span>${x.count}</span></div>${bar(x.count/w.recent.length*100)}</div>`).join(''):empty(L('完成任务后，这里会显示你的行动分布。'))}</section></div>
    <div class="cols"><section class="panel"><div class="head"><h3>${L('推进目标的行动')}</h3><small>${L('最近 7 天')}</small></div>${linked.length?linked.map(x=>`<div class="row log"><span class="tick">${icon('check')}</span><span><b>${esc(x.name)}</b><small>${esc(goalName(x.goalId))} · ${esc(x.date)}</small></span></div>`).join(''):empty(L('添加任务时选择年度目标，完成后会显示在这里。'))}</section>
    <section class="panel"><div class="head"><h3>${L('本周还没推进的目标')}</h3></div>${w.untouched.length?w.untouched.slice(0,4).map(g=>`<div class="row log"><span><b>${esc(g.name)}</b><small>${esc(g.nextAction||L('安排一个最小的下一步'))}</small></span></div>`).join(''):empty(L('没有遗漏，做得很好。'))}</section></div>
    <section class="panel"><div class="head"><h3>${L('月度回顾')}</h3><select id="ref-month" aria-label="${L('回顾月份')}">${opts.map(k=>option(k,k+(k===monthKey()?' · '+L('本月'):''),k===refMonth)).join('')}</select></div>
      <textarea id="ref-text" rows="6" aria-label="${L('月度回顾内容')}" placeholder="${L('这个月我最骄傲的一件事是？我克服了什么？下个月想为自己做什么？')}">${esc(data.reflections[refMonth]||'')}</textarea>
      <div class="btns"><button class="primary" data-act="save-ref">${L('保存回顾')}</button>${data.reflections[refMonth]?`<button class="secondary" data-act="del-ref">${L('删除这篇')}</button>`:''}</div>
      ${keys.length?`<h4>${L('过往回顾')} <span>${keys.length}</span></h4>${keys.map(k=>`<button class="row ref" data-act="open-ref" data-k="${esc(k)}"><span><b>${esc(k)}</b><small>${esc(data.reflections[k].slice(0,80))}</small></span></button>`).join('')}`:''}</section>`;
  },
  attributes(){return `<section class="panel"><p class="muted">${L('分数会随你完成的任务累积。它不是对你的评价，而是成长记录。')}</p>${attrCards()}</section><section class="panel"><dl class="defs"><dt>${L('事业力')}</dt><dd>${L('工作推进、客户与专业能力')}</dd><dt>${L('财务力')}</dt><dd>${L('收入、储蓄与理财行动')}</dd><dt>${L('健康力')}</dt><dd>${L('运动、饮食与休息')}</dd><dt>${L('成长力')}</dt><dd>${L('学习新技能、阅读与练习')}</dd><dt>${L('幸福力')}</dt><dd>${L('自我照顾、关系与生活体验')}</dd><dt>${L('社交力')}</dt><dd>${L('主动沟通、建立连接')}</dd></dl></section>`;},
  tree(){const s=stage(),next=STAGES[s+1];return `<section class="panel tree-page">${treeArt()}<h2>${L(STAGES[s][1])}</h2><p class="muted">Lv.${level()} · ${L('累计 {0} XP',num(data.xp))}${next?` · ${L('再 {0} XP 进入「{1}」',num(next[0]-data.xp),L(next[1]))}`:''}</p>${bar(levelPct())}<p class="muted">${L('长成小树苗之后，每实现一个年度目标，树上就会多开一朵花。')}</p></section>`;},
  wishes(){return `<section class="panel"><div class="head"><h3>${L('把努力兑换成喜欢的生活')}</h3><strong class="coins">${L('{0} 金币',data.coins)}</strong></div><p class="muted">${L('金币是游戏内的奖励积分，不代表真实货币。')}</p>
    ${data.wishes.map(w=>`<div class="row"><span class="wish-icon">${esc(w.icon||'🎁')}</span><span class="grow"><b>${esc(w.name)}</b><small>${L('{0} 金币',num(w.cost))}</small></span><button class="secondary" data-act="redeem" data-id="${w.id}">${L('兑换')}</button><button class="icon-btn" data-act="del-wish" data-id="${w.id}" aria-label="${L('删除心愿 {0}',esc(w.name))}">${icon('close')}</button></div>`).join('')||empty(L('还没有心愿。'))}
    <form class="add-form inline" data-form="wish"><input id="nw-name" required maxlength="80" placeholder="${L('想奖励自己什么？')}" aria-label="${L('心愿')}"><input id="nw-cost" type="number" min="1" required placeholder="${L('金币')}" aria-label="${L('所需金币')}"><button class="primary">${L('添加心愿')}</button></form>
    <h4>${L('最近兑换')}</h4>${data.redeemed.length?data.redeemed.slice(-5).reverse().map(x=>`<div class="row log"><span><b>${esc(x.name)}</b><small>${esc(x.date||'')} · ${L('{0} 金币',num(x.cost))}</small></span></div>`).join(''):empty(L('还没有兑换记录，慢慢来。'))}</section>`;},
  badges(){
    const n=c=>data.completionLog.filter(x=>x.category===c).length,t=totalDone();
    const list=[['🌱',L('初次启程'),L('完成第一项任务'),t,1],['🔥',L('连续行动'),L('连续成长 7 天'),bestStreak(),7],['💬',L('勇敢开口'),L('完成 5 项社交力任务'),n('社交力'),5],['🏃',L('身体行动派'),L('完成 20 项健康力任务'),n('健康力'),20],['📚',L('持续学习'),L('完成 30 项成长力任务'),n('成长力'),30],['💼',L('专业推进'),L('完成 30 项事业力任务'),n('事业力'),30],['💰',L('财富播种者'),L('完成 10 项财务力任务'),n('财务力'),10],['🌟',L('说到做到'),L('实现第一个年度目标'),data.goals.filter(g=>g.progress>=100).length,1],['🌳',L('茁壮成长'),L('累计 1,000 XP'),data.xp,1000],['✨',L('百次行动'),L('完成 100 项任务'),t,100]];
    return `<div class="badges">${list.map(([i,name,how,v,max])=>`<div class="panel badge ${v>=max?'got':''}"><span>${i}</span><b>${name}</b><small>${how}</small>${v>=max?`<em>${L('已解锁')}</em>`:`${bar(v/max*100)}<small>${num(Math.min(v,max))}/${num(max)}</small>`}</div>`).join('')}</div>`;
  },
  settings(){
    const p=data.profile,s=data.settings;
    return `<div class="cols"><div><section class="panel"><div class="head"><h3>${L('个人资料')}</h3></div><div class="avatar-row"><span class="avatar big">${avatar()}</span><div class="btns"><label class="secondary file">${L('更换头像')}<input type="file" accept="image/*" data-upload="avatar"></label>${p.avatarPath?`<button class="text-btn" data-act="rm-avatar">${L('移除')}</button>`:''}</div></div>
      ${p.avatarPath?[['avatarZoom',L('缩放'),100,250,100],['avatarX',L('左右'),0,100,50],['avatarY',L('上下'),0,100,50]].map(([k,l,a,b,d])=>`<label class="slider">${l}<input type="range" min="${a}" max="${b}" value="${p[k]??d}" data-avatar="${k}"></label>`).join(''):''}
      <form data-form="profile"><label>${L('显示名称')}<input id="pf-name" maxlength="40" value="${esc(p.name)}"></label><label>${L('关于我')}<textarea id="pf-bio" rows="2" maxlength="180">${esc(p.bio)}</textarea></label><button class="primary">${L('保存资料')}</button></form></section>
      <section class="panel"><div class="head"><h3>${L('账号')}</h3></div><p class="muted">${L('已登录：{0}',esc(user.email||''))}<br>${L('每个账号都有自己独立的计划本、目标和照片。')}</p><button class="secondary" data-act="sign-out">${L('退出登录')}</button><p style="margin-top:12px"><a class="muted" href="privacy.html">${L('隐私政策')}</a></p></section>
      <section class="panel"><div class="head"><h3>${L('安装 App')}</h3></div><p class="muted">${isInstalled()?L('你正在使用已安装的 Better-Me。'):L('安装到手机或电脑桌面，全屏打开，离线也能查看。')}</p>${isInstalled()?'':`<button class="primary" data-act="install">${icon('download')}${L('安装 Better-Me')}</button>`}</section></div>
    <div><section class="panel"><div class="head"><h3>${L('我的计划本')}</h3></div><form data-form="planner"><div class="two"><label>${L('当前年度')}<input id="st-year" type="number" min="2000" max="2100" required value="${s.year}"></label><label>${L('一周从哪天开始')}<select id="st-week">${option(0,L('星期日'),s.weekStart==0)}${option(1,L('星期一'),s.weekStart==1)}</select></label></div><label>${L('计划本标题')}<input id="st-title" maxlength="40" value="${esc(s.title)}"></label><label>${L('给自己的一句话')}<input id="st-motto" maxlength="120" value="${esc(s.motto)}"></label><button class="primary">${L('保存计划本')}</button></form>
      <h4>${L('主题颜色')}</h4><div class="themes">${Object.entries(THEMES).map(([k,[n,bg,ac]])=>`<button data-act="theme" data-k="${k}" aria-pressed="${s.theme===k}"><i style="background:linear-gradient(135deg,${bg} 50%,${ac} 50%)"></i>${L(n)}</button>`).join('')}</div></section>
      <section class="panel"><div class="head"><h3>${L('语言')}</h3>${langSelect()}</div><p class="muted">${L('会翻译整个界面，你自己写的内容保持原样。')}</p></section>
      ${reminderPanel()}
      <section class="panel"><div class="head"><h3>${L('资料备份')}</h3></div><p class="muted">${L('把任务、目标、日历、日记和设置存成一个文件。照片不包含在内，请另外保存原图。')}</p><div class="btns" style="margin-top:12px"><button class="primary" data-act="backup">${L('下载备份')}</button><label class="secondary file">${L('从备份恢复')}<input type="file" accept=".json,application/json" data-restore></label></div>${GOOGLE_CLIENT_ID?`<button class="google" data-act="drive-backup">${L('存到 Google Drive')}</button><button class="google" data-act="drive-restore">${L('从 Google Drive 恢复')}</button><p class="muted">${s.driveBackupAt?L('上次存到 Google Drive：{0}',fmt(s.driveBackupAt,{year:'numeric',month:'long',day:'numeric'})):L('Better-Me 只看得到它自己存的备份，看不到你 Drive 里的其他文件。')}</p>`:''}</section>
      ${chipEditor('goalTypes',L('年度目标分类'),L('例如：副业'))}${chipEditor('planTypes',L('日历计划类型'),L('例如：带孩子'))}</div></div>`;
  }
};
/* ---------- Backup file ---------- */
const backupBody=()=>JSON.stringify({app:'better-me',owner:user.id,savedAt:new Date().toISOString(),payload:data},null,1),backupName=()=>`better-me-${todayKey()}.json`;
async function downloadBackup(){
  const body=backupBody(),name=backupName();
  const file=new File([body],name,{type:'application/json'});
  // An installed iPhone app has no download list, so use the share sheet ("Save to Files") there.
  if(isIOS()&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')toast(L('没能保存备份：{0}',e.message));}return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  toast(L('备份已下载，请放在安全的地方。'));
}
// Asks Google each time instead of keeping a key to the user's Drive.
function openDrive(mode){
  if(!navigator.onLine){toast(L('需要联网才能使用 Google Drive。'));return;}
  const state='drive-'+crypto.randomUUID();sessionStorage.setItem('better-me-drive',JSON.stringify({state,mode,uid:user.id}));
  const q=new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:location.origin+location.pathname,response_type:'token',scope:DRIVE_SCOPE,state});
  if(user.app_metadata?.providers?.includes('google'))q.set('login_hint',user.email);
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+q);
}
async function finishDrive(){
  const {uid,token,error,mode}=driveReturn,failed=()=>toast(mode==='restore'?L('没有打开 Google Drive，请再试一次。'):L('没有存到 Google Drive，请再试一次。'));
  if(error){failed();return;}
  for(let i=0;i<100&&!(loaded&&!pushing&&user?.id===uid);i++)await new Promise(r=>setTimeout(r,200));
  if(!loaded||user?.id!==uid){failed();return;}
  const request=async(path,init={})=>{
    const res=await fetch('https://www.googleapis.com/'+path,{...init,headers:{Authorization:'Bearer '+token,...init.headers}});
    if(!res.ok)throw new Error((await res.json().catch(()=>null))?.error?.message||'HTTP '+res.status);return res;
  };
  const api=async(path,init)=>(await request(path,init)).json();
  if(mode==='restore')await driveRestore(uid,request,api);else await driveSave(uid,api);
}
async function driveRestore(uid,request,api){
  toast(L('正在读取 Google Drive…'));
  try{
    // Google only lists files this app saved, so nothing else in the Drive can appear here.
    const {files}=await api('drive/v3/files?pageSize=30&orderBy=name%20desc&fields=files(id,name)&q='+encodeURIComponent("name contains 'better-me-' and mimeType='application/json' and trashed=false"));
    const found=files.map(f=>({id:f.id,day:/^better-me-(\d{4}-\d\d-\d\d)\.json$/.exec(f.name)?.[1]})).filter(f=>f.day);
    if(user?.id!==uid)return;
    if(!found.length){toast(L('这个 Google Drive 里没有 Better-Me 的备份。'));return;}
    const m=openModal(`<h2>${L('从 Google Drive 恢复')}</h2><p class="muted">${L('选择要恢复到哪一天。恢复前会再问你一次。')}</p><div class="backups">${found.map((f,i)=>`<button type="button" class="secondary" data-i="${i}">${fmt(f.day,{year:'numeric',month:'long',day:'numeric'})}</button>`).join('')}</div>`);
    m.querySelectorAll('[data-i]').forEach(b=>b.addEventListener('click',async()=>{
      b.disabled=true;
      try{const text=await (await request('drive/v3/files/'+encodeURIComponent(found[b.dataset.i].id)+'?alt=media')).text();if(user?.id===uid&&await restoreBackup({text:async()=>text}))m.close();}
      catch(e){console.error(e);toast(L('没能读取 Google Drive：{0}',e.message));}
      b.disabled=false;
    }));
  }catch(e){console.error(e);toast(L('没能读取 Google Drive：{0}',e.message));}
}
async function driveSave(uid,api){
  toast(L('正在存到 Google Drive…'));
  const json={'Content-Type':'application/json'},find=async q=>(await api('drive/v3/files?fields=files(id)&q='+encodeURIComponent(q+' and trashed=false'))).files[0]?.id;
  try{
    const name=backupName(),body=backupBody(),type='application/vnd.google-apps.folder';
    const folder=await find(`name='Better-Me' and mimeType='${type}'`)||(await api('drive/v3/files?fields=id',{method:'POST',headers:json,body:JSON.stringify({name:'Better-Me',mimeType:type})})).id;
    // One file a day: a second backup on the same day updates it.
    let file=await find(`name='${name}' and '${folder}' in parents`);
    if(!file)file=(await api('drive/v3/files?fields=id',{method:'POST',headers:json,body:JSON.stringify({name,parents:[folder],mimeType:'application/json'})})).id;
    await api('upload/drive/v3/files/'+file+'?uploadType=media&fields=id',{method:'PATCH',headers:json,body});
    if(user?.id!==uid)return;
    data.settings.driveBackupAt=todayKey();save();if(!isBusy())render();toast(L('已存到 Google Drive 的 Better-Me 文件夹。'));
  }catch(e){console.error(e);toast(L('没能存到 Google Drive：{0}',e.message));}
}
async function restoreBackup(file){
  const uid=user?.id;let b=null;try{b=JSON.parse(await file.text());}catch(e){}
  if(!uid||user?.id!==uid)return;
  const p=b?.payload;
  if(b?.app!=='better-me'||!p||typeof p!=='object'||!p.settings||!Array.isArray(p.tasks)||!Array.isArray(p.goals)){toast(L('这不是 Better-Me 的备份文件。'));return;}
  if(b.owner!==uid){toast(L('这个备份属于另一个账号，不能恢复到这里。'));return;}
  if(!confirm(L('用 {0} 的备份替换现在的资料？\n\n备份里有 {1} 个任务、{2} 个目标。备份之后写的内容会消失，建议先下载一份现在的备份。',fmt(dateKey(new Date(b.savedAt)),{year:'numeric',month:'long',day:'numeric'}),p.tasks.length,p.goals.length)))return;
  data=normalize(p);goalYear=null;startDay();await save();render();toast(dirty?L('已恢复到这台设备，联网后会同步。'):L('已从备份恢复。'));return true;
}

/* ---------- Reminders ---------- */
const weekdayName=i=>fmt(addDays('2026-11-01',i),{weekday:lang()==='zh'?'narrow':'short'}); // 1 Nov 2026 is a Sunday
function reminderPanel(){
  const s=data.settings;
  return `<section class="panel"><div class="head"><h3>${L('提醒')}</h3></div><form data-form="reminder"><label class="check"><input type="checkbox" id="rm-on" ${s.reminderEnabled?'checked':''}><span>${L('每日提醒')}<small>${L('到了提醒时间，如果还有任务或感恩日记没完成，就会提醒你。')}</small></span></label>
    <label>${L('提醒时间')}<input type="time" id="rm-time" required value="${esc(s.reminderTime)}"></label><div class="weekdays" role="group" aria-label="${L('提醒的日子')}">${Array.from({length:7},(_,i)=>`<label class="check"><input type="checkbox" name="rm-day" value="${i}" ${s.reminderDays.includes(i)?'checked':''}><span>${weekdayName(i)}</span></label>`).join('')}</div>
    <div class="btns"><button class="primary">${L('保存提醒')}</button><button type="button" class="secondary" data-act="test-reminder">${L('试响一次')}</button></div></form>
    ${pushPanel()}</section>`;
}
function saveReminder(){
  const days=[...document.querySelectorAll('[name=rm-day]:checked')].map(x=>Number(x.value));
  Object.assign(data.settings,{reminderEnabled:$('rm-on').checked,reminderTime:$('rm-time').value||'20:00',reminderDays:days.length?days:[0,1,2,3,4,5,6]});commit();
}
const remindedKey=()=>'better-me-reminded:'+user.id;
let rung='';
function showReminder(){
  const box=$('reminder'),s=data.settings,d=new Date();box.hidden=true;box.innerHTML='';
  if(!user||!loaded||!s?.onboarded||!s.reminderEnabled||!s.reminderDays.includes(d.getDay())||`${pad(d.getHours())}:${pad(d.getMinutes())}`<s.reminderTime||localStorage.getItem(remindedKey())===todayKey())return;
  const left=data.tasks.filter(t=>!t.done).length,thanks=gratitudeOf(todayKey()).length<GRATITUDE_MIN;if(!left&&!thanks)return;
  box.innerHTML=`<span>${left?L('今天还有 {0} 项任务没完成。',left):L('今天的感恩日记还没写完。')}</span><button class="primary" data-go="${left?'tasks':'gratitude'}">${L('去完成')}</button><button class="icon-btn" data-act="hide-reminder" aria-label="${L('今天不再提醒')}">${icon('close')}</button>`;box.hidden=false;
  const now=user.id+todayKey()+s.reminderTime;if(rung!==now&&!document.hidden&&audio?.state==='running'){rung=now;chime();}
}
// A short two-note chime. Browsers only allow sound after the page has been touched once.
let audio=null;
addEventListener('pointerdown',()=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=audio||new A();if(audio.state!=='running')audio.resume().catch(()=>{});});
function chime(){
  if(audio?.state!=='running')return;
  [[660,0],[880,.22],[660,.9],[880,1.12]].forEach(([f,at])=>{
    const o=audio.createOscillator(),g=audio.createGain(),t0=audio.currentTime+at;o.frequency.value=f;o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.35,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+.6);o.start(t0);o.stop(t0+.65);
  });
}

/* ---------- Phone notifications (server side: supabase/push.sql and functions/send-reminders) ---------- */
let pushKey=null,pushOn=false;               // the server's public key, null until the server part is set up; whether this device is registered
const canPush=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const pushState=()=>!pushKey?'none':!canPush()?(isIOS()&&!isInstalled()?'install':'unsupported'):Notification.permission==='denied'?'denied':pushOn&&Notification.permission==='granted'?'on':'off';
function pushPanel(){
  const st=pushState();if(st==='none')return `<p class="muted">${L('提醒会在打开 App 时出现，并响一声。')}</p>`;
  return `<div class="push push-${st}"><p>${{
    on:L('这台设备已开启通知。App 关着时，到时间也会收到通知。'),off:L('这台设备还没开启通知，App 关着时不会响。'),
    install:L('iPhone 要先把 Better-Me 加到主屏幕，再从主屏幕打开，才能开启通知。'),denied:L('通知被这台设备挡住了。请到手机设置 → 通知 → Better-Me 打开，再回来这里。'),unsupported:L('这个浏览器不支持通知。请用 Chrome、Edge 或 Safari 打开。')
  }[st]}</p>${st==='off'?`<button type="button" class="primary" data-act="enable-push">${L('开启手机通知')}</button>`:st==='install'?`<button type="button" class="primary" data-act="install">${L('怎么加到主屏幕')}</button>`:''}</div>`;
}
const keyBytes=k=>Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function registerPush(sub){
  const k=sub.toJSON(),{error}=await sb.rpc('save_push',{p_endpoint:k.endpoint,p_p256dh:k.keys.p256dh,p_auth:k.keys.auth,p_tz:Intl.DateTimeFormat().resolvedOptions().timeZone});
  if(error)throw error;pushOn=true;
}
// On sign-in: learn whether the server can send, and refresh this device's registration and time zone.
async function initPush(){
  const uid=user?.id;pushOn=false;if(!uid||!navigator.onLine)return;
  try{
    const {data:key,error}=await sb.rpc('push_public_key');if(error||user?.id!==uid)return;
    pushKey=typeof key==='string'&&key||null;
    if(pushKey&&canPush()&&Notification.permission==='granted'){const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub&&user?.id===uid&&localStorage.getItem('better-me-push')===uid)await registerPush(sub);}
  }catch(e){console.error(e);}
  if(user?.id===uid&&page==='settings'&&!isBusy())render();
}
async function enablePush(){
  // Must be the first step: Safari only shows the question directly after a tap.
  const answer=await Notification.requestPermission();if(answer!=='granted'){render();return;}
  const uid=user.id;
  try{
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(sub&&localStorage.getItem('better-me-push')!==uid){await sub.unsubscribe();sub=null;}
    sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(pushKey)});
    await registerPush(sub);localStorage.setItem('better-me-push',uid);
    if(!data.settings.reminderEnabled){data.settings.reminderEnabled=true;save();}
    toast(L('手机通知已开启。'));
  }catch(e){console.error(e);toast(L('没能开启通知：{0}',e.message));}
  render();
}
// Signing out must stop this account's reminders on this device.
async function dropPush(){
  try{
    if(!canPush()||!localStorage.getItem('better-me-push'))return;
    const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(sub){await sb.rpc('delete_push',{p_endpoint:sub.endpoint});await sub.unsubscribe();}
    localStorage.removeItem('better-me-push');pushOn=false;
  }catch(e){console.error(e);}
}

const chipEditor=(k,title,ph)=>`<section class="panel"><div class="head"><h3>${title}</h3></div><div class="chips">${data.settings[k].map((t,i)=>`<span class="chip">${k==='planTypes'?`<i class="dot" style="background:${typeColor(t)}"></i>`:''}${esc(L(t))}<button data-act="del-chip" data-k="${k}" data-i="${i}" aria-label="${L('移除 {0}',esc(t))}">${icon('close')}</button></span>`).join('')}</div><form class="add-form inline" data-form="chip" data-k="${k}"><input id="chip-${k}" required maxlength="16" placeholder="${ph}" aria-label="${title}"><button class="secondary">${L('添加')}</button></form></section>`;
const photo=(path,x=50,y=50,alt='')=>path?`<img data-storage-path="${esc(path)}" alt="${esc(alt)}" style="object-position:${Number(x??50)}% ${Number(y??50)}%">`:'';
function avatar(){
  const p=data.profile;if(!p.avatarPath&&!p.avatarUrl)return p.name?esc([...p.name][0]):icon('user');
  return `<img ${p.avatarPath?`data-storage-path="${esc(p.avatarPath)}"`:`src="${esc(p.avatarUrl)}"`} alt="" style="${avatarCrop()}">`;
}
function avatarCrop(){const p=data.profile,z=(p.avatarZoom||100)/100;return `transform:translate(${(50-(p.avatarX??50))*(z-1)*.5}%,${(50-(p.avatarY??50))*(z-1)*.5}%) scale(${z})`;}

/* ---------- First visit ---------- */
const STARTERS=[['存款','财务',10000,'元'],['运动','健康',150,'次'],['阅读','成长',12,'本书'],['旅行','旅行与体验',2,'次'],['学会一项新技能','成长','',''],['陪伴家人','爱情与家庭',50,'次']];
const starterRow=([n,t,g,u]=['','个人成长','',''])=>`<div class="starter"><input class="s-name" maxlength="100" placeholder="${L('目标名称')}" aria-label="${L('目标名称')}" value="${esc(L(n))}"><select class="s-type" aria-label="${L('分类')}">${GOAL_TYPES.map(x=>option(x,L(x),x===t)).join('')}</select><input class="s-target" type="number" min="0" step="any" placeholder="${L('数字')}" aria-label="${L('目标数字')}" value="${g}"><input class="s-unit" maxlength="12" placeholder="${L('单位')}" aria-label="${L('单位')}" value="${esc(L(u))}"><button type="button" class="icon-btn" data-act="rm-starter" aria-label="${L('移除这个目标')}">${icon('close')}</button></div>`;
function onboarding(){
  const s=data.settings;
  return `<form class="panel onboard" data-form="onboard"><div class="head"><h2>${L('先把计划本变成你的')}</h2>${langSelect()}</div><p class="muted">${L('之后都可以在设置里修改。')}</p>
  <div class="two"><label>${L('怎么称呼你？')}<input id="ob-name" required maxlength="40"></label><label>${L('计划哪一年？')}<input id="ob-year" type="number" min="2000" max="2100" required value="${s.year}"></label></div>
  <div class="two stack"><label>${L('计划本标题')}<input id="ob-title" maxlength="40" value="${esc(s.title)}"></label><label>${L('给自己的一句话')}<input id="ob-motto" maxlength="120" value="${esc(s.motto)}"></label></div>
  <h4>${L('这一年的目标')}</h4><p class="muted">${L('选几个开始，或写自己的。有数字的目标会自动计算进度，没有数字也可以。')}</p>
  <div class="chips">${STARTERS.map((x,i)=>`<button type="button" class="chip" data-act="starter" data-i="${i}">＋ ${L(x[0])}</button>`).join('')}<button type="button" class="chip" data-act="starter">${L('＋ 自己写')}</button></div><div id="starters"></div>
  <button class="primary wide">${L('开始使用')}</button></form>`;
}

/* ---------- Install ---------- */
let installEvent=null;
const isInstalled=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function installBanner(){return isInstalled()||localStorage.getItem('better-me-install-hidden')?'':`<div class="install-banner"><img src="icons/icon.svg" alt="" width="40" height="40"><span><b>${L('把 Better-Me 装到桌面')}</b><small>${L('像 App 一样打开')}</small></span><button class="primary" data-act="install">${L('安装')}</button><button class="icon-btn" data-act="hide-install" aria-label="${L('不再显示')}">${icon('close')}</button></div>`;}
async function install(){
  if(installEvent){const e=installEvent;installEvent=null;e.prompt();await e.userChoice;return;}
  const ios=isIOS(),android=/Android/.test(navigator.userAgent);
  const steps=ios?[L('用 Safari 打开这个网页'),L('点「分享」按钮'),L('选择「添加到主屏幕」，再点「添加」')]:android?[L('用 Chrome 打开这个网页'),L('点右上角的「⋮」菜单'),L('选择「安装应用」或「添加到主屏幕」')]:[L('用 Chrome 或 Edge 打开这个网页'),L('点地址栏右侧的安装图标，或在菜单中选择「安装 Better-Me」'),L('Mac 的 Safari：选择「文件」里的「添加到程序坞」')];
  openModal(`<h2>${L('安装 Better-Me')}</h2><ol class="steps">${steps.map(s=>`<li>${s}</li>`).join('')}</ol><p class="muted">${L('安装后请再登录一次，你的资料会自动同步过来。')}</p>`);
}

/* ---------- Dialogs ---------- */
function openModal(html){
  const el=document.createElement('div'),back=document.activeElement;el.className='modal-backdrop';
  el.innerHTML=`<div class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="icon-btn close" data-close aria-label="${L('关闭')}">${icon('close')}</button>${html}</div>`;
  el.close=()=>{el.remove();back?.isConnected&&back.focus();};
  el.addEventListener('mousedown',e=>{if(e.target===el)el.close();});
  el.addEventListener('click',e=>{if(e.target.closest('[data-close]'))el.close();});
  document.body.append(el);el.firstChild.focus();return el;
}
function authError(e){
  const m=e.message||'';
  return /invalid login/i.test(m)?L('邮箱或密码不正确。'):/not confirmed/i.test(m)?L('请先到邮箱点击验证链接，再登录。'):/already registered/i.test(m)?L('这个邮箱已经注册过，请直接登录。'):/rate limit|only request this/i.test(m)?L('请求太频繁，请稍后再试。'):/fetch/i.test(m)?L('网络连接失败，请稍后再试。'):m;
}
// The Google button only shows once the provider is switched on in Supabase (Authentication > Providers).
let providers=null;
async function hasGoogle(){
  if(!providers)try{const r=await fetch(SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:SUPABASE_PUBLISHABLE_KEY}});if(r.ok)providers=(await r.json()).external||{};}catch(e){}
  return providers?.google===true;
}
const GOOGLE_G='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
async function googleSignIn(msg){
  msg.textContent=L('正在打开 Google…');sessionStorage.setItem('better-me-google','1');
  let r;try{r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});}catch(error){r={error};}
  if(r.error){sessionStorage.removeItem('better-me-google');msg.textContent=authError(r.error);}
}
function authModal(){
  const m=openModal(`<h2>${L('登录 Better-Me')}</h2><p class="muted">${L('每个账号都有自己的计划本和年度目标。')}</p><div id="google-box" hidden><button type="button" class="google">${GOOGLE_G}${L('用 Google 登录')}</button><p class="muted">${L('已经有账号？请选同一个邮箱的 Google 账号，资料就会都在。')}</p><div class="or"><span>${L('或用邮箱')}</span></div></div><form id="auth-form"><label>${L('电子邮件')}<input id="email" type="email" required autocomplete="email"></label><label>${L('密码')}<input id="password" type="password" required minlength="6" autocomplete="current-password" placeholder="${L('至少 6 个字符')}"></label><div class="btns"><button class="primary" value="in">${L('登录')}</button><button class="secondary" value="up">${L('创建账号')}</button></div><button type="button" class="text-btn" id="forgot-password">${L('忘记密码？发送重设邮件')}</button><p class="muted" id="auth-message" role="status"></p></form>`);
  hasGoogle().then(on=>{m.querySelector('#google-box').hidden=!on;});
  m.querySelector('.google').addEventListener('click',()=>googleSignIn(m.querySelector('#auth-message')));
  m.querySelector('#forgot-password').addEventListener('click',async()=>{
    const email=m.querySelector('#email').value.trim(),msg=m.querySelector('#auth-message');
    if(!email){msg.textContent=L('请先输入注册邮箱。');m.querySelector('#email').focus();return;}
    msg.textContent=L('正在发送重设邮件…');
    let result;try{result=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});}catch(error){result={error};}
    msg.textContent=result.error?authError(result.error):L('如果该邮箱已注册，请检查收件箱及垃圾邮件文件夹。');
  });
  m.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const up=e.submitter?.value==='up',msg=m.querySelector('#auth-message'),email=m.querySelector('#email').value.trim(),password=m.querySelector('#password').value;
    msg.textContent=L('请稍候…');let r;
    try{r=up?await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});}catch(err){r={error:err};}
    msg.textContent=r.error?authError(r.error):up&&!r.data.session?L('请查看邮箱，完成验证后再登录。'):L('登录成功，正在读取资料…');
  });
}
function passwordRecoveryModal(){
  const m=openModal(`<h2>${L('设置新密码')}</h2><p class="muted">${L('请输入至少 6 个字符的新密码。')}</p><form id="recovery-form"><label>${L('新密码')}<input id="new-password" type="password" required minlength="6" autocomplete="new-password"></label><label>${L('再次输入新密码')}<input id="confirm-password" type="password" required minlength="6" autocomplete="new-password"></label><button class="primary">${L('更新密码')}</button><p class="muted" id="recovery-message" role="status"></p></form>`);
  m.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const msg=m.querySelector('#recovery-message'),password=m.querySelector('#new-password').value,confirmPassword=m.querySelector('#confirm-password').value;
    if(password!==confirmPassword){msg.textContent=L('两次输入的密码不一致。');return;}
    msg.textContent=L('正在更新密码…');let result;try{result=await sb.auth.updateUser({password});}catch(error){result={error};}
    msg.textContent=result.error?authError(result.error):L('密码已更新。');
    if(!result.error)setTimeout(()=>m.close(),1800);
  });
}
function goalModal(id){
  const g=data.goals.find(x=>same(x.id,id))||{year:goalYear||data.settings.year,progress:0},isNew=!g.id,types=[...new Set([...data.settings.goalTypes,...(g.type?[g.type]:[])])];
  const m=openModal(`<h2>${isNew?L('新增年度目标'):L('编辑年度目标')}</h2><form><label>${L('目标名称')}<input id="g-name" required maxlength="100" value="${esc(g.name)}"></label>
  <div class="two"><label>${L('分类')}<select id="g-type">${types.map(t=>option(t,L(t),t===g.type)).join('')}</select></label><label>${L('年度')}<input id="g-year" type="number" min="2000" max="2100" required value="${g.year}"></label></div>
  <div class="three"><label>${L('目标数字（可选）')}<input id="g-target" type="number" min="0" step="any" value="${g.target||''}" placeholder="150"></label><label>${L('单位')}<input id="g-unit" maxlength="12" value="${esc(g.unit)}" placeholder="${L('次')}"></label><label>${L('目前')}<input id="g-current" type="number" min="0" step="any" value="${g.current||0}"></label></div>
  <label id="g-slider">${L('完成进度')} <b>${g.progress}%</b><input id="g-progress" type="range" min="0" max="100" value="${g.progress}"></label>
  <label>${L('说明')}<textarea id="g-detail" rows="2" maxlength="400">${esc(g.detail)}</textarea></label><label>${L('下一步行动')}<input id="g-next" maxlength="160" value="${esc(g.nextAction)}"></label>
  <div class="btns"><button class="primary">${L('保存目标')}</button>${isNew?'':`<button type="button" class="danger" id="g-del">${L('删除')}</button>`}</div></form>`);
  const q=s=>m.querySelector(s),sync=()=>{const n=Number(q('#g-target').value)>0;q('#g-slider').hidden=n;q('#g-current').disabled=!n;q('#g-slider b').textContent=q('#g-progress').value+'%';};
  sync();m.addEventListener('input',sync);
  q('form').addEventListener('submit',e=>{
    e.preventDefault();const name=q('#g-name').value.trim();if(!name)return;
    Object.assign(g,{name,type:q('#g-type').value,year:Number(q('#g-year').value),detail:q('#g-detail').value.trim(),nextAction:q('#g-next').value.trim(),target:Number(q('#g-target').value)||0,unit:q('#g-unit').value.trim()});
    setProgress(g,Number(q(isNumeric(g)?'#g-current':'#g-progress').value)||0);
    if(isNew){g.id=newId();data.goals.push(g);}
    goalYear=g.year;m.close();save();render();
  });
  q('#g-del')?.addEventListener('click',()=>{if(!confirm(L('确定删除这个年度目标吗？')))return;data.goals=data.goals.filter(x=>x!==g);m.close();save();render();});
}
// Edits a vision card, or the cover when `cover` is set.
function photoModal(id,cover){
  const p=data.profile,found=data.visionCards.find(x=>same(x.id,id)),c=cover?{imagePath:p.coverPath,imageX:p.coverX,imageY:p.coverY}:{...found};let file=null,removed=false,blob=null;
  const m=openModal(`<h2>${cover?L('愿景封面'):found?L('编辑愿景'):L('新增愿景')}</h2><form><div class="photo-edit">${photo(c.imagePath,c.imageX,c.imageY,'')||`<span>${L('还没有照片')}</span>`}</div><div class="btns"><label class="secondary file">${L('选择照片')}<input type="file" accept="image/*" id="c-file"></label><button type="button" class="text-btn" id="c-rm">${L('移除照片')}</button></div>
  <div class="two"><label class="slider">${L('左右')}<input type="range" min="0" max="100" id="c-x" value="${c.imageX??50}"></label><label class="slider">${L('上下')}<input type="range" min="0" max="100" id="c-y" value="${c.imageY??50}"></label></div>
  ${cover?'':`<label>${L('标题')}<input id="c-title" required maxlength="60" value="${esc(c.title)}"></label><label>${L('我想要的画面')}<textarea id="c-detail" rows="3" maxlength="400">${esc(c.detail)}</textarea></label><label>${L('关联年度目标')}<select id="c-goal">${option('',L('不关联'))}${data.goals.map(g=>option(g.id,`${g.year} · ${g.name}`,same(g.id,c.goalId))).join('')}</select></label>`}
  <div class="btns"><button class="primary">${L('保存')}</button>${found&&!cover?`<button type="button" class="danger" id="c-del">${L('删除愿景')}</button>`:''}</div></form>`);
  const q=s=>m.querySelector(s),box=q('.photo-edit');hydrate(m);
  const place=()=>{const i=box.querySelector('img');if(i)i.style.objectPosition=`${q('#c-x').value}% ${q('#c-y').value}%`;};
  q('#c-x').addEventListener('input',place);q('#c-y').addEventListener('input',place);
  q('#c-file').addEventListener('change',e=>{file=e.target.files[0]||null;if(!file)return;removed=false;if(blob)URL.revokeObjectURL(blob);blob=URL.createObjectURL(file);box.innerHTML=`<img src="${blob}" alt="">`;place();});
  q('#c-rm').addEventListener('click',()=>{file=null;removed=true;box.innerHTML=`<span>${L('还没有照片')}</span>`;});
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
  q('#c-del')?.addEventListener('click',()=>{if(!confirm(L('确定删除这个愿景吗？')))return;data.visionCards=data.visionCards.filter(v=>!same(v.id,id));m.close();save();render();});
}
function moreModal(){
  const m=openModal(`<h2>${L('更多')}</h2><div class="more-grid">${Object.keys(PAGES).filter(k=>!TABS.includes(k)).map(k=>`<button data-go="${k}" data-close>${icon(PAGES[k][1])}${L(PAGES[k][0])}</button>`).join('')}</div>`);m.classList.add('sheet');
}

/* ---------- Photos ---------- */
async function uploadImage(file,label){
  if(!file.type.startsWith('image/')){toast(L('请选择图片文件。'));return null;}
  if(file.size>8*1024*1024){toast(L('图片请小于 8MB。'));return null;}
  const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg',path=`${user.id}/${label}-${Date.now()}.${ext}`;
  let error;try{({error}=await sb.storage.from(MEDIA_BUCKET).upload(path,file,{upsert:true,contentType:file.type}));}catch(e){error=e;}
  if(error){toast(L('照片上传失败：{0}',error.message));return null;}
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
  document.documentElement.lang=LANGS[lang()][1];
  const ready=!!user&&loaded,s=ready?data.settings:{year:'Better-Me',title:'',theme:'cream'},setup=ready&&!s.onboarded;
  document.body.classList.toggle('locked',!ready||setup);
  document.documentElement.dataset.theme=THEMES[s.theme]?s.theme:'cream';
  document.querySelector('meta[name=theme-color]').content=(THEMES[s.theme]||THEMES.cream)[1];
  $('brand-year').textContent=s.year;$('brand-title').textContent=s.title;
  document.title=ready?`${s.year} ${s.title}`:'Better-Me';
  $('today').textContent=fmtDate(todayKey());
  const c=$('content');
  if(!ready){
    renderedPage='';$('page-title').textContent='';$('reminder').hidden=true;
    c.innerHTML=user&&!loadFailed||!authChecked?`<div class="gate"><p class="muted">${L('正在打开你的计划本…')}</p></div>`
      :user?`<div class="gate"><h2>${L('暂时读不到你的资料')}</h2><p>${L('请检查网络后再试。为了保护云端资料，读取成功前不会做任何修改。')}</p><button class="primary" data-act="retry">${L('重试')}</button></div>`
      :`<div class="gate"><img src="icons/icon.svg" alt="" width="84" height="84"><h2>${L('把想要的一年，')}<br>${L('过成每一天。')}</h2><p>${L('每日任务、日历回顾和年度目标，都在你自己的计划本里。')}</p><div class="btns"><button class="primary" data-act="login">${L('登录 / 创建账号')}</button>${isInstalled()?'':`<button class="secondary" data-act="install">${L('安装 App')}</button>`}</div>${langSelect()}<p><a class="muted" href="privacy.html">${L('隐私政策')}</a></p></div>`;
    return;
  }
  // A half-typed entry survives a re-render of the same page.
  const typed=renderedPage===page?[...c.querySelectorAll('.add-form [id]')].filter(x=>'value' in x).map(x=>[x.id,x.value]):[];
  $('page-title').textContent=setup?L('欢迎'):L(PAGES[page][0]);
  c.innerHTML=setup?onboarding():VIEWS[page]();renderedPage=setup?'':page;
  typed.forEach(([id,v])=>{const el=$(id);if(el&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===v)))el.value=v;});
  syncContribution();
  $('side-avatar').innerHTML=avatar();$('side-name').textContent=data.profile.name||L('我的成长旅程');
  $('nav').innerHTML=Object.entries(PAGES).map(([k,[t,i]])=>`<button data-go="${k}" ${k===page?'aria-current="page"':''}>${icon(i)}${L(t)}</button>`).join('');
  $('tabbar').innerHTML=TABS.map(k=>`<button data-go="${k}" ${k===page?'aria-current="page"':''}>${icon(PAGES[k][1])}${({home:L('首页'),tasks:L('任务'),calendar:L('日历'),goals:L('目标')})[k]}</button>`).join('')+`<button data-act="more" ${TABS.includes(page)?'':'aria-current="page"'}>${icon('more')}${L('更多')}</button>`;
  $('nav').ariaLabel=L('主导航');$('tabbar').ariaLabel=L('快捷导航');
  const link=document.querySelector('.install-link');link.hidden=isInstalled();link.innerHTML=icon('download')+L('安装 App');
  showReminder();hydrate();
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
    if(dirty&&!confirm(L('还有修改没有同步到云端，退出后会丢失。确定退出吗？')))return;
    const key=cacheKey();
    await dropPush();
    let error;try{({error}=await sb.auth.signOut({scope:'local'}));}catch(e){error=e;}
    if(error){toast(L('退出失败：{0}',error.message));return;}
    localStorage.removeItem(key);signed.clear();setUser(null);
  },
  repeat(b){const t=byId('tasks',b.dataset.id);t.repeat=t.repeat==='once'?'daily':'once';commit();},
  'del-task'(b){const t=byId('tasks',b.dataset.id);if(!confirm(t.done?L('删除这个任务？今天的完成记录和 XP 也会撤回，过去的记录会保留。'):L('删除这个任务？过去的完成记录会保留。')))return;if(t.done)setTaskDone(t,false);data.tasks=data.tasks.filter(x=>x!==t);commit();},
  'pick-day'(b){pickDay(b.dataset.date);render();if(innerWidth<1100)$('day-detail').scrollIntoView({behavior:'smooth',block:'start'});else document.querySelector(`.day[data-date="${calDate}"]`)?.focus();},
  'open-day'(b){pickDay(b.dataset.date);go('calendar');if(innerWidth<1100)$('day-detail').scrollIntoView();},
  month(b){const [y,m]=calMonth.split('-').map(Number);calMonth=dateKey(new Date(y,m-1+Number(b.dataset.n),1)).slice(0,7);render();},
  'cal-today'(){pickDay(todayKey());render();},
  'del-plan'(b){const k=b.dataset.date;if(!confirm(L('删除这项安排？')))return;data.planner[k].splice(Number(b.dataset.i),1);if(!data.planner[k].length)delete data.planner[k];commit();},
  year(b){goalYear+=Number(b.dataset.n);render();},
  'use-year'(){data.settings.year=goalYear;commit();},
  'new-goal'(){goalModal();},'edit-goal'(b){goalModal(b.dataset.id);},
  'edit-card'(b){photoModal(b.dataset.id);},'edit-cover'(){photoModal(null,true);},
  redeem(b){const w=byId('wishes',b.dataset.id);if(data.coins<w.cost){toast(L('还差 {0} 金币，继续加油！',num(w.cost-data.coins)));return;}if(!confirm(L('确定兑换「{0}」？',w.name)))return;data.coins-=w.cost;data.redeemed.push({name:w.name,cost:w.cost,date:todayKey()});commit();},
  'del-wish'(b){if(!confirm(L('删除这个心愿？')))return;data.wishes=data.wishes.filter(x=>!same(x.id,b.dataset.id));commit();},
  'save-ref'(){const v=$('ref-text').value.trim();if(!v){toast(L('内容为空，还没有保存。'));return;}data.reflections[refMonth]=v;commit();toast(L('{0} 回顾已保存。',refMonth));},
  'del-ref'(){if(!confirm(L('确定删除 {0} 的回顾吗？删除后无法恢复。',refMonth)))return;delete data.reflections[refMonth];commit();},
  'open-ref'(b){refMonth=b.dataset.k;render();$('ref-text').scrollIntoView({behavior:'smooth',block:'center'});},
  'hide-reminder'(){localStorage.setItem(remindedKey(),todayKey());showReminder();},
  'add-gratitude'(){const box=$('gratitude-rows');box.insertAdjacentHTML('beforeend',gratitudeRow(box.children.length,''));box.lastElementChild.querySelector('input').focus();},
  async backup(){await downloadBackup();},'drive-backup'(){openDrive('save');},'drive-restore'(){openDrive('restore');},
  async 'enable-push'(){await enablePush();},
  async 'test-reminder'(){chime();if(pushState()==='on'){const reg=await navigator.serviceWorker.ready;await reg.showNotification('Better-Me',{body:L('提醒会像这样出现。'),icon:'icons/icon-192.png',tag:'better-me-test'});}else toast(L('提醒会像这样出现。'));},
  theme(b){data.settings.theme=b.dataset.k;commit();},
  'rm-avatar'(){delete data.profile.avatarPath;commit();},
  'del-chip'(b){const l=data.settings[b.dataset.k];if(l.length<2){toast(L('至少保留一个分类。'));return;}l.splice(Number(b.dataset.i),1);commit();},
  starter(b){const i=b.dataset.i;$('starters').insertAdjacentHTML('beforeend',starterRow(i===undefined?undefined:STARTERS[i]));if(i!==undefined)b.hidden=true;$('starters').lastElementChild.querySelector('input').focus();},
  'rm-starter'(b){b.closest('.starter').remove();}
};
const FORMS={
  gratitude(f){
    saveGratitude();const left=GRATITUDE_MIN-gratitudeOf(f.dataset.date).length;render();
    toast(left>0?L('已保存。再写 {0} 件就完成了。',left):L('今天的感恩日记已完成。'));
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
  profile(){data.profile.name=$('pf-name').value.trim();data.profile.bio=$('pf-bio').value.trim();commit();toast(L('个人资料已保存。'));},
  planner(){Object.assign(data.settings,{year:Number($('st-year').value),title:$('st-title').value.trim()||'BETTER ME',motto:$('st-motto').value.trim(),weekStart:Number($('st-week').value)});goalYear=null;commit();toast(L('计划本已更新。'));},
  reminder(){saveReminder();toast(L('提醒设置已保存。'));},
  chip(f){const k=f.dataset.k,i=f.querySelector('input'),v=i.value.trim();if(!v)return;if(data.settings[k].includes(v)){toast(L('这个分类已经有了。'));return;}data.settings[k].push(v);i.value='';commit();},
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
  if(d.restore!==undefined){const f=el.files[0];el.value='';if(f)await restoreBackup(f);return;}
  if(d.lang!==undefined){
    deviceLang=el.value;localStorage.setItem('better-me-lang',el.value);
    if(!loaded)render();else if(data.settings.onboarded){data.settings.language=el.value;commit();}
    else{const name=$('ob-name').value;loaded=false;data=newUserData();loaded=true;rollover();commit();$('ob-name').value=name;}
  }
  else if(d.gratitude!==undefined){saveGratitude();showReminder();}
  else if(d.task){if(rollover()){toast(L('新的一天开始了，任务已更新。'));commit();return;}const t=byId('tasks',d.task);if(t){setTaskDone(t,el.checked);commit();document.querySelector(`[data-task="${t.id}"]`)?.focus();}}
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
addEventListener('appinstalled',()=>{installEvent=null;toast(L('已安装，可以从桌面打开 Better-Me 了。'));});
document.addEventListener('visibilitychange',refresh);
addEventListener('online',()=>{loadFailed=false;load();initPush();});
addEventListener('offline',()=>{if(user)setSync(L('离线 · 已存在本机'));});
setInterval(()=>{if(loaded&&data.taskDate!==todayKey())refresh();showReminder();},30000);

/* ---------- Start ---------- */
page=hashPage();
if(badLink)history.replaceState(null,'',location.pathname);
if(!navigator.onLine&&storedUser())setUser(storedUser());else render();
// Deferred: Supabase must not be called from inside its own auth callback.
sb.auth.onAuthStateChange((event,session)=>setTimeout(()=>{if(!session&&!navigator.onLine&&event!=='SIGNED_OUT'&&user)return;setUser(session?.user||null);if(event==='PASSWORD_RECOVERY')passwordRecoveryModal();
  // Shown after setUser(), which closes any open dialog.
  if(badLink&&fromGoogle){badLink=false;if(!user){authModal();document.querySelector('#auth-message').textContent=L('Google 登录没有完成，请再试一次。')+(linkReason&&linkError!=='access_denied'?` (${linkReason})`:'');}}
  if(badLink){badLink=false;openModal(`<h2>${L('这个链接已经失效')}</h2><p>${L('邮件里的链接只能用一次，而且有时间限制。请回到登录窗口，重新发送一封。')}</p>`);}
},0));
if(driveReturn)finishDrive();
// A phone can keep the app open in the background for days: look for a new version when it is brought back,
// and reload into it only when nothing is being typed or still waiting to be sent.
if('serviceWorker' in navigator){
  const hadVersion=!!navigator.serviceWorker.controller;let newVersion=false;
  const typing=()=>isBusy()||[...document.querySelectorAll('#content input:not([type=checkbox]):not([type=file]),#content textarea')].some(i=>i.value!==i.defaultValue);
  const switchOver=()=>{if(newVersion&&!dirty&&!pushing&&!typing())location.reload();};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadVersion){newVersion=true;switchOver();}});
  navigator.serviceWorker.register('sw.js').then(reg=>document.addEventListener('visibilitychange',()=>{if(document.hidden)return;switchOver();reg?.update().catch(()=>{});})).catch(console.error);
}
