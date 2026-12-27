import {connect, sample} from './store.js';
import {discover, filterOffers, loadOffers, reveal, searchOffers} from './discover.js';
import {scene} from './banners.js';
import {tripPicture} from './share.js';
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=(p,x='')=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${x}>${p}</svg>`;
const PLANE='M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z';
const COPY=ic('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>');
const SHARE=ic('<path d="M12 15V4M8 7.5L12 3.5l4 4M6.5 11H5v9.5h14V11h-1.5"/>');
const V={home:['Home','<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5"/>'],trips:['Trips',`<path d="${PLANE}"/>`],credits:['Credits','<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.3 2"/>'],balances:['Balances','<path d="M5 20v-8M12 20V4M19 20v-5"/>'],cards:['Cards','<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/>'],discover:['Discover','<circle cx="12" cy="12" r="8.5"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z"/>']};
const G=[['bank','Bank points'],['air','Airlines'],['hotel','Hotels']];
const S={programs:null,history:null,items:null,cards:null,trips:null};
let db=null,view='home',sel={balances:null,cards:null,discover:null},pushed=false,ed=null,undo=null,tm;

/* dates and numbers */
const pad=n=>String(n).padStart(2,'0'),today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const D=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const fd=s=>D(s)?.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})??'';
const wd=s=>D(s)?.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})??'';
const long=s=>D(s)?.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})??'';
const days=s=>Math.round((D(s)-D(today()))/864e5);
const left=n=>n<0?'Ended':n===0?'Today':n===1?'1 day':n+' days';
const num=n=>typeof n==='number'?n.toLocaleString('en-US'):'Not read yet';
const url=u=>/^https:\/\//.test(u||'')?u:null;
/* The place line of a booking. An address opens in Google Maps: the app on a phone that has it, otherwise the website.
   leg.address wins. Without one, the address is read from the carrier line, after any company name ("Airbnb, 1 Main St, Town") */
const spot=l=>{let pre=l.carrier||'',at=String(l.address||'');if(!at&&l.type!=='flight'){const m=/^(?:(\D*?),\s*)?(\d+\w*\s.+)$/.exec(pre);if(m){pre=m[1]||'';at=m[2]}else if(l.type!=='car'&&pre.includes(',')){at=pre;pre=''}}return{pre,at}};
const place=l=>{const{pre,at}=spot(l);
 return(pre?`<div class="s">${E(pre)}</div>`:'')+(at?`<a class="map" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(at)}" target="_blank" rel="noopener" aria-label="${E(at)}, open in Google Maps">${ic('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')}<span>${E(at)}</span></a>`:'')};
const src={check:'Read from the site',hand:'Entered by hand',aw:'AwardWallet',tracker:'Your May tracker'};

/* derived data */
const H=p=>S.history.filter(h=>h.p===p&&typeof h.b==='number'&&D(h.d)).sort((a,b)=>a.d<b.d?-1:1);
/* a program with an owner belongs to someone else in the household: same list, with their name on it */
const whose=p=>(p.owner?p.owner+"'s ":'')+p.name,own=p=>p.owner?`<em class="own">${E(p.owner)}</em>`:'';
const unread=p=>typeof p.balance!=='number';
const state=p=>unread(p)?p.failed||'Add it with Edit balance':stale(p)?'Old, last read '+(fd(p.checked)||'never'):change(p);
const stale=p=>!!(p.failed||p.source==='tracker'||!p.checked||days(p.checked)<-8);
const progs=()=>[...S.programs].sort((a,b)=>(a.order??0)-(b.order??0));
const trips=()=>S.trips.filter(t=>D(t.start)&&days(t.end||t.start)>=0).sort((a,b)=>a.start<b.start?-1:1);
const nextFee=c=>{if(!D(c.feeDue)||!c.fee)return null;const y=+c.feeDue.slice(0,4);for(let i=0;i<20;i++){const s=(y+i)+c.feeDue.slice(4);if(days(s)>=0)return s}return null};
const cards=()=>S.cards.filter(c=>!c.closed).map(c=>({...c,nf:nextFee(c)})).sort((a,b)=>(a.nf||'9')<(b.nf||'9')?-1:(a.nf||'9')>(b.nf||'9')?1:String(a.name).localeCompare(String(b.name)));
const past=()=>S.cards.filter(c=>c.closed).sort((a,b)=>a.opened<b.opened?1:-1);
function credits(){const X=S.items.filter(i=>!i.done&&(!D(i.expires)||days(i.expires)>=-14)).map(i=>({id:i.id,t:i.title,d:D(i.expires)?i.expires:null,c:i.card,n:i.note,g:Array.isArray(i.tags)?i.tags:[],l:url(i.url)}));
 for(const p of S.programs)if(D(p.expires)&&p.balance>0)X.push({t:`${num(p.balance)} ${whose(p)} ${p.unit||'points'}`,d:p.expires,c:'',n:days(p.expires)<0?'This date has passed. Check whether they are still there.':'',l:url(p.url),g:{air:['Flights'],hotel:['Hotels']}[p.group]||[]});
 return X.sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1)}
const urgent=()=>credits().filter(x=>x.d&&days(x.d)>=0&&days(x.d)<=14);
function change(p){const h=H(p.id);if(h.length<2)return'First reading';const a=h.at(-2),z=h.at(-1),c=z.b-a.b;return(c?`${c>0?'Up':'Down'} ${num(Math.abs(c))}`:'No change')+` since ${fd(a.d)}`}

/* pieces */
const code=c=>`<button class="code" data-copy="${E(c.code)}" aria-label="Copy ${E(c.label)} number ${E(c.code)}">${E(c.code)}${COPY}</button>`;
const cd=t=>{const n=days(t.start);return n>1?`In ${n} days`:n===1?'Tomorrow':n===0?'Today':'Happening now'};
const range=t=>t.end&&t.end!==t.start?`${wd(t.start)} to ${wd(t.end)}`:wd(t.start);
const hero=(t,sub='',below='')=>{const k=scene(t);return`<section class="hero trip" style="${k.style}"><div class="sky">${heroTop(t)}${sub}</div>${k.art}${below}</section>`};
const heroTop=t=>`<div class="top"><h3 class="city">${E(t.title)}</h3><div class="cd"><b>${cd(t)}</b>${E(range(t))}${t.travelers?`<br>${E(t.travelers)}`:''}</div></div>${t.alert?`<p class="gap" style="margin-top:12px">${E(t.alert)}</p>`:''}`;
/* what a credit can be spent on. An unknown tag still shows, with a plain icon */
const TAG={Hotels:['hotel','<path d="M3 18V6M3 15h18v3M21 15v-2a4 4 0 0 0-4-4h-6v6"/><circle cx="7" cy="11" r="1.6"/>'],Flights:['air',`<path d="${PLANE}"/>`],Rides:['ride','<path d="M4 16v-4l2-5.5h12l2 5.5v4zM4 12h16M6.5 16v2.5M17.5 16v2.5"/>'],Cars:['ride','<path d="M4 16v-4l2-5.5h12l2 5.5v4zM4 12h16M6.5 16v2.5M17.5 16v2.5"/>'],Dining:['bank','<path d="M7 3.5v17M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5M17 20.5v-17c-2.5 1.5-3.5 4.5-3.5 9H17"/>'],Shopping:['shop','<path d="M5.5 8h13l1 12.5h-15zM9 10.5V7a3 3 0 0 1 6 0v3.5"/>']};
const tags=g=>g.length?`<div class="tags">${g.map(t=>`<span class="cat" style="--k:var(--${TAG[t]?.[0]||'soft'})">${ic(TAG[t]?.[1]||'<path d="M3.5 12.5v-8.5h8.5l8.5 8.5-8.5 8.5zM8 8h.01"/>')}${E(t)}</span>`).join('')}</div>`:'';
const crRow=x=>`<li class="cr"${x.id?` data-item="${E(x.id)}"`:''}><span class="big${x.d&&days(x.d)<=14?' warn':''}">${x.d?left(days(x.d)):'No date'}</span><div><b>${E(x.t)}</b>${tags(x.g)}<div class="s">${E([x.c,x.d&&(days(x.d)<0?'ended ':'use by ')+wd(x.d)].filter(Boolean).join(', '))}</div>${x.n?`<div class="s">${E(x.n)}</div>`:''}</div><div class="do">${x.l?`<a class="btn p" href="${E(x.l)}" target="_blank" rel="noopener" aria-label="Go use ${E(x.t)}">Go use it</a>`:''}${x.id?`<button class="btn" data-done="${E(x.id)}" aria-label="Mark ${E(x.t)} used">Mark used</button>`:''}</div></li>`;
const chip=(c,L)=>{const k=(Array.isArray(c.art)?c.art:[]).filter(x=>/^#[0-9a-f]{6}$/i.test(x));if(k.length<2)k.splice(0,2,'#4a4652','#777182');return`<span class="chip${L?' L':''}" style="--c:${k[0]};--d:${k[1]}"${L?'':' aria-hidden="true"'}>${L?`<span>${E(c.name)}</span>`:''}</span>`};
const feeT=c=>typeof c.fee==='number'?(c.fee?'$'+num(c.fee):'No fee'):'Not noted';
const none=t=>`<li style="display:block" class="s">${t}</li>`;

/* views */
const R={
home(){const T=trips()[0],C=credits().filter(x=>x.d&&days(x.d)<=90).slice(0,5),P=progs().filter(p=>p.balance>0).sort((a,b)=>b.balance-a.balance),F=cards().filter(c=>c.nf&&days(c.nf)<=120);
 const legs=T?(T.legs||[]):[];
 return`<div class="pad">${T?hero(T,'',legs.length?`<ul class="mini">${legs.map(l=>`<li><span class="w">${E([wd(l.date),l.time].filter(Boolean).join(', '))}</span><b>${E(l.title)}</b>${(l.codes||[]).length?`<div class="codes">${code(l.codes[0])}</div>`:l.missing?'<button class="gap" data-go="trips">Needs a number</button>':''}</li>`).join('')}</ul>`:''):'<section class="hero"><h3 class="city">No trips booked</h3><p style="margin-top:12px">New bookings in your personal email are added here on Sundays.</p></section>'}
 <div class="two"><section><h3 class="h">Ending soon<button data-go="credits">All credits</button></h3><ul class="rows">${C.map(x=>`<li><div><b>${E(x.t)}</b><div class="s">${E([x.c,x.d&&'use by '+wd(x.d)].filter(Boolean).join(', '))}</div></div><span class="r${days(x.d)<=14?' warn':''}">${left(days(x.d))}</span></li>`).join('')||none('Nothing ends in the next 90 days.')}</ul>
 <h3 class="h" style="margin-top:28px">Card fees coming up<button data-go="cards">All cards</button></h3><ul class="rows">${F.map(c=>`<li><button class="go" data-go="cards" data-id="${E(c.id)}"><b>${E(c.name)}</b><div class="s">${E(wd(c.nf))}</div></button><span class="r n">$${num(c.fee)}</span></li>`).join('')||none('No fees in the next 4 months.')}</ul></section>
 <section><h3 class="h">Biggest balances<button data-go="balances">All balances</button></h3><ul class="rows">${P.map(p=>`<li><button class="go" data-go="balances" data-id="${E(p.id)}"><b>${E(p.name)}${own(p)}</b><div class="s">${E(state(p))}</div></button><span class="r n" style="font-size:18px">${num(p.balance)}</span></li>`).join('')||none('No balances yet.')}</ul></section></div></div>`},
trips(){const T=trips();if(!T.length)return'<div class="empty"><b>No trips booked</b>New bookings in your personal email are added here on Sundays.</div>';
 return`<div class="pad" style="max-width:860px">${T.map(t=>{let last='';return`<article style="margin-bottom:40px">${hero(t,t.reason?`<p style="margin-top:12px">${E(t.reason)}</p>`:'')}<div class="acts tr"><button class="btn" data-share="${E(t.id)}" aria-label="Share the ${E(t.title)} trip">${SHARE}Share trip</button></div>${(t.legs||[]).map((l,i)=>{const h=l.date!==last?`<h3 class="day">${E(long(l.date))}</h3>`:'';last=l.date;const fl=l.type==='flight'&&l.from;
  return`${h}<section class="leg"><div class="t">${E(l.time||(l.type==='hotel'?'Hotel':'Any time'))}${l.endTime?`<span>to ${E(l.endTime)}</span>`:''}${l.endDate?`<span>until ${E(wd(l.endDate))}</span>`:''}</div><div class="b"><div>${fl?`<div class="air" role="img" aria-label="${E(l.from)} to ${E(l.to)}">${E(l.from)}${ic(`<path d="${PLANE}"/>`)}${E(l.to)}</div>`:''}<h3${fl?' style="font-size:15px;margin-top:6px"':''}>${E(l.title)}</h3>${place(l)}${/^[\d-]+$/.test(l.phone||'')?`<div class="s">${E(l.phone)}</div>`:''}</div>
  ${(l.codes||[]).length?`<div class="codes" style="gap:10px 20px">${l.codes.map(c=>`<div class="lab">${E(c.label)}${code(c)}</div>`).join('')}</div>`:''}${l.missing?`<div class="miss"><p>${E(l.missing)}</p><button class="btn" data-leg="${i}" data-trip="${E(t.id)}">Add number</button></div>`:''}${(l.details||[]).length?`<ul class="dots s">${l.details.map(d=>`<li>${E(d)}</li>`).join('')}</ul>`:''}</div></section>`}).join('')}</article>`}).join('')}</div>`},
credits(){const X=credits(),U=S.items.filter(i=>i.done),A=[['Use in the next 2 weeks',X.filter(x=>x.d&&days(x.d)<=14)],['Next 90 days',X.filter(x=>x.d&&days(x.d)>14&&days(x.d)<=90)],['Later',X.filter(x=>x.d&&days(x.d)>90)],['No end date shown',X.filter(x=>!x.d)]];
 return`<div class="pad" style="max-width:860px">${A.filter(a=>a[1].length).map(([t,r])=>`<section class="sec"><h3 class="h">${t}</h3><ul class="rows">${r.map(crRow).join('')}</ul></section>`).join('')||'<p class="s" style="margin-bottom:24px">No credits left to use.</p>'}${U.length?`<section class="sec"><h3 class="h">Used</h3><ul class="rows">${U.map(i=>`<li><div class="s">${E(i.title)}${i.card?`, ${E(i.card)}`:''}</div><button class="btn" data-redo="${E(i.id)}" aria-label="Put ${E(i.title)} back">Put back</button></li>`).join('')}</ul></section>`:''}</div>`},
balances(){const P=progs(),p=P.find(x=>x.id===sel.balances)||P.find(x=>x.balance>0)||P[0];if(!p)return'<div class="empty">No programs saved yet.</div>';sel.balances=p.id;
 const o=!unread(p)&&stale(p),h=H(p.id),dl=[['Belongs to',p.owner],['Status',p.tier],['Expiration',D(p.expires)?fd(p.expires):p.expiryText],['Checked',fd(p.checked)||'Never'],['From',src[p.source]],['Note',p.note]].filter(x=>x[1]);
 return`<div class="split"><div class="list" id="list">${G.map(([k,t])=>{const r=P.filter(x=>x.group===k);return r.length?`<h3 style="--k:var(--${k})"><i></i>${t}</h3>${r.map(x=>`<button class="row" data-sel="${E(x.id)}" aria-pressed="${x.id===p.id}"><span class="a who"><span>${E(x.name)}</span>${own(x)}</span><span class="v n">${unread(x)?'':num(x.balance)}</span><span class="u">${E(state(x))}</span></button>`).join('')}`:''}).join('')}</div>
 <div class="det" id="det"><h2>${E(whose(p))}</h2><div class="num n">${num(p.balance)}</div><p class="s">${E(unread(p)?state(p):change(p))}</p>${o?`<p class="warn" style="margin-top:6px">This balance is old. ${E(p.failed||'It has not been checked lately')}.</p>`:''}
 <div class="acts"><button class="btn p" data-edit="${E(p.id)}">Edit balance</button>${url(p.url)?`<a class="btn" href="${E(p.url)}" target="_blank" rel="noopener">Open website</a>`:''}</div>
 <div id="plot"><svg role="img" aria-label="${E(whose(p))} balance over time"></svg><div id="tip" hidden></div></div>
 <dl>${dl.map(([a,b])=>`<div><dt>${a}</dt><dd>${E(b)}</dd></div>`).join('')}</dl>
 <h3 class="h">Past readings</h3><ul class="rows">${[...h].reverse().map(x=>`<li><div>${E(fd(x.d))}<span class="s">, ${E(src[x.s]||'')}</span></div><span class="r n">${num(x.b)}</span></li>`).join('')||none('None yet')}</ul></div></div>`},
cards(){const C=cards(),Z=past(),c=[...C,...Z].find(x=>x.id===sel.cards)||C[0];if(!c)return'<div class="empty">No cards saved yet.</div>';sel.cards=c.id;
 const row=x=>`<button class="row cd2" data-sel="${E(x.id)}" aria-pressed="${x.id===c.id}">${chip(x)}<span class="a">${E(x.name)}</span><span class="v n">${x.closed?'':feeT(x)}</span><span class="u">${E(x.closed?x.closed+(x.closedOn?' '+fd(x.closedOn):''):x.nf?'Next fee '+fd(x.nf):x.issuer)}</span></button>`;
 const A=C.filter(x=>x.fee),B=C.filter(x=>!x.fee),tot=A.reduce((a,x)=>a+x.fee,0);
 const dl=[['Issuer',c.issuer],['Annual fee',c.closed?null:feeT(c)],['Next fee',c.nf&&`${fd(c.nf)}, in ${left(days(c.nf))}`],['Earns',c.earns],['Opened',fd(c.opened)],['Status',c.closed&&c.closed+(c.closedOn?' '+fd(c.closedOn):'')],['Welcome bonus',c.bonus]].filter(x=>x[1]);
 return`<div class="split"><div class="list" id="list">${[[`Annual fee, $${num(tot)} a year`,A],['No annual fee',B],['Past cards',Z]].map(([t,r])=>r.length?`<h3>${t}</h3>${r.map(row).join('')}`:'').join('')}</div>
 <div class="det" id="det">${chip(c,1)}${c.conflict?`<p class="warn" style="margin-bottom:14px">To check: ${E(c.conflict)}.</p>`:''}<dl>${dl.map(([a,b])=>`<div><dt>${a}</dt><dd>${E(b)}</dd></div>`).join('')}</dl>
 ${(c.perks||[]).length?`<h3 class="h">Perks</h3><ul class="dots">${c.perks.map(x=>`<li style="padding-block:3px">${E(x)}</li>`).join('')}</ul>`:''}${!c.closed&&!c.confirmed?'<p class="s" style="margin-top:20px">Fee and perks come from your May tracker and YNAB notes. You have not confirmed them yet.</p>':''}</div></div>`},
discover(){const v=discover({E,num,fd,days,url,chip,cards:S.cards,selected:sel.discover});if(v.id)sel.discover=v.id;return v.html}};
function results(q){const m=(...a)=>a.some(x=>String(x??'').toLowerCase().includes(q)),X=[];
 for(const t of trips()){if(m(t.title,t.reason,t.travelers))X.push(['trips','',t.title,range(t)]);for(const l of t.legs||[])if(m(l.title,l.carrier,l.address,l.from,l.to,...(l.codes||[]).map(c=>c.code)))X.push(['trips','',l.title,[wd(l.date),l.time,(l.codes||[]).map(c=>c.code).join(', ')].filter(Boolean).join(', ')])}
 for(const x of credits())if(m(x.t,x.c,x.n,...x.g))X.push(['credits','',x.t,[x.c,x.d&&'use by '+wd(x.d)].filter(Boolean).join(', ')]);
 for(const p of progs())if(m(whose(p),p.tier,p.note))X.push(['balances',p.id,whose(p),num(p.balance)]);
 for(const c of [...cards(),...past()])if(m(c.name,c.issuer,c.earns,...(c.perks||[])))X.push(['cards',c.id,c.name,c.closed||feeT(c)]);
 for(const o of searchOffers(q))X.push(['discover',o.id,o.name,[o.issuer,o.biz?'business card offer':'card offer'].join(', ')]);
 return`<div class="pad" style="max-width:760px"><ul class="rows">${X.map(x=>`<li><button class="go" data-go="${x[0]}" data-id="${E(x[1])}"><b>${E(x[2])}</b><div class="s">${E(x[3])}</div></button><span class="s">${V[x[0]][0]}</span></li>`).join('')||none('Nothing matches. Try a city, a card or a confirmation number.')}</ul></div>`}

const ready=()=>Object.values(S).every(Boolean);
function render(top){const q=$('q').value.trim().toLowerCase(),U=ready()?urgent().length:0;
 $('nav').innerHTML=Object.entries(V).map(([k,[t,p]])=>{const n=!ready()?'':k==='trips'?trips().length||'':k==='credits'?U||'':'';return`<button data-go="${k}"${k===view&&!q?' aria-current="page"':''}>${ic(p)}${t}${n?`<span class="c${k==='credits'?' hot':''}" aria-label="${n} ${k==='credits'?'ending soon':'coming up'}">${n}</span>`:''}</button>`}).join('');
 $('title').textContent=q?'Search':V[view][0];$('backt').textContent=V[view][0];
 document.body.className=(view==='home'||q?'home':'')+(pushed&&!q?' pushed':'');
 if(!ready())return;
 const P=S.programs.filter(p=>!unread(p)),o=P.filter(stale).length,l=P.map(p=>p.checked||'').sort().at(-1);
 $('stat').textContent=P.length?`${P.length-o} of ${P.length} balances up to date. Last checked ${fd(l)}.`:'';
 const a=document.activeElement,inList=a?.closest?.('#list'),ls=$('list')?.scrollTop||0,ds=top?0:$('det')?.scrollTop||0,vs=top?0:$('view').scrollTop;
 $('view').innerHTML=q?results(q):R[view]();
 if($('list'))$('list').scrollTop=ls;if($('det'))$('det').scrollTop=ds;$('view').scrollTop=vs;
 if(inList)$('list')?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 if(!q&&view==='balances'){ro.disconnect();ro.observe($('plot'));chart()}
}
function go(v,id,push=!!id){if(!V[v])v='home';$('q').value='';view=v;pushed=push;if(id&&v in sel)sel[v]=id;if(v==='discover'){if(id)reveal(id);offers()}const h='#'+v+(pushed?'-'+sel[v]:'');if(location.hash!==h)try{location.hash=h}catch{}render(true)}
function route(){if(!location.hash)return;const m=/^#([a-z]+)(?:-(.+))?$/.exec(location.hash);if(!m||!V[m[1]])return;let id=m[2]||'';if(m[1]===view&&!!id===pushed&&(!id||sel[view]===id))return;view=m[1];pushed=!!id&&view in sel;if(pushed)sel[view]=id;if(view==='discover'){if(id)reveal(id);offers()}$('q').value='';render(true)}
/* card offers are public and load on their own, apart from the private data */
async function offers(){if(await loadOffers()){if(pushed&&sel.discover)reveal(sel.discover);if(view==='discover'||$('q').value)render()}}
addEventListener('hashchange',route);

/* chart */
let pts=[];
function chart(){const el=$('plot');if(!el)return;const h=H(sel.balances),s=el.querySelector('svg'),w=s.clientWidth,ht=210;pts=[];if(!w)return;s.setAttribute('viewBox',`0 0 ${w} ${ht}`);
 if(h.length<2){el.hidden=true;return}
 const mx=Math.max(...h.map(x=>x.b)),st=10**Math.floor(Math.log10(mx||1)),top=mx?[1,2,2.5,5,10].map(k=>k*st).find(k=>k>=mx):10;
 const L=58,Rr=w-14,T=12,B=ht-28,a=+D(h[0].d),z=+D(h.at(-1).d),x=d=>z===a?(L+Rr)/2:L+(+D(d)-a)/(z-a)*(Rr-L),y=b=>B-b/top*(B-T);
 pts=h.map(q=>({x:x(q.d),y:y(q.b),q}));
 s.innerHTML=[0,top/2,top].map(t=>`<line x1="${L}" x2="${Rr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${L-9}" y="${y(t)+4}" text-anchor="end">${num(t)}</text>`).join('')+`<polyline points="${pts.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="var(--act)" stroke-width="2" stroke-linejoin="round"/>`+pts.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--act)" stroke="var(--bg)" stroke-width="2"/>`).join('')+`<text x="${L}" y="${ht-6}">${E(fd(h[0].d))}</text><text x="${Rr}" y="${ht-6}" text-anchor="end">${E(fd(h.at(-1).d))}</text>`}
const ro=new ResizeObserver(chart);
$('view').addEventListener('pointermove',e=>{const el=e.target.closest('#plot'),t=$('tip');if(!t)return;if(!el||!pts.length){t.hidden=true;return}const r=el.getBoundingClientRect(),mx=e.clientX-r.left,p=pts.reduce((a,b)=>Math.abs(b.x-mx)<Math.abs(a.x-mx)?b:a);t.textContent=`${fd(p.q.d)}: ${num(p.q.b)}`;t.hidden=false;t.style.left=Math.max(0,Math.min(r.width-t.offsetWidth,p.x-t.offsetWidth/2))+'px';t.style.top=(p.y>50?p.y-38:p.y+12)+'px'});
$('view').addEventListener('pointerleave',()=>{const t=$('tip');if(t)t.hidden=true});

/* editing */
function toast(t,u){clearTimeout(tm);undo=u;$('tt').textContent=t;$('undo').hidden=!u;$('toast').hidden=false;tm=setTimeout(()=>$('toast').hidden=true,9000)}
const strip=({id,...r})=>r;
function sheet(e,v){const p=e.k==='bal'&&S.programs.find(x=>x.id===e.id),l=e.k==='leg'&&S.trips.find(x=>x.id===e.id)?.legs?.[e.i];if(!p&&!l)return;ed=e;$('exl').hidden=!p;
 $('dt').textContent=p?whose(p):l.title;$('dp').textContent=p?'This replaces the balance shown and adds today to its history.':'It shows on this trip, ready to copy.';$('bl').textContent=p?'Balance':'Confirmation number';
 $('bal').inputMode=p?'numeric':'text';$('bal').value=v?.b??'';$('exd').value=v?.e??(p&&D(p.expires)?p.expires:'');$('err').textContent='';$('dlg').showModal();$('bal').focus()}
async function mark(id,done){const r='items/'+id;try{await db.doc(r).update({done});toast(done?'Marked used':'Put back',()=>db.doc(r).update({done:!done}))}catch{toast("That didn't save. Try again.")}}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied '+t)}catch{toast("Copying didn't work. Select the number and press Command C.")}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)go(d.go,d.id);else if(d.sel)go(view,d.sel);else if(filterOffers(d)){pushed=false;sel.discover=null;render(true);document.querySelector(d.offers?`[data-offers="${d.offers}"]`:`[data-offerbiz="${d.offerbiz}"]`)?.focus({preventScroll:true})}else if(d.edit)sheet({k:'bal',id:d.edit});else if(d.share)shareTrip(d.share);else if(d.trip)sheet({k:'leg',id:d.trip,i:+d.leg});else if(d.copy)copy(d.copy);else if(d.done)mark(d.done,true);else if(d.redo)mark(d.redo,false)});
$('back').onclick=()=>go(view);$('q').addEventListener('input',()=>render(true));
$('cancel').onclick=()=>$('dlg').close();$('dlg').addEventListener('close',()=>{ed=null});
$('undo').onclick=async()=>{const u=undo;$('toast').hidden=true;try{await u?.()}catch{toast("Undo didn't work. Enter the old value again.")}};
$('f').addEventListener('submit',async e=>{e.preventDefault();const bad=t=>$('err').textContent=t;if(!db)return bad("Saving isn't available right now. Check your connection and try again.");
 const x=ed;try{
 if(x.k==='leg'){const v=$('bal').value.trim();if(!v||v.length>40)return bad('Enter the confirmation number.');const t=S.trips.find(t=>t.id===x.id),old=t.legs,legs=old.map((l,i)=>i===x.i?{...l,codes:[...(l.codes||[]),{label:'Confirmation number',code:v}],missing:null}:l);
  await db.doc('trips/'+x.id).update({legs});$('dlg').close();toast('Confirmation number saved',()=>db.doc('trips/'+x.id).update({legs:old}));return}
 const raw=$('bal').value.replace(/[,\s]/g,'');if(!/^\d{1,10}$/.test(raw))return bad('Enter the balance as a whole number.');
 const id=x.id,p=S.programs.find(p=>p.id===id),d=today(),hid=id+'_'+d,ph=S.history.find(h=>h.id===hid),b=+raw;
 await db.doc('history/'+hid).set({p:id,d,b,s:'hand'});await db.doc('programs/'+id).set({...strip(p),balance:b,checked:d,source:'hand',failed:null,expires:$('exd').value||null});$('dlg').close();
 toast(whose(p)+' saved',async()=>{await db.doc('programs/'+id).set(strip(p));ph?await db.doc('history/'+hid).set(strip(ph)):await db.doc('history/'+hid).delete()})}
 catch{bad("That didn't save. Check your connection and try again.")}});

/* share a trip as a picture. It is made as soon as the window opens, because a phone only opens its share menu right after a tap */
let pic=null,turn=0;
const canShare=f=>{try{return!!navigator.canShare?.({files:[f]})}catch{return false}},touch=matchMedia('(pointer:coarse)').matches;
function shareTrip(id){const t=S.trips.find(x=>x.id===id);if(!t)return;$('sht').textContent=`Share ${t.title}`;$('shc').checked=true;$('sh').dataset.id=id;$('shw').hidden=!(t.legs||[]).some(l=>(l.codes||[]).length);$('sh').showModal();drawPic()}
async function drawPic(){const n=++turn,t=S.trips.find(x=>x.id===$('sh').dataset.id),B=['shs','shy','shd'].map($);pic=null;B.forEach(b=>b.disabled=true);$('she').textContent='';$('shy').textContent='Copy picture';
 try{const p=await tripPicture(t,$('shc').checked,{range,long,wd,spot,plane:PLANE});if(n!==turn)return;pic=p.file;p.canvas.setAttribute('role','img');p.canvas.setAttribute('aria-label',`Picture of the ${t.title} trip`);$('shp').replaceChildren(p.canvas);
  $('shs').hidden=!(touch&&canShare(pic));$('shy').hidden=touch||!window.ClipboardItem;B.forEach(b=>b.disabled=false);$('shd').classList.toggle('p',$('shs').hidden)}
 catch{if(n===turn){$('shp').replaceChildren();$('she').textContent="The picture couldn't be made. Close this and try again."}}}
$('shc').onchange=drawPic;$('shx').onclick=()=>$('sh').close();$('sh').addEventListener('close',()=>{turn++;pic=null;$('shp').replaceChildren()});
$('shs').onclick=async()=>{try{await navigator.share({files:[pic]});$('sh').close()}catch(e){if(e.name!=='AbortError')$('she').textContent="The share menu didn't open. Save the picture instead."}};
$('shy').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':pic})]);$('shy').textContent='Copied'}catch{$('she').textContent="Copying didn't work. Save the picture instead."}};
$('shd').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(pic);a.download=pic.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};

/* keyboard */
document.addEventListener('keydown',e=>{if(!db||document.querySelector('dialog[open]'))return;const cmd=e.metaKey||e.ctrlKey,ty=e.target===$('q');
 if(cmd&&/^[fk]$/i.test(e.key)||e.key==='/'&&!ty&&!cmd){e.preventDefault();$('q').focus();$('q').select();return}
 if(e.key==='Escape'){if($('q').value){$('q').value='';render(true)}else if(pushed&&innerWidth<=760)go(view);if(ty)$('q').blur();return}
 if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!ty&&$('list')&&innerWidth>760&&!cmd){e.preventDefault();const r=[...$('list').querySelectorAll('.row')],i=r.findIndex(x=>x.ariaPressed==='true'),n=r[Math.max(0,Math.min(r.length-1,i+(e.key==='ArrowDown'?1:-1)))];if(n){n.focus();go(view,n.dataset.sel);$('list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}}});

/* a batch of changes, used by the weekly check: {"programs": {"chase": {"balance": 1}}}. Fields are merged, and null removes an entry */
async function applyUpdate(text){let u;try{u=JSON.parse(text)}catch{throw Error("That isn't a valid update.")}
 const plain=o=>o&&typeof o==='object'&&!Array.isArray(o);if(!plain(u)||!Object.keys(u).length)throw Error("That isn't a valid update.");
 for(const [c,rows] of Object.entries(u)){if(!(c in S)||!plain(rows))throw Error('Unknown section: '+c);for(const [id,d] of Object.entries(rows))if(!/^[\w-]{1,80}$/.test(id)||d!==null&&!plain(d))throw Error('Problem with '+c+' '+id)}
 const all=[];for(const [c,rows] of Object.entries(u))for(const [id,d] of Object.entries(rows)){const r=db.doc(c+'/'+id),old=(S[c]||[]).find(x=>x.id===id);all.push(d===null?r.delete():r.set({...(old?strip(old):{}),...d}))}
 await Promise.all(all);return all.length}
$('more').onclick=()=>{$('ue').textContent='';$('ut').value='';$('acct').showModal()};
$('uc').onclick=()=>$('acct').close();
$('uf').addEventListener('submit',async e=>{e.preventDefault();const b=$('us');b.disabled=true;$('ue').textContent='';try{const n=await applyUpdate($('ut').value);$('acct').close();toast(n===1?'1 change saved':n+' changes saved')}catch(x){$('ue').textContent=x.code?"That didn't save. Check your connection and try again.":x.message}b.disabled=false});

/* start */
let store=null,stops=[];
const fail=t=>{const l=$('load');if(l)l.textContent=t};
function signedIn(yes){stops.forEach(f=>f?.());stops=[];document.documentElement.classList.toggle('out',!yes);$('boot').hidden=true;
 for(const c in S)S[c]=null;db=null;$('view').innerHTML='<div class="empty" id="load">Loading your trips and balances…</div>';
 if(!yes){document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('stat').textContent='';$('login').hidden=false;$('em').focus();return}
 $('login').hidden=true;$('pw').value='';db=store.open();
 for(const c of Object.keys(S))stops.push(db.collection(c).onSnapshot(s=>{S[c]=s.docs.map(d=>({...d.data(),id:d.id}));render()},e=>fail(e?.code==='permission-denied'?"This login can't open the data. Sign out and use the owner's login.":"Your balances couldn't load. Reopen the app to try again.")));
 render();offers()}
$('login').addEventListener('submit',async e=>{e.preventDefault();const b=$('go');b.disabled=true;$('le').textContent='';
 try{await store.signIn($('em').value.trim(),$('pw').value)}catch(x){$('le').textContent=x.code==='auth/network-request-failed'?'No connection. Try again when you are online.':x.code==='auth/too-many-requests'?'Too many tries. Wait a few minutes and try again.':"That email and password didn't match."}b.disabled=false});
$('so').onclick=async()=>{$('acct').close();await store.signOut().catch(()=>{});location.reload()};
$('sample').hidden=$('so').hidden=!sample;$('so').hidden=sample;
route();
connect().then(s=>{store=s;s.watch(signedIn)},()=>{$('boot').textContent="The app couldn't start. Check your connection and reopen it."});
addEventListener('visibilitychange',()=>{if(!document.hidden&&db&&!document.querySelector('dialog[open]')&&document.activeElement!==$('q')){render();offers()}});
/* app versions: the service worker keeps the app's files, so a new version is only on screen after a reload */
const SW=navigator.serviceWorker;let newer=false;
if(SW&&isSecureContext){let had=!!SW.controller;SW.addEventListener('controllerchange',()=>{newer=had;had=true});SW.register('sw.js').catch(()=>{})}
const reopen=()=>{try{sessionStorage.setItem('updated','1')}catch{}location.reload()};
$('fresh').onclick=async()=>{const b=$('fresh');if(newer)return reopen();b.disabled=true;
 try{const r=await SW?.getRegistration();if(!r)return reopen();
  await r.update();const w=r.installing||r.waiting;
  if(w)await new Promise((ok,no)=>{const t=setTimeout(no,30000),f=()=>{if(w.state==='activated'){clearTimeout(t);ok()}else if(w.state==='redundant'){clearTimeout(t);no()}};w.addEventListener('statechange',f);f()});
  if(w||newer)return reopen();
  toast('You have the latest version.')}
 catch{toast(navigator.onLine?"The new version couldn't load. Try again in a minute.":'No connection. Try again when you are online.')}
 b.disabled=false};
try{if(sessionStorage.getItem('updated')){sessionStorage.removeItem('updated');toast('The app is now on the latest version.')}}catch{}
