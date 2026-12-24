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
// @feature seasons/effects.js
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
   window.addEventListener('storage',e=>{if(e.key==='bimketha.browser.seasonEffects')syncSeason()})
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

// @feature assistant/assistant.js
// @feature recipes/reader.js
 function share(k,i){metric('share');shareUrl(getURL(k,{item:i}),site.brand)}
// @feature passport/lookup.js
// @feature gifting/designer.js
// @feature rewards/rewards.js
// @feature subscriptions/refills.js
// @feature delivery/delivery.js
// @feature community/feed.js
// @feature mobile/install.js
 return {qr,updateGroup,addresses,init,drawExtra,open,home,detailLinks,assistant,ask,speak,flash,recipe,kitchen,bookmark,addList,passport,scan,look,share,shareUrl,makeGift,designer:giftOptions,giftExtra,giftArtLive,giftReview,dress,drop,saveDesign,loadDesign,shareDesign,attachment,play,spin,claim,progress,deals,consume,deliveryFee,plans,planBuilder,planSave,planAct,planChange,preset,shipping,shipSummary,shipChange,fee,address,delivery,sample,reschedule,reorder,community,join,vote,post,decorate,effectsToggle,seasonHome,installApp,metric,link,art,name,day}
})()
