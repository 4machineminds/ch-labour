const KEY='labour-register-v1',CATS=['Mistry','Mazdoor','Helper'];
let db={workers:[],projects:[],att:{},pays:[],closed:{},log:[]};
const $=i=>document.getElementById(i),say=t=>$('msg').textContent=t;
const iso=d=>d.toISOString().slice(0,10),day=s=>new Date(s+'T00:00:00Z'),add=(s,n)=>{const d=day(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const localToday=()=>{const n=new Date();return iso(new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())))};
let today=localToday();
const weekOf=s=>add(s,-((day(s).getUTCDay()+1)%7)),days=w=>[0,1,2,3,4,5].map(i=>add(w,i));
const rs=x=>'Rs. '+x.toLocaleString('en-PK'),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const W=i=>db.workers.find(w=>w.id===i),P=i=>db.projects.find(p=>p.id===i);
let from=add(today,-29),to=today;
function range(){const o={};for(const d in db.att)if(d>=from&&d<=to)for(const[i,m]of Object.entries(db.att[d])){const r=o[i]||(o[i]={n:0,pay:0});r.n++;r.pay+=m.rate}
 return `<h2>Wages between any two dates</h2><div class="row"><label>From <input type="date" id="from" value="${from}"></label><label>To <input type="date" id="to" value="${to}"></label></div><p>Total earned: <b>${rs(Object.values(o).reduce((t,r)=>t+r.pay,0))}</b></p><div class="row"><button class="on" data-a="pdf">Download PDF report</button></div>`+table(['Worker','Days present','Wages earned'],Object.entries(o).map(([i,r])=>`<tr><td>${esc(W(+i).name)}</td><td>${r.n}</td><td>${rs(r.pay)}</td></tr>`))}
let tab='Home',date=today,proj='',week=weekOf(today),q='',cat='',armed='';
const table=(h,r)=>`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.join('')||`<tr><td colspan="${h.length}" class="mute">Nothing here yet.</td></tr>`}</table></div>`;
const stats=a=>`<div class="stats">${a.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>`;
const opts=(a,v)=>a.map(([k,l])=>`<option value="${k}" ${k===v?'selected':''}>${l}</option>`).join('');
function payroll(wk){return db.workers.map(w=>{
 const marks=days(wk).map(d=>(db.att[d]||{})[w.id]);const got=marks.filter(Boolean);
 const wage=got.reduce((s,m)=>s+m.rate,0);
 const sum=t=>db.pays.filter(p=>p.w===w.id&&p.week===wk&&p.type===t).reduce((s,p)=>s+p.amt,0);
 const advance=sum('Advance'),paid=sum('Wage');
 let carry=0;for(const d in db.att){const m=db.att[d][w.id];if(m&&d<wk)carry+=m.rate}db.pays.forEach(p=>{if(p.w===w.id&&p.week<wk)carry-=p.amt});
 const payable=Math.max(carry+wage,0);
 return{w,marks,present:got.length,absent:days(wk).filter(d=>d<=today).length-got.length,wage,advance,paid,carry,payable,due:carry+wage-advance-paid}
}).filter(r=>r.w.active||r.present||r.advance||r.paid||r.carry)}
const owed=()=>db.workers.reduce((s,w)=>{let t=0;for(const d in db.att){const m=db.att[d][w.id];if(m)t+=m.rate}db.pays.forEach(p=>{if(p.w===w.id)t-=p.amt});return s+Math.max(t,0)},0);
const ring=(label,v,max,text,sub)=>{const p=max?Math.min(100,Math.round(v/max*100)):0;return `<div class="ring"><div class="donut" style="--p:${p}" role="img" aria-label="${label}: ${p}%"><span>${text}</span></div><b>${label}</b><small class="mute">${sub}</small></div>`};
const audit=x=>{(db.audit||(db.audit=[])).push({t:Date.now(),x});db.audit=db.audit.slice(-2000)};
let aq='';
const auditRows=()=>table(['Date and time','What happened'],(db.audit||[]).filter(e=>e.x.toLowerCase().includes(aq.toLowerCase())).reverse().map(e=>`<tr><td>${new Date(e.t).toLocaleString()}</td><td>${esc(e.x)}</td></tr>`));
const views={
Home(){const bars=(o,f)=>{const m=Math.max(1,...o.map(x=>x[1]));return o.map(([k,v])=>`<div class="bar"><span>${k}<b>${f(v)}</b></span><div class="track"><i style="width:${v/m*100}%"></i></div></div>`).join('')||'<p class="mute">Nothing yet.</p>'};const t=db.att[today]||{},here=Object.keys(t).length,act=db.workers.filter(w=>w.active).length;
 return `<div class="row"><button class="on" data-a="tab" data-i="Projects">Mark attendance</button><button data-a="tab" data-i="Labour">Add labour</button><button data-a="tab" data-i="Projects">Create project</button></div>`+(()=>{const r=payroll(weekOf(today)),wage=r.reduce((a,x)=>a+x.payable,0),done=r.reduce((a,x)=>a+Math.min(x.payable,x.advance+x.paid),0),ap=db.projects.filter(p=>p.status==='Active').length;return `<div class="rings">${ring('Attendance today',here,act,here+'/'+act,day(today).getUTCDay()===5?'Friday off':'workers present')}${ring('Week wages paid',done,wage,(wage?Math.round(done/wage*100):0)+'%',rs(done)+' of '+rs(wage))}${ring('Active projects',ap,db.projects.length,ap+'/'+db.projects.length,'of all projects')}${ring('Active labour',act,db.workers.length,act+'/'+db.workers.length,'of registered workers')}</div>`})()+stats([['Registered labour',db.workers.length],['Active labour',act],['Active projects',db.projects.filter(p=>p.status==='Active').length],['Present today',here],['Absent today',day(today).getUTCDay()===5?'Friday off':Math.max(act-here,0)],['This week’s wages',rs(payroll(weekOf(today)).reduce((s,r)=>s+r.wage,0))],['Unpaid to labour',rs(owed())]])+
 `<div class="cols"><section class="card"><h2>Present today by project</h2>${bars(db.projects.filter(p=>p.status==='Active').map(p=>[esc(p.name),Object.values(t).filter(m=>m.p===p.id).length]),v=>v)}</section><section class="card"><h2>This week’s cost by day</h2>${bars(days(weekOf(today)).map((d,i)=>[['Sat','Sun','Mon','Tue','Wed','Thu'][i],Object.values(db.att[d]||{}).reduce((s,m)=>s+m.rate,0)]),rs)}</section><section class="card"><h2>Active labour by category</h2>${bars(CATS.map(c=>[c,db.workers.filter(w=>w.active&&w.cat===c).length]),v=>v)}</section><section class="card"><h2>Recent activity</h2>${(db.act||[]).slice(-6).reverse().map(x=>`<p>${esc(x)}</p>`).join('')||'<p class="mute">New entries appear here.</p>'}</section></div>`+
 `<h2>Backup</h2><p class="mute">Data is saved online. Copy the backup text somewhere safe, or paste one here to restore it.</p><textarea id="bk" aria-label="Backup text"></textarea><div class="row"><button class="on" data-a="dl">Download backup file</button><button data-a="backup">Show backup</button><button data-a="restore">Restore from text</button></div>`},
Labour(){return `<div class="row"><input id="wn" placeholder="Full name"><input id="wm" placeholder="Mobile (optional)"><select id="wc">${opts(CATS.map(c=>[c,c]))}</select><input id="wr" type="number" min="1" placeholder="Daily rate (Rs.)"><button class="on" data-a="addW">Register worker</button></div>`+
 table(['ID','Name','Mobile','Category','Daily rate','Registered','Status'],db.workers.map(w=>`<tr><td>L-${w.id}</td><td><input data-w="${w.id}" data-f="name" value="${esc(w.name)}" aria-label="Name"></td><td><input data-w="${w.id}" data-f="mobile" value="${esc(w.mobile)}" aria-label="Mobile"></td><td><select data-w="${w.id}" data-f="cat" aria-label="Category">${opts(CATS.map(c=>[c,c]),w.cat)}</select></td><td><input type="number" min="1" data-rate="${w.id}" value="${w.rate}" aria-label="Daily rate"></td><td>${w.reg}</td><td><button data-a="toggle" data-i="${w.id}">${w.active?'Active':'Inactive'}</button></td></tr>`))},
Projects(){return `<div class="row"><input id="pn" placeholder="Project name"><input id="pc" placeholder="Investor / client"><input id="pl" placeholder="Location"><input id="pd" placeholder="Description"><label>Start <input id="ps" type="date" value="${today}"></label><button class="on" data-a="addP">Add project</button></div><p class="mute">Open a project to manage its labour.</p><div class="cols">`+
 (db.projects.map(p=>`<button class="project" data-a="open" data-i="${p.id}"><b>${esc(p.name)}</b><span class="mute">${esc(p.loc||'No location')}<br>${p.status}, ${Object.values(db.att[today]||{}).filter(m=>m.p===p.id).length} present today</span></button>`).join('')||'<p>No projects yet. Add your first one above.</p>')+'</div>'},
Site(){const p=P(+proj),a=db.att[date]||{},fri=day(date).getUTCDay()===5,lock=db.closed[weekOf(date)],off=fri||lock||p.status!=='Active';
 const free=db.workers.filter(w=>a[w.id]?a[w.id].p===p.id:w.active),away=Object.values(a).filter(m=>m.p!==p.id).length;
 const list=free.filter(w=>(!cat||w.cat===cat)&&(w.name+' L-'+w.id).toLowerCase().includes(q.toLowerCase()));
 const mine=Object.values(a).filter(m=>m.p===p.id);let total=0;for(const d in db.att)for(const m of Object.values(db.att[d]))if(m.p===p.id)total+=m.rate;
 return `<div class="row"><button data-a="tab" data-i="Projects">Back to projects</button><select data-status="${p.id}" aria-label="Project status">${opts(['Active','Completed','On Hold'].map(x=>[x,x]),p.status)}</select></div><p class="mute">${esc([p.client,p.loc,p.desc].filter(Boolean).join(', '))}</p>`+
 `<h2>Project details</h2><div class="row">${[['name','Name','text'],['client','Investor / client','text'],['loc','Location','text'],['desc','Description','text'],['start','Start date','date']].map(([f,l,t])=>`<label>${l} <input type="${t}" data-pr="${p.id}" data-f="${f}" value="${esc(p[f]||'')}"></label>`).join('')}</div>`+
 stats([['Present',mine.length],['Cost for this day',rs(mine.reduce((t,m)=>t+m.rate,0))],['Total project cost',rs(total)]])+
 `<div class="row"><input id="date" type="date" max="${today}" value="${date}" aria-label="Date"><input id="q" placeholder="Search name or ID" value="${esc(q)}"><select id="cat" aria-label="Category">${opts([['','All categories'],...CATS.map(c=>[c,c])],cat)}</select></div>`+
 (fri?'<p>Friday is the weekly holiday.</p>':lock?'<p>This week is closed. Reopen it under Payroll to make changes.</p>':p.status!=='Active'?'<p>Set the project to Active to mark attendance.</p>':'')+
 (away?`<p class="mute">${away} worker(s) present at other sites on this date are not listed.</p>`:'')+
 table(['Worker','Category','Daily rate','Attendance'],list.map(w=>{const m=a[w.id];return `<tr class="${m?'p':''}"><td>${esc(w.name)} <span class="mute">L-${w.id}</span></td><td>${w.cat}</td><td>${rs(m?m.rate:w.rate)}</td><td><button class="${m?'on':''}" data-a="mark" data-i="${w.id}" ${off?'disabled':''}>${armed==w.id?'Tap again to remove':m?'Present':'Mark present'}</button></td></tr>`}))},
Payroll(){const rows=payroll(week),lock=db.closed[week],by={};days(week).forEach(d=>Object.values(db.att[d]||{}).forEach(m=>by[m.p]=(by[m.p]||0)+m.rate));
 const sum=k=>rows.reduce((t,r)=>t+r[k],0),wage=sum('wage'),payable=sum('payable'),done=rows.reduce((t,r)=>t+Math.min(r.payable,r.advance+r.paid),0),due=rows.reduce((t,r)=>t+Math.max(r.due,0),0);
 return `<div class="row"><button data-a="week" data-i="-7">Previous week</button><button data-a="week" data-i="7">Next week</button><button class="on" data-a="close">${lock?'Reopen week':'Close week'}</button></div><h2>${week} to ${add(week,5)}${lock?' (closed)':''}</h2>
 <div class="payhead">${ring('Paid this week',done,payable,(payable?Math.round(done/payable*100):0)+'%',rs(done)+' of '+rs(payable))}`+stats([['Total wages',rs(wage)],['Advances',rs(sum('advance'))],['Wage payments',rs(sum('paid'))],['Still to pay',rs(due)]])+`</div><div class="cols">`+
 (rows.map(r=>{const st=r.due<0?'Advance extra':!r.due?(r.wage||r.carry?'Paid':'No work'):r.advance+r.paid?'Part paid':'Unpaid';return `<section class="card"><div class="top"><div><b>${esc(r.w.name)}</b><br><span class="mute">${r.w.cat}, ${rs(r.w.rate)} a day</span></div><span class="badge ${st.split(' ')[0]}">${st}</span></div>
 <div class="week">${r.marks.map((m,i)=>`<span class="${m?'y':''}" title="${m?esc(P(m.p).name):'Not marked'}">${['Sat','Sun','Mon','Tue','Wed','Thu'][i]}</span>`).join('')}</div>
 <dl><dt>Brought forward</dt><dd>${rs(r.carry)}</dd><dt>Wages (${r.present} days)</dt><dd>${rs(r.wage)}</dd><dt>Advance</dt><dd>${rs(r.advance)}</dd><dt>Paid</dt><dd>${rs(r.paid)}</dd><dt><b>Remaining</b></dt><dd><b>${rs(r.due)}</b></dd></dl></section>`}).join('')||'<p>No workers yet.</p>')+'</div><h2>Cost by project</h2>'+
 table(['Project','Week’s labour cost'],Object.entries(by).map(([p,v])=>`<tr><td>${esc(P(+p).name)}</td><td>${rs(v)}</td></tr>`))+range()},
Audit(){return `<div class="row"><input id="aq" placeholder="Search by name, project or action, then press Enter" value="${esc(aq)}" size="44"></div>`+auditRows()},
Payments(){return `<div class="row"><select id="yw" aria-label="Worker">${opts(db.workers.map(w=>[w.id,esc(w.name)+' L-'+w.id]))}</select><select id="yt" aria-label="Type">${opts([['Wage','Wage payment'],['Advance','Advance']])}</select><input id="ya" type="number" min="1" placeholder="Amount (Rs.)"><label>Date <input id="yd" type="date" value="${today}"></label><label>For week <select id="yk">${opts([0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{const k=add(weekOf(today),-7*i);return[k,k+' to '+add(k,5)]}),weekOf(today))}</select></label><button class="on" data-a="pay">Record payment</button></div>`+
 table(['Date','Worker','Type','Amount','Week starting',''],db.pays.map((p,i)=>`<tr><td>${p.date}</td><td>${esc(W(p.w).name)}</td><td>${p.type}</td><td>${rs(p.amt)}</td><td>${p.week}</td><td><button data-a="delP" data-i="${i}">Delete</button></td></tr>`).reverse())}
};
function draw(){$('title').textContent=tab==='Home'?'Dashboard':tab==='Audit'?'Audit logs':tab==='Site'?P(+proj).name:tab;$('nav').innerHTML=Object.keys(views).filter(t=>t!=='Site').map(t=>`<button class="${t===tab||(tab==='Site'&&t==='Projects')?'on':''}" data-a="tab" data-i="${t}">${t==='Audit'?'Audit logs':t}</button>`).join('');$('app').innerHTML=views[tab]()}
const note=x=>{audit(x);(db.act||(db.act=[])).push(x);db.act=db.act.slice(-20)};
const val=i=>$(i).value.trim(),next=a=>a.reduce((m,x)=>Math.max(m,x.id),0)+1;
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=b.dataset.i;say('');
 if(a!=='mark')armed='';
 if(a==='tab')tab=i;
 if(a==='open'){proj=+i;tab='Site';date=today;q='';cat=''}
 if(a==='addW'){const rate=+val('wr');if(!val('wn')||!(rate>0))return say('Enter a name and a daily rate.');db.workers.push({id:next(db.workers),name:val('wn'),mobile:val('wm'),cat:val('wc'),rate,reg:today,active:true});note('Registered '+val('wn'))}
 if(a==='toggle'){const w=W(+i);w.active=!w.active;audit(w.name+' set to '+(w.active?'Active':'Inactive'))}
 if(a==='addP'){if(!val('pn'))return say('Enter a project name.');db.projects.push({id:next(db.projects),name:val('pn'),client:val('pc'),loc:val('pl'),desc:val('pd'),start:val('ps'),status:'Active'});note('Created project '+val('pn'))}
 if(a==='mark'){if(P(+proj).status!=='Active'||db.closed[weekOf(date)]||day(date).getUTCDay()===5||date>today)return;const d=db.att[date]||(db.att[date]={}),w=W(+i);
  if(!d[i]){d[i]={p:+proj,rate:w.rate};armed='';note(w.name+' marked present on '+date)}else if(d[i].p==proj){if(armed==i){delete d[i];armed='';audit('Attendance removed for '+w.name+' on '+date)}else armed=i}}
 if(a==='week')week=add(week,+i);
 if(a==='close'){db.closed[week]=!db.closed[week];audit('Week of '+week+(db.closed[week]?' closed':' reopened'));db.log.push(`${new Date().toLocaleString()}: week of ${week} ${db.closed[week]?'closed':'reopened'}`)}
 if(a==='pay'){const amt=+val('ya');if(!val('yw')||!(amt>0)||!val('yd'))return say('Choose a worker and enter an amount and date.');db.pays.push({w:+val('yw'),type:val('yt'),amt,date:val('yd'),week:val('yk')});note(val('yt')+' of '+rs(amt)+' for '+W(+val('yw')).name)}
 if(a==='delP'){const p=db.pays[+i],t=p.type+' of '+rs(p.amt)+' for '+W(p.w).name+' dated '+p.date;if(!confirm('Delete '+t+'?'))return;db.pays.splice(+i,1);note('Deleted '+t)}
 if(a==='dl')return downloadBackup();
 if(a==='pdf')return pdfReport();
 if(a==='backup'){$('bk').value=JSON.stringify(db);$('bk').select();return}
 if(a==='restore'){try{const x=JSON.parse(val('bk'));if(!Array.isArray(x.workers)||!Array.isArray(x.projects)||!Array.isArray(x.pays)||!x.att)throw 0;if(!confirm('Replace ALL current data with this backup?'))return;db=x;audit('Data restored from backup')}catch(e){return say('That is not a valid backup.')}}
 save();draw()});
document.addEventListener('change',e=>{const t=e.target;armed='';
 if(t.id==='aq')aq=t.value;else if(t.id==='from'&&t.value)from=t.value;else if(t.id==='to'&&t.value)to=t.value;else if(t.id==='proj')proj=t.value;else if(t.id==='date')date=t.value>today||!t.value?today:t.value;else if(t.id==='q')q=t.value;else if(t.id==='cat')cat=t.value;
 else if(t.dataset.w){const w=W(+t.dataset.w),f=t.dataset.f,v=t.value.trim();if(f==='name'&&!v){say('Name cannot be empty.');return draw()}audit(w.name+' '+f+' changed from '+w[f]+' to '+v);w[f]=v}
 else if(t.dataset.pr){const p=P(+t.dataset.pr),f=t.dataset.f,v=t.value.trim();if(f==='name'&&!v){say('Project name cannot be empty.');return draw()}audit(p.name+' '+f+' changed from '+p[f]+' to '+v);p[f]=v}
 else if(t.dataset.rate){if(+t.value>0){const w=W(+t.dataset.rate);audit(w.name+' daily rate changed from '+rs(w.rate)+' to '+rs(+t.value));w.rate=+t.value}}
 else if(t.dataset.status){const p=P(+t.dataset.status);audit(p.name+' status changed to '+t.value);p.status=t.value}else return;
 save();setTimeout(draw)});

// Retry unsaved changes, warn before closing, and roll the date over at midnight
const unsaved=()=>typeof saved!=='undefined'&&saved!==''&&JSON.stringify(db)!==saved;
setInterval(()=>{if(unsaved())save();const now=localToday();if(now===today)return;
 if(date===today)date=now;if(week===weekOf(today))week=weekOf(now);if(to===today){to=now;from=add(now,-29)}today=now;draw()},15000);
if(typeof addEventListener==='function')addEventListener('beforeunload',e=>{if(unsaved()){e.preventDefault();e.returnValue=''}});

function downloadBackup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='labour-backup-'+localToday()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const loadScript=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)});
async function pdfReport(){
 if(from>to)return say('The From date is after the To date.');
 try{if(!window.jspdf)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  if(!window.jspdf.jsPDF.API.autoTable)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js')}
 catch(e){return say('Could not load the PDF tool. Check your internet.')}
 const inR=d=>d>=from&&d<=to,marks=[];
 Object.keys(db.att).filter(inR).sort().forEach(d=>Object.entries(db.att[d]).forEach(([i,m])=>marks.push({d,w:W(+i),p:P(m.p),rate:m.rate})));
 const pays=db.pays.filter(p=>inR(p.date)).sort((a,b)=>a.date.localeCompare(b.date));
 const total=a=>a.reduce((t,x)=>t+x,0),paid=(a,t)=>total(a.filter(p=>p.type===t).map(p=>p.amt));
 const doc=new window.jspdf.jsPDF();let y=36;
 doc.setFontSize(16);doc.text('Chaudhary Enterprises',14,16);doc.setFontSize(11);doc.text('Labour expense report: '+from+' to '+to,14,23);doc.text('Generated on '+localToday(),14,29);
 const section=(title,head,body,foot)=>{if(y>260){doc.addPage();y=18}doc.setFontSize(12);doc.text(title,14,y);
  doc.autoTable({startY:y+3,head:[head],body:body.length?body:[[{content:'No entries in this period.',colSpan:head.length}]],foot:foot&&body.length?[foot]:undefined,showFoot:'lastPage',styles:{fontSize:8},headStyles:{fillColor:[40,40,40]},footStyles:{fillColor:[225,225,225],textColor:20}});y=doc.lastAutoTable.finalY+10};
 const cost=total(marks.map(m=>m.rate));
 section('Summary',['Item','Amount'],[['Wages earned (labour expense)',rs(cost)],['Advances given',rs(paid(pays,'Advance'))],['Wage payments made',rs(paid(pays,'Wage'))],['Total cash paid out',rs(total(pays.map(p=>p.amt)))],['Worker days',marks.length]]);
 section('Expense by project',['Project','Client','Worker days','Wages'],db.projects.map(p=>{const m=marks.filter(x=>x.p.id===p.id);return m.length?[p.name,p.client||'-',m.length,rs(total(m.map(x=>x.rate)))]:null}).filter(Boolean),['Total','',marks.length,rs(cost)]);
 section('Workers (balance covers all records up to '+to+'; a minus means extra advance)',['Worker','Days','Earned','Advance','Wage paid','Balance'],db.workers.map(w=>{const m=marks.filter(x=>x.w.id===w.id),p=pays.filter(x=>x.w===w.id);let bal=0;for(const d in db.att){const a=db.att[d][w.id];if(a&&d<=to)bal+=a.rate}db.pays.forEach(x=>{if(x.w===w.id&&x.date<=to)bal-=x.amt});return m.length||p.length||bal?[w.name+' (L-'+w.id+')',m.length,rs(total(m.map(x=>x.rate))),rs(paid(p,'Advance')),rs(paid(p,'Wage')),rs(bal)]:null}).filter(Boolean));
 section('Attendance detail',['Date','Worker','Project','Daily rate'],marks.map(m=>[m.d,m.w.name,m.p.name,rs(m.rate)]),['Total','','',rs(cost)]);
 section('Payments and advances',['Date','Worker','Type','For week starting','Amount'],pays.map(p=>[p.date,W(p.w).name,p.type,p.week,rs(p.amt)]),['Total','','','',rs(total(pays.map(p=>p.amt)))]);
 const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.text('Page '+i+' of '+n,196,290,{align:'right'})}
 doc.save('labour-report-'+from+'-to-'+to+'.pdf');
}
