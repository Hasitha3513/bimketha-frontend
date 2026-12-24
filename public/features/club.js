// Storefront additions. The shared editor supplies content, visibility and demo rules.
const Club=(()=>{
 const c=site.club,D=ClubData,F=k=>c[k]&&!(k==='designer'&&!site.gifts),keys=()=>Object.keys(D.labels).filter(F)
 const L=k=>tr(D.labels[k]),s=(...a)=>t(...a),lx=(...a)=>s(...a),day=(add=0)=>new Date(Date.now()+19800000+add*86400000).toISOString().slice(0,10)
 const msg=()=>s('Preview only','පෙරදසුන පමණි','முன்னோட்டம் மட்டும்'),wait=()=>s('Loading…','පූරණය වෙමින්…','ஏற்றுகிறது…'),save=()=>s('Save','සුරකින්න','சேமி'),next=()=>s('Next','ඊළඟ','அடுத்து')
 const paths={
  discover:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  assistant:'M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4ZM19 1v7m-3.5-3.5h7',
  play:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 0v20M2 12h20M5 5l14 14M5 19 19 5',
  passport:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3h3m0-4v1m-7 4v2h3',
  kitchen:'M12 6C8 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 2v14',
  plans:'M4 10a8 8 0 0 1 14-4l2 2M20 3v5h-5m5 6a8 8 0 0 1-14 4l-2-2m0 5v-5h5',
  delivery:'M3 5h12v12H8m-4 0H2V5m13 4h4l3 4v4h-2m-4 0h-1M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  community:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-1a8 6 0 0 1 16 0v1M18 4c4 1 4 6 0 7m1 3q4 1 4 6',
  seasons:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
  mobile:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 17h2',
  mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2m-7 7v4m-3 0h6',
  share:'M4 12l15-8-4 16-4-6-7-2Zm7 2 8-10'}
 const art=k=>k==='designer'?giftArt:paths[k]?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`:icon(k)
 const name=()=>s('Explore','ගවේෂණය','ஆராய்க'),aName=()=>s('Ask Bim','බිම්ගෙන් අහන්න','பிம்மிடம் கேள்')
 const action=(label,js,style='ccBtn')=>b(label,'Club.'+js,style)
 const link=(k,text='',cls='ccBtn')=>F(k)?action(art(k)+(text||L(k))+Member.badge(k),"open('"+k+"')",cls):''
 const line=(title,body)=>`<div class="ccLine"><span>${title}</span><b>${body}</b></div>`
 const opts=(items,sel)=>items.map(([id,label])=>`<option value="${esc(id)}" ${String(id)===String(sel)?'selected':''}>${label}</option>`).join('')
 const bagBtn=()=>b(icon('bag')+N()[7],'cart()','ccBtn')
 const getURL=(what,more={})=>location.origin+'/?'+new URLSearchParams({discover:what,...more})
 function openBox(title,body,wide=false){
  const activeField=isPreview?window.parent.document.activeElement:null
  show(title,`<div class="ccStack">${body}</div>`,wide?'big ccBox':'ccBox')
  dlg.querySelector('.dhead h3').insertAdjacentHTML('afterend',action(art('discover')+name(),'home()','ccBack'))
  Customer.clubBack()
  if(activeField?.matches('input,select,textarea,button'))activeField.focus({preventScroll:true})
 }
 const api=async(path,obj)=>{
  if(isPreview&&obj)throw Error(msg())
  return window.BimLocal.community(path,obj)
 }
 const metric=event=>{if(c.analytics&&!isPreview)api('event',{event}).catch(()=>{})}
 const items=()=>site.order.filter(i=>P[SiteModel.idx(i)]&&!P[SiteModel.idx(i)].hidden)
 const id=i=>SiteModel.idx(i),prod=i=>P[id(i)],key=i=>site.order.find(x=>id(x)===+i)
 const list=(sel)=>opts(items().map(i=>[i,tr(prod(i).name)]),sel)
 const moneyOf=(ids)=>ids.reduce((sum,i)=>sum+prod(i).price,0)
 function entry(i,plus=true){
  const p=prod(i)
  return `<div class="ccEntry"><button onclick="detail(${id(i)})"><img src="${p.img}" alt=""><span>${tr(p.name)}<small>${esc(p.size)} · ${money(Flash.unit(id(i)))}</small></span></button>${plus?b(icon('plus'),'add('+id(i)+');Club.flash(this)','ccAdd',addText()):''}</div>`
 }
 function flash(el){el.innerHTML=icon('check');setTimeout(()=>el.innerHTML=icon('plus'),1100)}
 function addList(ids){for(const i of ids)if(items().includes(i))add(id(i));cart()}
 const viewNames=()=>({assistant:aName(),designer:giftTitle(),play:s('Spin & win','වාසනාව බලන්න','சுழற்றி வெல்லுங்கள்'),kitchen:s('Cook with us','අපි උයමු','சமைப்போம்'),plans:s('Refill my pantry','නැවත මිලදී ගන්න','மீண்டும் வாங்க')})
 const label=k=>viewNames()[k]||L(k)
 const activeRecipe=()=>c.recipes.findIndex(r=>r.on)
 const picture=(r)=>r?.img?`<img src="${artSrc(r.img)}" alt="">`:`<span class="ccDish" style="--dish:${(r?.art||0)*50}%"></span>`
 function panelArt(k){
  if(k==='kitchen')return picture(c.recipes[activeRecipe()])
  const images={designer:site.basketPhoto,plans:'media/family.webp',assistant:'media/mood0.webp',play:'media/giftpack.webp',passport:'media/scene0.webp',delivery:'media/valley.webp',community:'media/mood3.webp',seasons:'media/moon.webp',mobile:'media/mood2.webp'}
  return `<img loading="lazy" alt="" src="${artSrc(images[k])}">`
 }
 function tiles(ks){
  return ks.map(k=>action(art(k)+L(k)+Member.badge(k),"open('"+k+"')",'ccTile')).join('')
 }
 function home(){
  openBox(esc(site.brand),`<div class="ccLead">${s('What would you like to do?','ඔබ කරන්න කැමති මොකක්ද?','என்ன செய்ய விரும்புகிறீர்கள்?')}</div><div class="ccTiles">${tiles(keys())}</div><div class="ccRow">${b(N()[1],'shop()','primary')}${available().length?b(badgeTag+offerLabel(),'offerShow()','ccBtn'):''}${bagBtn()}</div>`,true)
  dlg.querySelector('.ccBack').remove()
 }
 function open(k,i){
  if(!F(k))return home()
  const op={assistant,designer:()=>openGift(),play,passport,kitchen,plans,delivery,community,seasons,mobile}
  if(!Object.hasOwn(op,k))return home()
  if(k==='community'||k==='plans'||k==='passport')op[k](i)
  else op[k]()
 }
 let installEvent,seasonTimer,activeSeason,experiment
 function drawExtra(){
  document.querySelectorAll('.ccExtra').forEach(n=>n.remove())
  if(!keys().length){decorate();return}
  const head=$('header')
  head.querySelector('nav')?.insertAdjacentHTML('beforeend',action(art('discover')+name(),'home()','ccExtra ccExplore'))
  head.querySelector('#shopping')?.insertAdjacentHTML('afterbegin',action(name(),'home()','ccExtra'))
  document.querySelector('.rtitle .rcta')?.insertAdjacentHTML('afterend',link('assistant',aName(),'ccExtra ccAsk'))
  const block=document.createElement('section')
  block.className='ccExtra ccExploreSection';block.id='discoverSection'
  let ms=[...new Set(c.modules)].filter(k=>keys().includes(k))
  const coll=ms.map(k=>action(panelArt(k)+Member.badge(k)+`<span class="ccCap"><span>${art(k)} ${L(k)}</span><strong>${label(k)}</strong></span>`,"open('"+k+"')",'ccCover')).join('')
  block.innerHTML=`<div class="ccIn"><div class="ccIntro"><h2>${s('Explore','හඳුනාගන්න','ஆராய்க')} <em>${esc(site.brand)}</em></h2>${action(art('discover')+s('All experiences','සියලු අංග','அனைத்தும்'),'home()','ccBtn')}</div>
  ${c.showcase&&coll?'<div class="ccCovers">'+coll+'</div>':''}<div class="ccLinks">${keys().filter(k=>!c.showcase||!ms.includes(k)).map(k=>link(k)).join('')}</div></div>`
  $('store').prepend(block)
  if(F('mobile')){
   document.body.insertAdjacentHTML('beforeend',`<nav class="ccExtra ccDock" aria-label="${name()}">${b(icon('bag')+N()[1],'shop()')}${link('designer',s('Gifts','තෑගි','பரிசு'))}${action(art('discover')+name(),'home()','ccDockHub')}${link('assistant',s('Ask','අහන්න','கேள்'))}${b(icon('user')+s('Me','මම','நான்'),'account()')}</nav>`)
  }
  const footerLinks=$('foot').querySelector('.footerExplore')||$('foot').querySelector('.footerShop')
  footerLinks?.insertAdjacentHTML('beforeend',action(s('All experiences','සියලු අංග','அனைத்தும்'),'home()','ccExtra'))
  if(c.test&&c.alt[0]){
   experiment=get('test:'+c.alt[0],Math.random()<.5?'A':'B');set('test:'+c.alt[0],experiment)
   const el=document.querySelector('.rtitle .rcta')
   if(el){if(experiment==='B')el.innerHTML=tr(c.alt)
    el.addEventListener('click',()=>metric('click'+experiment))}
  }
  decorate()
 }
 const zone=SeasonCalendar
 const clockOffset=Number.isFinite(SiteModel.live.serverTime)?SiteModel.live.serverTime-Date.now():0
 const now=()=>Date.now()+clockOffset
 // Only the isolated editor iframe can see a simulated date.
 const previewDate=()=>isPreview&&zone.validDate(params.get('seasonDate'))?params.get('seasonDate'):''
 const dateHere=()=>previewDate()||zone.today(now())
 const current=()=>F('seasons')?zone.resolve(c.calendar,dateHere()):null
 const motionOK=()=>site.motion&&c.previewMotion&&!paused&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const effects=()=>motionOK()&&(isPreview||get('seasonEffects',true))
 function decorate(){
  const host=$('landing')||$('hero')
  activeSeason=current()?.type||'classic'
  document.body.dataset.season=activeSeason
  host?.querySelectorAll('.bkWeather').forEach(x=>x.remove())
  const eye=document.querySelector('.rtitle .rkicker span')
  if(eye&&JSON.stringify(site.eyebrow)===JSON.stringify(SiteModel.base().eyebrow)){
   eye.textContent=SeasonArt.copy[activeSeason]?.[lang]||site.eyebrow[lang]||site.eyebrow[0]
  }
  if(activeSeason==='classic'){document.body.style.removeProperty('--festival');return}
  document.body.style.setProperty('--festival',SeasonArt.palette[activeSeason])
  if(host&&effects())host.insertAdjacentHTML('beforeend',SeasonArt.markup(activeSeason,c.motion))
 }
 function watchDate(){
  clearTimeout(seasonTimer)
  if(!F('seasons')||previewDate())return
  const tick=()=>{
   const dialog=!!$('seasonNow')&&dlg.open
   decorate()
   if(dialog)seasons()
   watchDate()
  }
  seasonTimer=setTimeout(tick,zone.untilMidnight(now())+25)
 }
 function seasons(){
  const event=current(),key=event?.type||'classic',date=d=>zone.format(d,lang)
  const range=event?date(event.start)+(event.start===event.end?'':' – '+date(event.end)):date(dateHere())
  const visible=effects(),on=isPreview||get('seasonEffects',true)
  openBox(L('seasons'),`<div id="seasonNow" class="seasonView">
   <b>${tr(D.themes[key])}</b><span>${range}</span>${visible?SeasonArt.markup(key,c.motion):''}</div>
   <p>${s('The theme changes automatically at midnight in Sri Lanka.','ශ්‍රී ලංකාවේ දිනය වෙනස් වන විට තේමාව ස්වයංක්‍රීයව මාරු වේ.','இலங்கை நேரப்படி நள்ளிரவில் தோற்றம் தானாக மாறும்.')}</p>
   ${!isPreview&&c.previewMotion&&site.motion?`<button class="seasonToggle" role="switch" aria-checked="${on}" onclick="Club.effectsToggle(this)">${s('Seasonal animations','උත්සව සජීවීකරණ','பருவ அசைவூட்டங்கள்')}<span class="cuSwitch"></span></button>`:''}
   ${on&&c.previewMotion&&site.motion&&!motionOK()?'<small>'+s('Motion is paused by your display preferences.','ඔබේ තිර මනාප අනුව චලන නවතා ඇත.','உங்கள் திரை விருப்பங்களின்படி அசைவுகள் இடைநிறுத்தப்பட்டுள்ளன.')+'</small>':''}
   ${action(s('View homepage','මුල් පිටුව බලන්න','முகப்பைப் பார்'),'seasonHome()','primary')}`)
 }
 function effectsToggle(){
  if(isPreview)return
  set('seasonEffects',!get('seasonEffects',true));decorate();seasons()
  dlg.querySelector('.seasonToggle')?.focus({preventScroll:true})
 }
 function seasonHome(){shut();window.scrollTo({top:0,behavior:paused?'instant':'smooth'})}
 function syncSeason(){
  if(!F('seasons'))return
  if(activeSeason!==(current()?.type||'classic')||!!document.querySelector('#hero .bkWeather')!==(effects()&&activeSeason!=='classic'))decorate()
  if($('seasonNow')&&dlg.open)seasons()
  watchDate()
 }
 function detailLinks(i){
  const j=key(i);if(j===undefined)return ''
  return '<div class="ccRow">'+['passport','plans','community'].filter(F).map(k=>action(art(k)+L(k)+Member.badge(k),"open('"+k+"',"+j+")")).join('')+'</div>'
 }
 function init(){
  const jump=params.get('discover')
  if(!isPreview){metric('visit');if(experiment)metric('hero'+experiment)}
  if(Member.active()&&F('plans')&&!isPreview&&c.auto)api('plans').then(({plans})=>{if(plans.some(p=>p.ready)&&!dlg.open)toast(s('Refill ready in Subscriptions','ඔබේ එකතුව සූදානම්','மீண்டும் வாங்கத் தயார்'))}).catch(()=>{})
  if(F('seasons')){
   watchDate()
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncSeason()})
   window.addEventListener('pageshow',syncSeason)
   window.addEventListener('storage',e=>{if(e.key==='bim08.seasonEffects')syncSeason()})
   matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',syncSeason)
  }
  if(!F('mobile')){document.querySelector('link[rel=manifest]')?.remove();if(!isPreview&&navigator.serviceWorker?.controller)navigator.serviceWorker.controller.postMessage({mode:'clear'})}
  if(F('mobile')&&!isPreview&&window===top){
   window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
   if('serviceWorker' in navigator)navigator.serviceWorker.register('/bk-sw.js').then(async reg=>{
    const worker=(await navigator.serviceWorker.ready).active
    if(worker)worker.postMessage({mode:c.offline?'save':'clear',brand:site.brand,lang,items:items().map(i=>({title:prod(i).name,price:prod(i).price,size:prod(i).size,img:prod(i).img}))})
   }).catch(()=>{})
  }
  if(jump){
   const target=params.get('item')
   if(jump==='security'||jump==='devices'||jump==='profile'){
    const go=()=>Account.open(jump)
    if(!Member.block('account',go))go()
    return
   }
   if(['orders','addresses','collection','preferences','rewards','wishlist'].includes(jump))return Customer.open(jump)
   if(jump==='account')return account()
   if(jump==='saved')return saved()
   if(jump==='checkout')return checkout()
   if(jump==='gift'&&F('designer'))return restoreLink()
   if(jump==='recipe'&&F('kitchen')&&c.recipes[+target]?.on)return recipe(+target)
   if(jump==='greeting'&&F('designer'))return greeting()
   if(jump==='passport'&&F('passport')&&params.has('batch'))return look(params.get('batch'))
   if(jump==='product'&&items().includes(+target))return detail(id(+target))
   if(jump==='offers'&&available().length)return offerShow()
   open(jump,target!==null&&items().includes(+target)?+target:undefined)
  }
 }
 function shareUrl(url,title){
  if(navigator.share&&!isPreview)return navigator.share({title,url}).catch(()=>{})
  navigator.clipboard?.writeText(url).then(()=>toast(s('Link copied','සබැඳිය පිටපත් කළා','இணைப்பு நகலெடுக்கப்பட்டது'))).catch(()=>showLink(url))
  if(!navigator.clipboard)showLink(url)
 }
 function showLink(url){openBox(s('Share','බෙදාගන්න','பகிர்'),`<input readonly value="${esc(url)}" onclick="this.select()">${qr(url)}`)}
 function qr(url){
  const q=new QREncoder(-1,0);q.addData(url);q.make()
  let path=''
  for(let y=0;y<q.getModuleCount();y++)for(let x=0;x<q.getModuleCount();x++)if(q.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'
  const dim=q.getModuleCount()+8
  return `<svg class="ccQr" viewBox="0 0 ${dim} ${dim}" role="img" aria-label="QR" shape-rendering="crispEdges"><path d="${path}" fill="#000" stroke="none"/></svg>`
 }

// Classify intent by cosine similarity to trilingual examples. Prices always come from this catalog.
 const corpus={
  gift:'gift birthday hamper present box anniversary wedding for mum dad present hadanna thaggak thaagga thagi amma තෑග්ග තෑගි උපන්දිනය අම්මා තාත්තා සඳහා තෑග්ගක් பரிசு பிறந்தநாள் பெட்டி அம்மா',
  kitchen:'recipe recipes cook make how prepare tea pudding make hadanne uyanna කොහොමද වට්ටෝරු වට්ටෝරුව උයන්න හදන්නේ சமையல் சமைக்க செய்முறை',
  delivery:'delivery track shipping where order parcel status ගෙදර බෙදාහැරීම ඇණවුම කවදා බෙදා வழி விநியோகம் ஆர்டர் எப்போது',
  compare:'compare difference versus vs cheaper සසඳන්න වෙනස වඩා ஒப்பிடு வேறுபாடு',
  shop:'shop buy under budget find show suggest recommend price cost lkr rs products tea ගන්න මිල රු අඩු තේ සොයන්න வாங்க விலை பொருட்கள் தேநீர்'}
 const vec=q=>{let out=new Map();for(const w of q.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean)){
   out.set(w,(out.get(w)||0)+3)
   for(let i=0;i<w.length-2;i++){const g='~'+w.slice(i,i+3);out.set(g,(out.get(g)||0)+1)}
  }return out}
 const norm=v=>Math.sqrt([...v.values()].reduce((a,b)=>a+b*b,0))||1
 const train=Object.entries(corpus).map(([k,a])=>[k,vec(a)])
 function intent(q){
  const v=vec(q),scores=train.map(([k,u])=>[k,[...v].reduce((n,[x,y])=>n+(u.get(x)||0)*y,0)/(norm(v)*norm(u))])
  const result=scores.sort((a,b)=>b[1]-a[1])[0]
  return result[1]>.035?result[0]:'shop'
 }
 let answer=[],lastIntent,recog
 function assistant(){if(Member.block('assistant',()=>assistant()))return;
  lastIntent=null;answer=[]
  const prompts=[s('Gift under Rs. ','රු. ','பரிசு ரூ. ')+c.limit+(lang===1?' අඩුවෙන් තෑග්ගක්':''),s('Compare teas','තේ සසඳන්න','தேநீர் ஒப்பிடு'),s('Mango recipe','අඹ වට්ටෝරුව','மாம்பழம் சமையல்'),s('Track order','ඇණවුම බලන්න','ஆர்டர் நிலை')]
  openBox(art('assistant')+aName(),`<div class="ccBot"><div class="ccLead">${copyOr(c.intro,s('What can I help you find?','ඔබට හොයලා දෙන්න ඕනේ මොනවාද?','நீங்கள் எதைத் தேடுகிறீர்கள்?'))}</div><p>${s('On-device AI for products, budgets, recipes and orders.','භාණ්ඩ, මිල, වට්ටෝරු සහ ඇණවුම් සඳහා උපාංගයේ ක්‍රියා කරන AI සහායක.','பொருட்கள், விலை, சமையல் மற்றும் ஆர்டருக்கான சாதன AI.')}</p></div>
  <div class="ccRow">${prompts.map((p,i)=>[site.gifts,true,F('kitchen'),F('delivery')][i]?action(p,'ask(this.textContent)'):'').join('')}</div>
  <div id="ccReply" aria-live="polite"></div>
  <form class="ccInput" onsubmit="event.preventDefault();Club.ask(this.elements.query.value)"><input name="query" id="ccQuery" autocomplete="off" placeholder="${s('Try “gift under 5000”','රු. 5000ට තෑග්ගක්','ரூ. 5000க்குள் பரிசு')}" maxlength="260" required>${c.voice&&(window.SpeechRecognition||window.webkitSpeechRecognition)?`<button type="button" class="ccBtn" aria-label="${s('Speak','කතා කරන්න','பேசுங்கள்')}" onclick="Club.speak()">${art('mic')}</button>`:''}<button class="primary">${s('Ask','අහන්න','கேள்')}</button></form>`)
 }
 function speak(){if(Member.block('assistant',()=>assistant()))return;
  if(recog)recog.abort()
  recog=new (window.SpeechRecognition||window.webkitSpeechRecognition)()
  recog.lang=['en-LK','si-LK','ta-IN'][lang];recog.onresult=e=>{if($('ccQuery'))ask(e.results[0][0].transcript)}
  recog.onerror=()=>toast(s('Please type your question.','ඔබේ ප්‍රශ්නය ලියන්න.','உங்கள் கேள்வியை எழுதுங்கள்.'));recog.start()
 }
 function ask(q){if(Member.block('assistant',()=>assistant()))return;
  if(!(q=q.trim()))return
  metric('assistant')
  const amt=q.replace(/(\d),(?=\d)/g,'$1').match(/\d+(?:\.\d+)?(?:\s*k\b)?/i)?.[0]
  let type=intent(q)
  if(/gift|hamper|තෑග|පැක්|பரிசு|thagg|birthday/i.test(q))type='gift'
  if(type==='shop'&&amt&&lastIntent==='gift'&&!/tea|coffee|තේ|தேநீர்/.test(q))type='gift'
  const budget=amt?Math.floor(parseFloat(amt)*(/k/i.test(amt)?1000:1)):type==='gift'?c.limit:Infinity
  const prefer=q.toLowerCase().replace(/\bgift\b|\bhamper\b|තෑග්ගක්|பரிசு/g,'')
  const score=i=>[...prod(i).name,...C[prod(i).cat]].join(' ').toLowerCase().split(/\s+/).filter(w=>w.length>=2&&prefer.includes(w)).length
  const allP=items().sort((a,b)=>score(b)-score(a)||Number(b===c.featured)-Number(a===c.featured)),matched=allP.filter(i=>score(i))
  lastIntent=type
  let body=''
  if(type==='kitchen'&&F('kitchen')){
   const idx=c.recipes.map((r,i)=>[i,r.on?r.items.reduce((n,j)=>n+(matched.includes(j)?1:0),0):-1]).sort((a,b)=>b[1]-a[1])[0]?.[0]
   body=c.recipes[idx]?.on?recipeCard(idx):link('kitchen')
  }else if(type==='delivery'&&F('delivery')){
   const o=Member.active()?get('orders',[])[0]:null;body=(o?line(esc(o.id),stages()[o.stage]):'')+link('delivery')
  }else if(type==='gift'&&site.gifts){
   const kind=/hamper|කූඩ|கூடை/i.test(q)?'hamper':'giftpack'
   const quote=ids=>{const sub=moneyOf(ids);return sub+giftRates[kind]+deliveryFee(sub,giftRates.delivery)-(discountFor(sub,ids.length,ids.reduce((q,i)=>{q[id(i)]=(q[id(i)]||0)+1;return q},{}))?.discount||0)}
   const favorites=[c.featured,0,6,2,9,7,3,10]
   const rank=i=>favorites.includes(i)?favorites.indexOf(i):100
   const selection=allP.filter(i=>i!==5||/heritage/i.test(q)).sort((a,b)=>score(b)-score(a)||rank(a)-rank(b))
   // Choose at most three complementary packs, preserving explicit product preferences.
   const top=selection.slice(0,28)
   let best=-1
   function choose(idx,ids){
    if(ids.length){
     const total=quote(ids)
     if(total<=budget){
      const utility=ids.reduce((n,j)=>n+score(j)*50+Math.max(0,8-rank(j)),0)+new Set(ids.map(j=>prod(j).cat)).size*10+total/Math.max(1,budget)
      if(utility>best){answer=ids;best=utility}
     }
    }
    if(ids.length<3)for(let j=idx;j<top.length;j++)choose(j+1,ids.concat(top[j]))
   }
   answer=[]
   choose(0,[])
   if(answer.length)body=line(giftKind(kind)+' · '+s('including delivery','ප්‍රවාහනය සමඟ','விநியோகத்துடன்'),money(quote(answer)))+answer.map(i=>entry(i,false)).join('')+action(giftTitle(),"makeGift('"+kind+"')",'primary')
  }else{
   answer=(matched.length?matched:allP).filter(i=>Flash.unit(id(i))<=budget).slice(0,type==='compare'?2:4)
   if(answer.length)body=answer.map(i=>entry(i)+(type==='compare'?'<p>'+tr(prod(i).desc)+'</p>':'')).join('')+bagBtn()
  }
  $('ccReply').innerHTML='<span class="ccBubble">'+esc(q)+'</span>'+(body||s('Try a different product or a larger budget.','වෙනත් භාණ්ඩයක් හෝ වැඩි මුදලක් යොදා බලන්න.','வேறு பொருள் அல்லது அதிக தொகையை முயலவும்.'))
  $('ccQuery').value='';$('ccReply').scrollIntoView({block:'nearest'})
 }
 function makeGift(kind){if(Member.block('designer',()=>makeGift(kind)))return;gOrder={kind,items:Object.fromEntries(answer.map(i=>[id(i),1])),source:{},recipient:{},pay:0};openGift()}
 function partsHeading(k,values){
  if(!values.some(x=>RecipeBook.parts(x).length))return ''
  return '<h3 class="recipeHeading">'+(k==='ingredients'?s('Ingredients','අවශ්‍ය ද්‍රව්‍ය','தேவையான பொருட்கள்'):s('Method','සාදන ආකාරය','செய்முறை'))+'</h3>'
 }
 function recipeCard(i){
  const r=c.recipes[i]
  return action(picture(r)+`<span><small>${r.time} ${s('min','විනාඩි','நிமி')}</small><b>${esc(RecipeBook.text(r,'name',lang))}</b></span>`,'recipe('+i+')','ccRecipe')
 }
 function kitchen(saved=false){
  if(saved&&Member.block('collect',()=>kitchen(true)))return
  const arr=c.recipes.map((r,i)=>r.on&&(!saved||get('cookbook',[]).includes(i))?recipeCard(i):'').join('')
  openBox(L('kitchen'),`<div class="ccRow">${action(s('All recipes','සියල්ල','அனைத்தும்'),'kitchen()',saved?'ccBtn':'primary')}${action(icon('heart')+s('Saved','සුරැකි','சேமித்தவை'),'kitchen(true)',saved?'primary':'ccBtn')}${F('community')?action(s('Submit a recipe','වට්ටෝරුවක් දෙන්න','குறிப்பு பகிரவும்'),"community(0,'recipe')"):''}</div><div class="ccRecipes">${arr||'<p class="recipeEmpty">'+(saved?s('Save a recipe to find it here.','මෙතැන බලන්න වට්ටෝරුවක් සුරකින්න.','இங்கே காண ஒரு குறிப்பைச் சேமிக்கவும்.'):s('No recipes are available yet.','දැනට වට්ටෝරු නැත.','இன்னும் சமையல் குறிப்புகள் இல்லை.'))+'</p>'}</div>`,true)
 }
 function recipe(i){
  const r=c.recipes[i];if(!r?.on||!F('kitchen'))return home()
  const saved=get('cookbook',[]).includes(i),ids=r.items.filter(j=>items().includes(j)&&!Sales.reason(site,j,Flash.now()))
  metric('recipe.'+i)
  openBox(L('kitchen'),`<div class="ccRow">${action(L('kitchen'),'kitchen()')}${action(icon('heart')+(saved?s('Saved','සුරැකි','சேமித்தவை'):save()),'bookmark('+i+')',saved?'primary':'ccBtn')}${c.share?action(art('share')+s('Share','බෙදාගන්න','பகிர்'),"share('recipe',"+i+")"):''}</div>
  <div class="ccTwo"><div class="ccRecipePic">${picture(r)}</div><div class="ccStack"><div class="ccLead">${esc(RecipeBook.text(r,'name',lang))}</div><b>${r.time} ${s(r.time===1?'minute':'minutes','විනාඩි','நிமிடம்')} · ${s('Serves','ප්‍රමාණය','பரிமாறல்')} ${r.serves}</b>
  ${partsHeading('ingredients',r.pantry)}${RecipeBook.parts(RecipeBook.text(r,'pantry',lang)).map(esc).map(x=>'<label class="ccCheck"><input type="checkbox"><span>'+x+'</span></label>').join('')}</div></div>
  ${partsHeading('method',r.method)}<ol class="ccSteps">${RecipeBook.parts(RecipeBook.text(r,'method',lang)).map(esc).map(x=>'<li>'+x+'</li>').join('')}</ol>
  ${ids.length?`<h3>${s('Shop the recipe','අවශ්‍ය භාණ්ඩ මිලදී ගන්න','தேவையானவற்றை வாங்க')}</h3>${ids.map(j=>entry(j)).join('')}${action(s('Add listed packs','මේ පැකට් එකතු කරන්න','பொதிகளைச் சேர்')+' · '+money(ids.reduce((v,j)=>v+Flash.unit(id(j)),0)),'addList(['+ids.join(',')+'])','primary')}`:''}`,true)
 }
 function bookmark(i){if(Member.block('collect',()=>bookmark(i)))return;const a=get('cookbook',[]);set('cookbook',a.includes(i)?a.filter(v=>v!==i):[...a,i]);recipe(i)}
 function share(k,i){metric('share');shareUrl(getURL(k,{item:i}),site.brand)}
 function passport(i){
  if(i===undefined)i=items()[0]
  if(i===undefined)return openBox(L('passport'),empty())
  const p=prod(i),lot=c.lots[i]||D.lot(i)
  if(!p)return home()
  const url=getURL('passport',{batch:lot.code})
  const tag=lot.status==='sample'?s('Demo batch · not authenticated','ආදර්ශ කාණ්ඩයකි · සත්‍යාපනය කර නැත','மாதிரி தொகுதி · சரிபார்க்கப்படவில்லை'):lot.status==='hold'?s('On hold','අත්හිටුවා ඇත','நிறுத்தப்பட்டது'):s('Batch on file','කාණ්ඩය ලියාපදිංචියි','தொகுதி பதிவாகியுள்ளது')
  metric('passport.'+i)
  openBox(L('passport'),`<select aria-label="${N()[1]}" onchange="Club.passport(+this.value)">${list(i)}</select>
  <div class="ccRow"><input id="lotCode" placeholder="${s('Enter batch code','කාණ්ඩ අංකය','தொகுதி எண்')}" maxlength="250">${action(N()[5],"look(document.getElementById('lotCode').value)")}${c.scan&&window.BarcodeDetector?action(art('passport')+s('Scan','ස්කෑන්','ஸ்கேன்'),'scan()'):''}</div>
  <div id="lotNote" role="status"></div><div class="ccTwo ccPassport"><img src="${p.img}" alt=""><div><strong>${esc(lot.code)}</strong>${qr(url)}<small>${s('Scan with your phone camera','දුරකථනයෙන් ස්කෑන් කරන්න','கைபேசி மூலம் ஸ்கேன் செய்க')}</small></div></div>
  <b>${tag}</b>${line(s('Origin','මූලාශ්‍රය','தோற்றம்'),tr(lot.origin))}${line(s('Packed','ඇසුරුම් කළ දිනය','பொதியிட்டது'),esc(lot.packed||'—'))}${line(s('Best before','භාවිතයට සුදුසු කාලය','பயன்பாட்டு தேதி'),esc(lot.expiry||'—'))}
  ${[s('Ingredients','අඩංගු දෑ','பொருட்கள்'),s('Storage','ගබඩා කිරීම','சேமிப்பு'),s('Quality','ගුණත්වය','தரம்')].map((l,j)=>line(l,tr([lot.ingredients,lot.storage,lot.note][j])||'—')).join('')}
  ${lot.status!=='hold'&&(!lot.expiry||lot.expiry>=day())?b(addText()+' · '+money(Flash.unit(id(i))),'add('+id(i)+');cart()','primary'):''}`)
 }
 function look(code){
  if(!code)return passport()
  try{code=new URL(code).searchParams.get('batch')||code}catch{}
  const i=items().find(i=>(c.lots[i]||D.lot(i)).code.toLowerCase()===code.trim().toLowerCase())
  if(i!==undefined){metric('scan.'+i);return passport(i)}
  openBox(L('passport'),s('No matching batch. Check the printed code.','කාණ්ඩය හමු නොවීය. අංකය පරීක්ෂා කරන්න.','தொகுதி கிடைக்கவில்லை.')+link('passport'))
 }
 async function scan(){
  let stream
  const el=$('lotNote')
  try{
   const detector=new BarcodeDetector({formats:['qr_code']})
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})
   el.innerHTML='<video muted playsinline autoplay></video>'+action(gBackLabel(),'passport()')
   const v=el.querySelector('video');v.srcObject=stream
   for(let n=0;n<90&&v.isConnected&&dlg.open;n++){
    await new Promise(r=>setTimeout(r,220))
    if(v.readyState<2)continue
    const hits=await detector.detect(v)
    if(hits.length&&dlg.open&&v.isConnected){look(hits[0].rawValue);return}
   }
  }catch{}finally{stream?.getTracks().forEach(t=>t.stop());el.textContent=s('Use your camera app or enter the printed code.','කැමරාව හෝ අංකය භාවිත කරන්න.','கேமரா அல்லது குறியீட்டைப் பயன்படுத்தவும்.')}
 }

 // Gift designs keep personal messages out of reusable templates and share URLs.
 const ribbons=['#174a39','#993049','#c8943f','#476892']
 const ribbonLabels=()=>[s('Pine','කොළ','பச்சை'),s('Berry','රතු','சிவப்பு'),s('Gold','රන්','தங்கம்'),s('Ocean','නිල්','நீலம்')]
 const cardNames=()=>[s('Botanical','පත්‍ර','இலை'),s('Celebration','සැමරුම','கொண்டாட்டம்'),s('Minimal','සරල','எளிமை')]
 const finishes=()=>[s('Classic','සාමාන්‍ය','வழக்கம்'),s('Kraft','ක්‍රාෆ්ට්','கிராஃப்ட்'),s('Midnight','තද නිල්','அடர் நீலம்')]
 const design=()=>gOrder.design??={ribbon:c.ribbon,card:0,box:0,surprise:false}
 function giftOptions(){
  if(!F('designer'))return ''
  const d=design()
  return `<div class="ccCustomize"><div class="ccRow"><b>${s('Ribbon','රිබන්','ரிப்பன்')}</b>${ribbons.map((color,i)=>`<button type="button" class="ccDot" style="background:${color}" aria-label="${ribbonLabels()[i]}" aria-pressed="${d.ribbon===i}" onclick="Club.dress('ribbon',${i},this)">${d.ribbon===i?icon('check'):''}</button>`).join('')}
  <select aria-label="${s('Finish','පෙනුම','தோற்றம்')}" onchange="Club.dress('box',+this.value)">${opts(finishes().map((x,i)=>[i,x]),d.box)}</select>
  <select aria-label="${s('Card','කාඩ්පත','அட்டை')}" onchange="Club.dress('card',+this.value)">${opts(cardNames().map((x,i)=>[i,x]),d.card)}</select></div>
  <div class="ccRow">${action(save(),'saveDesign()')}${get('myDesign',null)?action(s('Load','විවෘත කරන්න','திறக்க'),'loadDesign()'):''}${c.share?action(art('share')+s('Share design','බෙදාගන්න','பகிர்'),'shareDesign()'):''}
  <label class="ccCheck"><input type="checkbox" ${d.surprise?'checked':''} onchange="Club.dress('surprise',this.checked)">${s('Hide sender','යවන්නා සඟවන්න','அனுப்புநரை மறை')}</label></div></div>`
 }
 function dress(k,v,el){
  design()[k]=v
  if(k==='ribbon')el.parentNode.querySelectorAll('button').forEach(x=>{x.setAttribute('aria-pressed',x===el);x.innerHTML=x===el?icon('check'):''})
  gSave();gRefresh()
 }
 function giftArtLive(){
  const d=design(),picked=Object.keys(gOrder.items)
  return `<div class="ccStage box${d.box} ${gOrder.kind}" style="--ribbon:${ribbons[d.ribbon]}" ondragover="event.preventDefault();this.classList.add('dragging')" ondragleave="this.classList.remove('dragging')" ondrop="Club.drop(event)">
   <div class="ccPacks">${picked.slice(0,6).map(i=>`<img src="${pic(i)}" title="${tr(P[i].name)} × ${gOrder.items[i]}" alt="${tr(P[i].name)}">`).join('')||'<span>'+s('Drop products here','භාණ්ඩ මෙතැනට දමන්න','இங்கே சேர்க்கவும்')+'</span>'}</div>
   <div class="ccParcel"><span>${esc(site.brand)}</span><i></i></div><div class="ccNote card${d.card}">${[icon('leaf'),'✧',esc(site.brand)][d.card]}</div>
   ${picked.length>6?'<small>+'+(picked.length-6)+'</small>':''}</div>`
 }
 function drop(e){e.preventDefault();const n=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(n)&&P[n]&&!P[n].hidden)gChange(+n,1)}
 function template(){
  const {ribbon,card,box}=design()
  return {kind:gOrder.kind,items:Object.fromEntries(Object.entries(gOrder.items).filter(([j])=>key(j)!==undefined).map(([j,n])=>[key(j),n])),design:{ribbon,card,box}}
 }
 function saveDesign(){if(Member.block('designer',()=>openGift()))return;set('myDesign',template());giftStep(0);toast(s('Design saved without personal details','පුද්ගලික දත්ත රහිතව සුරැකුණා','தனிப்பட்ட விவரங்கள் இல்லாமல் சேமிக்கப்பட்டது'))}
 function loadDesign(v=get('myDesign')){if(Member.block('designer',()=>loadDesign(v)))return;
  const obj=Object.fromEntries(Object.entries(v.items).filter(([j,n])=>items().includes(+j)&&Number.isInteger(n)&&n>0&&n<=99).map(([j,n])=>[id(+j),n]))
  const d=v.design||{},cap=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max?x:0
  gOrder={kind:v.kind==='hamper'?'hamper':'giftpack',items:obj,source:{},recipient:{},pay:0,design:{box:cap(d.box,2),ribbon:cap(d.ribbon,3),card:cap(d.card,2)}}
  openGift()
 }
 function shareDesign(){if(Member.block('designer',()=>openGift()))return;metric('share');shareUrl(getURL('gift',{v:JSON.stringify(template())}),site.brand)}
 function restoreLink(){if(Member.block('designer',()=>restoreLink()))return;try{loadDesign(JSON.parse(params.get('v')))}catch{openGift()}}
 function groupInput(){
  if(!F('designer')||!c.group)return ''
  return `<details class="ccBulk" ${gOrder.extraText?'open':''}><summary>${s('Send the same gift to more people','තවත් අයට මෙම තෑග්ග යවන්න','மேலும் பலருக்கு அனுப்பவும்')}</summary>
   <p>${s('Up to 9 more sample recipients. One per line. The same gift, card and time apply. Fees are per address.','අමතර ආදර්ශ ලිපින 9ක් දක්වා. එක පේළියකට එක් අයෙක්. එක් ලිපිනයකට වෙනම ගාස්තු.','மேலும் 9 மாதிரி முகவரிகள் வரை. வரிக்கு ஒருவர். ஒவ்வொரு முகவரிக்கும் தனிக் கட்டணம்.')}</p>
   <label>${s('Name | Phone | Street | City','නම | දුරකථනය | වීදිය | නගරය','பெயர் | தொலைபேசி | தெரு | நகரம்')}<textarea rows="3" id="ccGroup" maxlength="2600" placeholder="A. Sample | 0770000000 | 12 Sample Lane | Kandy" oninput="gOrder.extraText=this.value;this.setCustomValidity('');Club.updateGroup()">${esc(gOrder.extraText||'')}</textarea></label></details>`
 }
 function updateGroup(){
  const input=$('ccGroup')
  if(!input)return true
  const rows=input.value.split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split('|').map(y=>y.trim()))
  const ok=rows.length<=9&&rows.every(row=>row.length===4&&['name','phone','address','city'].every((k,i)=>!gValidate(k,row[i])&&row[i].length<=gFields()[k][1]))
  input.setCustomValidity(ok?'':s('Check each recipient and all four columns.','සියලුම නම්, දුරකථන හා ලිපින බලන්න.','அனைத்து நான்கு புலங்களையும் சரிபார்க்கவும்.'))
  gOrder.others=ok?rows.map(([name,phone,address,city])=>({name,phone,address,city})):[]
  $('gSummary').innerHTML=gSummary(1);$('gLive').textContent=gTotalLabel()+' · '+money(gPrices().total)
  return ok
 }
 function addresses(rows=[]){
  return rows.map(r=>`<div class="ccReview"><strong>${esc(r.name)}</strong> · ${esc(r.phone)}<p>${gAddressText(r)}</p></div>`).join('')
 }
 function giftExtra(){
  return '<div class="ccStack">'+groupInput()+(F('delivery')?`<label>${s('Time slot','වේලාව','நேரம்')}<select onchange="gOrder.slot=this.value">${slotOpts(gOrder.slot)}</select></label>`:'')+
   (F('designer')&&c.media?`<label>${s('Photo, voice note or video · sample only','ඡායාරූපයක්, හඬක් හෝ වීඩියෝවක් · ආදර්ශ පමණි','படம், குரல் அல்லது காணொளி · மாதிரி மட்டும்')} · 8 MB<input type="file" accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/webm,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm" onchange="Club.attachment(this)"></label><div id="ccAttach" aria-live="polite">${mediaMarkup(gOrder.attachment)}</div>`:'')+'</div>'
 }
 const mediaMarkup=v=>!v||!/^[a-f0-9-]{36}$/.test(v.id)||!window.BimLocal.media(v.id)?'':v.type==='image'?`<img class="ccMedia" alt="" src="${window.BimLocal.media(v.id)}">`:v.type==='video'?`<video class="ccMedia" controls src="${window.BimLocal.media(v.id)}"></video>`:`<audio class="ccMedia" controls src="${window.BimLocal.media(v.id)}"></audio>`
 async function attachment(input){if(Member.block('designer',()=>openGift()))return;
  const f=input.files[0],out=$('ccAttach'),btn=$('gNext'),o=gOrder
  if(!f||isPreview)return out.textContent=msg()
  out.textContent=wait();btn.disabled=true;delete o.attachment
  try{
   if(f.size>8388608)throw Error()
   o.attachment=await window.BimLocal.upload(f,true);out.innerHTML=mediaMarkup(o.attachment)
  }catch{out.textContent=s('Upload failed. Try a smaller file.','ගොනුව එක් කළ නොහැක.','பதிவேற்றம் தோல்வி.')}
  finally{btn.disabled=false}
 }
 function giftReview(d,a,slot){
  if(arguments.length===0){d=gOrder?.design;a=gOrder?.attachment;slot=gOrder?.slot}
  return (d&&F('designer')?`<div class="ccReview card${d.card}">${finishes()[d.box]} · ${ribbonLabels()[d.ribbon]} · ${cardNames()[d.card]} ${d.surprise?' · '+s('Anonymous','නිර්නාමික','பெயரில்லா'):''}</div>`:'')+(slot?'<p>'+esc(slot)+'</p>':'')+(a?mediaMarkup(a)+qr(getURL('greeting',{file:a.id,type:a.type}))+'<small>'+s('Private demo QR · requires this signed-in account','පෞද්ගලික QR · මෙම ගිණුමෙන් පිවිසෙන්න','தனிப்பட்ட QR · இதே கணக்கில் உள்நுழையவும்')+'</small>':'')
 }
 function greeting(){if(Member.block('designer',()=>greeting()))return;openBox(giftTitle(),mediaMarkup({id:params.get('file'),type:params.get('type')}))}
 const limit=()=>c.free&&F('play')&&c.goal>0
 const deliveryFee=(sum,fee)=>limit()&&sum>=c.goal?0:fee
 function progress(total){
  if(!limit())return ''
  return `<div class="ccGoal">${total>=c.goal?s('Free delivery unlocked','නොමිලේ බෙදාහැරීම ලැබේ','இலவச விநியோகம்'):s('Add for free delivery','නොමිලේ බෙදාහැරීමට තව','இலவச விநியோகத்திற்கு இன்னும்')+' · '+money(c.goal-total)}<progress max="${c.goal}" value="${total}"></progress></div>`
 }
 function prize(){if(!Member.active())return null;const p=get('dailyPrize',{});return p.day===day()?{...p,value:Math.min(p.value,c.prize)}:null}
 function deals(total,normal,qty){
  if(!F('play'))return normal
  const p=prize(),winner=p?.claimed&&!p.used&&total>=c.min?p.value:0
  const bulk=qty>=c.bulkQty?c.bulk:0,best=Math.max(winner,bulk)
  const discount=Math.round(total*best/100)
  if(!best||discount<=(normal?.discount||0))return normal
  const daily=winner>=bulk
  return {key:daily?'daily':'volume',label:daily?'Daily reward':'Quantity offer',name:daily?L('play'):s('Quantity offer','ප්‍රමාණ වට්ටම','அளவுத் தள்ளுபடி'),min:0,discount}
 }
 function consume(deal){if(!Member.active())return;if(deal?.key==='daily')set('dailyPrize',{...prize(),used:true})}
 let spinning=false
 function play(type){if(Member.block('play',()=>play(type)))return;
  if(!['spin','scratch'].includes(type))type=c.game==='scratch'?'scratch':'spin'
  const reward=prize(),wheel=type==='spin'
  const vals=Array.from({length:6},(_,i)=>Math.max(1,Math.round(c.prize*(i+1)/6)))
  openBox(L('play'),`<div class="ccGame">${c.game==='both'?'<div class="ccRow">'+action(s('Spin','කරකවන්න','சுழற்று'),"play('spin')",wheel?'primary':'ccBtn')+action(s('Scratch','සූරන්න','சுரண்டு'),"play('scratch')",wheel?'ccBtn':'primary')+'</div>':''}
  ${wheel?`<div class="ccWheel"><div id="ccDisc">${vals.map((v,i)=>`<b style="transform:rotate(${i*60+30}deg) translateY(-88px)">${v}%</b>`).join('')}</div></div>`:`<button class="ccScratch" onpointermove="if(event.buttons)Club.spin(false)" onclick="Club.spin(false)">${reward?reward.value+'%':s('Rub or tap to reveal','සූරා බලන්න','தேய்க்கவும்')}</button>`}
   <div id="ccWin" role="status">${reward?rewardBlock(reward):action(wheel?s('Spin to win','කරකවා දිනන්න','சுழற்றி வெல்லுங்கள்'):s('Reveal','බලන්න','காட்டு'),'spin('+wheel+')','primary')}</div>
  <small>${s('One play per account per Sri Lankan day. The best eligible product discount applies once.','දිනකට ගිණුමකට එක වාරයක්. අදාළ හොඳම වට්ටම එක් වරක් පමණි.','ஒரு நாளுக்கு ஒருமுறை. பொருந்தும் சிறந்த தள்ளுபடி ஒருமுறை கிடைக்கும்.')} ${c.min?' · '+s('Minimum','අවම','குறைந்தபட்சம்')+' '+money(c.min):''}</small></div>
  ${progress(sum())}${available().map((p,i)=>b(badgeTag+tr(p.title)+(p.end?' · '+esc(p.end.replace('T',' ')):'') ,'offerShow(available()['+i+'])','ccBtn')).join('')}`)
  if(wheel&&reward)$('ccDisc').style.transform='rotate('+(-reward.idx*60-30)+'deg)'
 }
 function rewardBlock(p){return `<div class="ccLead">${p.value}%</div>${p.used?s('Used today','අද භාවිත කළා','பயன்படுத்தப்பட்டது'):p.claimed?b(s('Applied · Shop now','යෙදුවා · මිලදී ගන්න','சேர்த்தது · வாங்க'),'shop()','primary'):action(s('Apply reward','වට්ටම ලබාගන්න','பரிசைப் பயன்படுத்து'),'claim()','primary')}`}
 async function spin(wheel){if(Member.block('play',()=>play()))return;
  const target=$('ccWin')
  if(!target||prize()||spinning)return
  spinning=true
  if((!isPreview&&!await Member.verify())||!target.isConnected||!dlg.open||prize()){spinning=false;return}
  const idx=Math.floor(Math.random()*6),p={day:day(),idx,value:Math.max(1,Math.round(c.prize*(idx+1)/6)),max:c.prize}
  set('dailyPrize',p);metric('spin');spinning=true
  const el=$('ccWin');el.textContent='✦'
  if(wheel&&$('ccDisc'))$('ccDisc').style.transform='rotate('+(1800-idx*60-30)+'deg)'
  if(!wheel&&document.querySelector('.ccScratch'))document.querySelector('.ccScratch').classList.add('revealed')
  setTimeout(()=>{spinning=false;if(el.isConnected&&dlg.open){el.innerHTML=rewardBlock(p);if(!wheel)document.querySelector('.ccScratch').textContent=p.value+'%'}},paused?0:wheel?1950:450)
 }
 async function claim(){if(Member.block('play',()=>play()))return;if(!prize()||prize().used||!$('ccWin')||(!isPreview&&!await Member.verify())||!$('ccWin')||!dlg.open)return;set('dailyPrize',{...prize(),claimed:true});metric('claim.daily');if(count())cart();else{shut();shop()}}


 let planList=[],planItems={},planIndex=-1
 const availPlan=()=>Object.keys(planItems).map(Number).filter(j=>items().includes(j))
 const repeatLabel=()=>s('Repeat every','නැවත ඇණවුම','இடைவெளி')
 const dayText=n=>n+' '+s('days','දින','நாட்கள்')
 const intervalOpts=sel=>opts([7,14,30,60].map(n=>[n,dayText(n)]),sel)
 function planBuilder(i,edit=-1){if(Member.block('plans',()=>planBuilder(i,edit)))return;
  planIndex=edit
  const p=planList[edit]
  planItems=p?JSON.parse(p.contents):i!==undefined?{[i]:1}:Object.fromEntries(Object.entries(bag).filter(([k])=>key(k)!==undefined).map(([k,n])=>[key(k),n]))
  if(!availPlan().length&&items().length)planItems[items()[0]]=1
  const presets=[[0,3],[1,2,4],[0,6,7,9]]
  openBox(L('plans'),`<div class="ccRow">${[s('Tea club','තේ එකතුව','தேநீர்'),s('Spice box','කුළුබඩු','மசாலா'),s('Family','පවුලට','குடும்பம்')].map((l,i)=>action(l,'preset(['+presets[i]+'])')).join('')}</div><div id="ccPlanItems"></div>
   <div class="ccInput"><select id="ccPick" aria-label="${N()[1]}">${list(items()[0])}</select>${action(icon('plus')+addText().split(' ')[0],"planChange(+document.getElementById('ccPick').value,1)")}</div>
   <label>${repeatLabel()}<select id="ccDays">${intervalOpts(p?.days||c.days)}</select></label>
   <label>${s('First refill','මුල් දිනය','முதல் தேதி')}<input type="date" id="ccDue" min="${day()}" value="${p?.due>=day()?p.due:day()}" required></label>
   <small>${s('Your refill is prepared automatically when you next visit on or after the due date. Check the current price before checkout. No automatic payments.','දිනය පැමිණි පසු නැවත පිවිසෙන විට භාණ්ඩ එකතුව සූදානම් වේ. මිල තහවුරු කරන්න. මුදල් ස්වයංක්‍රීයව අය නොකෙරේ.','குறித்த நாளில் அல்லது பிறகு வரும்போது பொருட்கள் தயாராகும். விலையை உறுதிப்படுத்தவும். தானியங்கி கட்டணம் இல்லை.')}</small>
   ${action(save(),'planSave(this)','primary')}${action(L('plans'),'plans()')}`)
  paintPlan()
 }
 function preset(ids){planItems=Object.fromEntries(ids.filter(i=>items().includes(i)).map(i=>[i,1]));paintPlan()}
 function paintPlan(){
  $('ccPlanItems').innerHTML=availPlan().map(i=>line(tr(prod(i).name),qty(planItems[i],'Club.planChange('+i+',-1)','Club.planChange('+i+',1)'))).join('')+line(gTotalLabel(),money(availPlan().reduce((a,i)=>a+planItems[i]*prod(i).price,0)))
 }
 function planChange(i,n){planItems[i]=Math.min(99,(planItems[i]||0)+n);if(!planItems[i])delete planItems[i];paintPlan()}
 async function planSave(btn){if(Member.block('plans',()=>plans()))return;
  if(!$('ccDue').reportValidity()||!availPlan().length)return toast(s('Choose products and date','භාණ්ඩ සහ දිනය තෝරන්න','பொருள், தேதி தேர்ந்தெடுங்கள்'))
  const body={action:'save',id:planList[planIndex]?.id,items:Object.fromEntries(availPlan().map(i=>[i,planItems[i]])),days:+$('ccDays').value,due:$('ccDue').value}
  btn.disabled=true
  try{await api('plans',body);metric('subscribe');if(btn.isConnected&&dlg.open)plans()}catch(e){btn.disabled=false;toast(e.message)}
 }
 async function plans(i){if(Member.block('plans',()=>plans(i)))return;
  if(i!==undefined)return planBuilder(i)
  openBox(L('plans'),action('+ '+s('Create a refill','නැවත ඇණවුමක් හදන්න','புதிய சந்தா'),'planBuilder()','primary')+`<div class="ccStack" id="ccPlans">${wait()}</div>`)
  const el=$('ccPlans')
  try{
   const data=isPreview?{plans:[]}:await api('plans')
   if(!el.isConnected)return
   planList=data.plans
   el.innerHTML=planList.map((a,k)=>{
    const obj=JSON.parse(a.contents),pause=a.status==='paused'
    return `<article class="ccPaper"><b>${Object.entries(obj).map(([j,n])=>(prod(+j)?tr(prod(+j).name):'—')+' × '+n).join(' · ')}</b><p>${pause?s('Paused','තාවකාලිකව නතර කර ඇත','இடைநிறுத்தம்'):next()+' · '+esc(a.due)} · ${dayText(a.days)}</p>
    <div class="ccRow">${action(a.ready?s('Refill ready · Add to bag','සූදානම් · මල්ලට දාන්න','தயார் · பையில் சேர்'):s('Order now','දැන් ගන්න','இப்போது வாங்க'),"planAct("+k+",'collect',this)",a.ready?'primary':'ccBtn')}
    ${action(pause?s('Resume','අරඹන්න','தொடர்'):s('Pause','නවතන්න','இடைநிறுத்து'),"planAct("+k+",'"+(pause?'active':'paused')+"',this)")}
    ${action(s('Skip','මඟහරින්න','தவிர்'),"planAct("+k+",'skip',this)")}${action(s('Edit','වෙනස් කරන්න','திருத்து'),'planBuilder(undefined,'+k+')')}${action(s('Cancel','අවලංගු කරන්න','ரத்து'),"planAct("+k+",'cancel',this)")}</div></article>`
   }).join('')||`<p>${s('Start with the products in your bag or build a new selection.','මල්ලේ භාණ්ඩවලින් හෝ අලුත් තේරීමකින් පටන් ගන්න.','பையில் உள்ள பொருட்கள் அல்லது புதிய தொகுப்பைத் தேர்ந்தெடுக்கவும்.')}</p>`
  }catch(e){el.textContent=e.message}
 }
 async function planAct(i,action,btn){if(Member.block('plans',()=>plans()))return;
  const p=planList[i],obj=JSON.parse(p.contents)
  if(action==='cancel'&&!confirm(s('Cancel this subscription?','මෙම සැලැස්ම අවලංගු කරන්නද?','சந்தாவை ரத்து செய்யவா?')))return
  if(action==='collect'&&Object.keys(obj).some(k=>!items().includes(+k)))return planBuilder(undefined,i)
  btn.disabled=true
  try{
   await api('plans',{id:p.id,action})
   if(action==='collect'){Object.entries(obj).forEach(([k,n])=>add(id(+k),n));cart()}else plans()
  }catch(e){btn.disabled=false;toast(e.message)}
 }
 const slotOpts=v=>opts([c.slot1,c.slot2,c.slot3].filter(Boolean).map(x=>[x,esc(x)]),v)
 const collect=()=>s('Collect in store','වෙළඳසැලෙන් ලබාගන්න','கடையில் பெறுக')
 const addressName=()=>s('Delivery address','බෙදාහැරීමේ ලිපිනය','விநியோக முகவரி')
 const fee=()=>F('delivery')&&!$('shipping')?.selectedIndex?deliveryFee(sum(),c.shipping):0
 const earliest=()=>c.sameday?day():tomorrowLK()
 function shipping(){
  const book=Member.active()?get('addresses',[]):[]
  return `<div class="ccStack"><label>${gCostLabel()}<select id="shipping" onchange="Club.shipChange()"><option>${s('Home delivery','නිවසට ගෙන්වා ගන්න','வீட்டு விநியோகம்')}</option>${c.pickup?'<option>'+collect()+' · '+tr(c.zone)+'</option>':''}</select></label>
   <div id="ccAddr"><label>${addressName()}<input id="ccStreet" maxlength="150" list="ccAddresses" required value="${esc(book[0]||'')}" placeholder="${s('Sample address only','ආදර්ශ ලිපිනයක් පමණි','மாதிரி முகவரி மட்டும்')}"></label><datalist id="ccAddresses">${book.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist><label class="ccCheck"><input id="ccKeep" type="checkbox">${s('Save address to my account','ලිපිනය මගේ ගිණුමේ සුරකින්න','முகவரியை எனது கணக்கில் சேமி')}</label></div>
   <div class="ccRow"><label>${gDateLabel()}<input id="ccDay" type="date" min="${earliest()}" value="${earliest()}" required></label><label>${s('Time slot','වේලාව','நேரம்')}<select id="ccSlot">${slotOpts()}</select></label></div></div>`
 }
 function shipSummary(){return line(gCostLabel(),money(fee()))+line(gTotalLabel(),money(sum()-(discountFor(sum())?.discount||0)+fee()))}
 function shipChange(){$('ccAddr').hidden=!!$('shipping').selectedIndex;$('ccNet').innerHTML=shipSummary()}
 function address(){
  if(!Member.active())return null
  if(!F('delivery'))return {}
  const pick=$('shipping').selectedIndex,street=$('ccStreet')
  if(!pick){street.setCustomValidity(street.value.trim().length>=4?'':addressName());if(!street.reportValidity())return null}
  if(!$('ccDay').reportValidity())return null
  if(!pick&&$('ccKeep').checked){
   const list=get('addresses',[]),a=street.value.trim()
   if(!list.some(x=>x.toLowerCase()===a.toLowerCase())){
    if(list.length>=8){toast(s('Address book full. Uncheck Save to continue.','ලිපින 8 ම පිරී ඇත. සුරැකීම ඉවත් කරන්න.','முகவரி பட்டியல் நிரம்பியது. சேமிப்பை நீக்கவும்.'));return null}
    set('addresses',[...list,a])
   }
  }
  return {date:$('ccDay').value,slot:$('ccSlot').value,address:pick?c.zone[lang]||c.zone[0]:street.value.trim(),fee:fee()}
 }
 function delivery(i=0){if(Member.block('delivery',()=>delivery(i)))return;
  const orders=get('orders',[]),o=orders[i]
  if(!o)return openBox(L('delivery'),`<p>${s('No demo orders yet. Try a sample delivery.','තවම ඇණවුම් නැහැ. ආදර්ශයක් බලන්න.','ஆர்டர்கள் இல்லை. மாதிரியைப் பார்க்கவும்.')}</p>`+action(s('View demo tracking','ආදර්ශය බලන්න','மாதிரியைப் பார்'),'sample(2)','primary')+bagBtn())
  track(o,orders,i)
 }
 function sample(stage=2){if(Member.block('delivery',()=>sample(stage)))return;track({id:'BK-DEMO',stage,delivery:{date:tomorrowLK(),slot:c.slot1,address:c.zone[lang]||c.zone[0]}},[],-1)}
 function track(o,orders,i){
  const r=o.gift?.recipient||o.delivery||{},slot=o.gift?.slot||r.slot||'',p=[4,28,72,97,0][o.stage]||0
  const labels=stages().slice(0,4);if(o.shipping){labels[2]=s('Ready for pickup','ලබාගත හැක','பெறத் தயார்');labels[3]=collect()}
  const place=o.gift?gAddressText(r):esc(r.address||places()[o.shipping]||'')
  openBox(L('delivery'),`<small>${s('Demo route · Status updates from the admin order queue.','ආදර්ශ මාර්ගයකි · තත්ත්වය Admin මඟින් යාවත්කාලීන වේ.','மாதிரி வழி · நிர்வாகி நிலையைப் புதுப்பிப்பார்.')}</small>
   ${i>=0?`<select aria-label="${L('delivery')}" onchange="Club.delivery(+this.value)">${opts(orders.map((x,n)=>[n,esc(x.id)+' · '+stages()[x.stage]]),i)}</select>`:'<b>BK-DEMO</b>'}
   ${o.stage===4?'<b>'+stages()[4]+'</b>':`<div class="ccRoute" style="--prog:${p}%"><div></div><b>${art('delivery')}</b></div>
   <div class="ccTrack">${labels.map((l,n)=>`<div class="${n<=o.stage?'passed':''}">${n<=o.stage?icon('check'):'○'} ${l}</div>`).join('')}</div>`}
   ${line(o.shipping?collect():addressName(),place)}${line(gDateLabel(),esc((r.date||'—')+' · '+slot))}
   ${i<0?`<div class="ccRow">${labels.map((l,n)=>action(l,'sample('+n+')',n===o.stage?'primary':'ccBtn')).join('')}</div>`:`<div class="ccRow">${action(s('Refresh','යාවත්කාලීන කරන්න','புதுப்பி'),'delivery('+i+')')}${action(s('Order again','නැවත ගන්න','மீண்டும் வாங்கு'),'reorder('+i+')')}</div>`}
   ${i>=0&&o.stage<2&&r.date?`<label>${s('Reschedule','දිනය වෙනස් කරන්න','தேதியை மாற்று')}<input type="date" id="changeDate" min="${o.gift?tomorrowLK():earliest()}" required value="${esc(r.date)}"></label><select id="changeTime">${slotOpts(slot)}</select>${action(save(),'reschedule('+i+')')}`:''}`)
 }
 async function reschedule(i){if(Member.block('delivery',()=>delivery(i)))return;
  const input=$('changeDate');if(!input?.reportValidity()||!await Member.verify()||!input.isConnected||!dlg.open)return
  const orders=get('orders'),o=orders[i]
  if(!o||o.stage>=2)return delivery()
  const r=o.gift?.recipient||o.delivery
  r.date=$('changeDate').value;(o.gift||r).slot=$('changeTime').value;if(await BK.write('orders',orders))delivery(i)
 }
 function reorder(i){if(Member.block('delivery',()=>delivery(i)))return;
  const o=get('orders',[])[i]
  if(!o)return
  for(const [j,n] of Object.entries(o.items))if(P[j]&&!P[j].hidden)add(+j,n)
  cart()
 }

 async function community(i=items()[0],kind='review'){if(Member.block('community',()=>community(i,kind)))return;
  if(kind==='recipe'&&Member.block('post',()=>community(i,kind)))return
  openBox(L('community'),'<div class="ccStack" id="ccFeed">'+wait()+'</div>',true)
  const el=$('ccFeed')
  try{
   const data=isPreview?{votes:[],posts:[],pending:[]}:await api('feed')
   if(!el.isConnected)return
   const kinds={review:s('Review','ඇගයීම','மதிப்புரை'),question:s('Question','ප්‍රශ්නය','கேள்வி'),recipe:s('Recipe','වට්ටෝරුව','சமையல் குறிப்பு'),idea:s('Idea','අදහස','யோசனை')}
   el.innerHTML=`<div class="ccPaper"><h3>${s('What should we make next?','ඊළඟට මොනවද ඕනේ?','அடுத்து என்ன வேண்டும்?')}</h3><div class="ccRow">${c.poll.map((v,n)=>action((data.myVote===n?icon('check'):'')+tr(v)+' · '+(data.votes.find(x=>x.choice===n)?.n||0),'vote('+n+','+i+')',data.myVote===n?'primary':'ccBtn')).join('')}</div></div>
   <div class="ccTwo">${!Member.active()?`<div class="mJoin ccPaper">
   <h3>${s('Share your experience','ඔබේ අත්දැකීම ලියන්න','உங்கள் அனுபவத்தைப் பகிருங்கள்')}</h3>
   <p>${s('Sign in to ask a question, post a review or share a recipe.','ප්‍රශ්නයක් අහන්න, අදහස් පළ කරන්න හෝ වට්ටෝරුවක් බෙදාගන්න පිවිසෙන්න.','கேள்வி கேட்க, மதிப்பிட அல்லது சமையல் குறிப்பைப் பகிர உள்நுழையவும்.')}</p>
   ${action(icon('user')+Member.sign(),'join('+i+')','primary')}</div>`:`<form class="ccStack" onsubmit="event.preventDefault();Club.post(this)"><select aria-label="${N()[1]}" name="item" onchange="Club.community(+this.value,this.form.elements.kind.value)">${list(i)}</select>
    <select aria-label="${L('community')}" name="kind" onchange="this.form.elements.score.hidden=this.value!=='review'">${opts(Object.entries(kinds),kind)}</select>
    <select aria-label="${kinds.review}" name="score" ${kind!=='review'?'hidden':''}>${opts([5,4,3,2,1].map(n=>[n,'★'.repeat(n)]),5)}</select>
    <textarea aria-label="${L('community')}" name="message" rows="4" maxlength="600" required placeholder="${s('Share your thoughts…','ඔබේ අදහස ලියන්න…','உங்கள் கருத்து…')}"></textarea>
    ${c.media?`<label>${s('Photo · optional','ඡායාරූපය · අත්‍යවශ්‍ය නැත','படம் · விருப்பம்')}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>`:''}
    <small>${s('No personal details. Approved posts appear here.','පෞද්ගලික දත්ත එපා. අනුමත වූ පසු මෙහි පළ වේ.','தனிப்பட்ட தகவல் வேண்டாம். ஒப்புதலுக்குப் பின் தெரியும்.')}</small>
    <button class="primary">${s('Submit for review','අනුමැතියට යවන්න','பரிசீலனைக்கு அனுப்பு')}</button></form>`}
    <div class="ccStack">${entry(i,false)}${c.share?action(art('share')+s('Share product','බෙදාගන්න','பகிர்'),"share('product',"+i+")"):''}
    ${data.pending.filter(x=>x.item===i).map(x=>'<small>'+s('Awaiting review','අනුමැතිය බලාපොරොත්තුවෙන්','பரிசீலனையில்')+' · '+esc(x.comment)+'</small>').join('')}
    ${data.posts.filter(p=>p.item===i||['recipe','idea'].includes(p.kind)).map(p=>`<div class="ccPaper"><b>${kinds[p.kind]} ${'★'.repeat(p.score)}</b><p>${esc(p.comment)}</p>${p.media?'<img class="ccMedia" alt="" src="'+artSrc(p.media)+'">':''}${p.reply?'<p><b>'+esc(site.brand)+'</b> · '+esc(p.reply)+'</p>':''}</div>`).join('')||'<p>'+s('Be the first to share.','පළමු අදහස එක් කරන්න.','முதல் கருத்தைப் பதிவிடுங்கள்.')+'</p>'}</div></div>`
  }catch(e){el.textContent=e.message}
 }
 function join(i){if(!Member.block('post',()=>community(i)))community(i)}
 async function vote(choice,i){if(Member.block('post',()=>vote(choice,i)))return;
  try{await api('vote',{choice});metric('vote');community(i)}catch(e){toast(e.message)}
 }
 async function post(form){if(Member.block('post',()=>community()))return;
  if(isPreview)return toast(msg())
  const f=form.elements,btn=form.querySelector('button'),i=+f.item.value,kind=f.kind.value
  btn.disabled=true
  try{
   const photo=f.photo?.files?.[0];let media=''
   if(photo){
    if(photo.size>3145728)throw Error('3 MB max.')
    media=(await window.BimLocal.upload(photo)).url
   }
   await api('post',{kind,item:i,score:kind==='review'?+f.score.value:0,comment:f.message.value,media})
   metric('review');if(form.isConnected&&dlg.open)community(i,kind)
  }catch(e){btn.disabled=false;toast(e.message)}
 }
 function mobile(){
  openBox(L('mobile'),`<div class="ccAppIcon"><img src="media/app192.png" alt=""><strong>${esc(site.brand)}</strong></div>
  <p>${s('Add the shop to your home screen. In Safari, open Share and choose Add to Home Screen. In Chrome, open the menu and choose Install app when available.','දුරකථනයේ මුල් තිරයට එක් කරන්න. Safari හි Share සහ Add to Home Screen හෝ Chrome හි තිබේ නම් Install app තෝරන්න.','Safari பகிர்வு பட்டியில் Add to Home Screen அல்லது Chrome பட்டியில் Install app கிடைத்தால் தேர்ந்தெடுக்கவும்.')}</p>
  ${installEvent?action(s('Install app','ස්ථාපනය කරන්න','நிறுவு'),'installApp()','primary'):''}
  ${c.offline?`<a class="ccBtn" href="/offline.html">${s('Open offline catalog','අන්තර්ජාලය නැතිව බලන ලැයිස්තුව','இணையமற்ற பட்டியல்')}</a>`:''}
  <div class="ccRow">${link('passport')}${link('plans')}${link('delivery')}</div>`)
 }
 async function installApp(){if(installEvent){await installEvent.prompt();installEvent=null;mobile()}}
 return {qr,updateGroup,addresses,init,drawExtra,open,home,detailLinks,assistant,ask,speak,flash,recipe,kitchen,bookmark,addList,passport,scan,look,share,shareUrl,makeGift,designer:giftOptions,giftExtra,giftArtLive,giftReview,dress,drop,saveDesign,loadDesign,shareDesign,attachment,play,spin,claim,progress,deals,consume,deliveryFee,plans,planBuilder,planSave,planAct,planChange,preset,shipping,shipSummary,shipChange,fee,address,delivery,sample,reschedule,reorder,community,join,vote,post,decorate,effectsToggle,seasonHome,installApp,metric,link,art,name,day}
})()
