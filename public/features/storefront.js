// Bim Ketha · shared presentation controls
const copyOr=(a,fallback)=>a?.[lang]?esc(a[lang]):a?.[0]?esc(a[0]):fallback
const custom=(a,fallback)=>a?.[lang]?esc(a[lang]):fallback
const artSrc=(v,f)=>SiteModel.photo(v,f)
const badgeTag='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v8l9 9 9-9-9-9H4a1 1 0 0 0-1 1Z"/><circle cx="8" cy="8" r="1.3"/></svg>'
const isPreview=SiteModel.preview
const tourEnabled=()=>site.sections.some(s=>s.id==='tour'&&s.on)
function storeGo(action){
 shut()
 if(action==='gift'&&site.gifts)return openGift()
 if(action==='story'&&site.story)return movie()
 if(action==='tour'&&tourEnabled())return toTaste(0)
 if(action==='flash')return Flash.go()
 if(action==='offers'&&available().length)return offerShow()
 if(action==='trio'&&site.trio)return builder()
 if(/^product-\d+$/.test(action)){
  const i=SiteModel.idx(+action.slice(8))
  if(P[i]&&!P[i].hidden)return detail(i)
 }
 if(/^category-\d+$/.test(action))return shop(SiteModel.cat(+action.slice(9)))
 shop()
}
function safeAction(action){
 return /^(?:catalog|flash|gift|story|tour|offers|trio|product-\d+|category-\d+)$/.test(action)?action:'catalog'
}
function customMenu(root,mobile=false){
 for(const [visible,action] of [[site.showOutlets,'outlets()'],[site.showPartners,'partners()'],[site.story,'movie()'],[site.trio,'builder()'],[tourEnabled(),'toTaste(0)']]){
  if(!visible)root.querySelectorAll('button[onclick="'+action+'"]').forEach(el=>el.hidden=true)
 }
 if(!copyOr(site.extraLabel,''))return
 const item=()=>b(copyOr(site.extraLabel,''),"storeGo('"+safeAction(site.extraAction)+"')",'featuredLink')
 if(mobile)root.insertAdjacentHTML('afterbegin',item())
 else{
  $('shopping')?.insertAdjacentHTML('afterbegin',item())
  $('foot').querySelector('.footerShop')?.insertAdjacentHTML('beforeend',item())
 }
}
function applyWebsite(){
 document.title=site.pageTitle||site.brand
 document.querySelector('meta[name=description]').content=site.description
 document.querySelector('link[rel=icon]').href=artSrc(site.logo,'media/0.jpeg')
 const body=document.body
 const paint={gold:'--siteGold',ink:'--siteInk',paper:'--sitePaper',night:'--siteNight'}
 for(const key of Object.keys(paint))if(/^#[a-f0-9]{6}$/i.test(site[key]))body.style.setProperty(paint[key],site[key])
 body.style.setProperty('--siteFace',['Reserve','Play','DM','Fraunces'].includes(site.font)?site.font:'Reserve')
 body.style.setProperty('--siteRadius',Math.max(0,Math.min(50,+site.corners))+'px')
 body.style.setProperty('--siteCols',[2,3,4].includes(site.columns)?site.columns:4)
 body.classList.toggle('siteQuiet',!site.motion||get('quiet',false))
 body.classList.toggle('sitePaint',true)
 const hide=(flag,selector)=>{if(!flag)document.querySelectorAll(selector).forEach(x=>x.hidden=true)}
 customMenu(document)
 hide(site.showLang,'header .tools .pop')
 hide(site.showTheme,'.shopTheme')
 hide(site.showSearch,'header button[onclick="searchBox()"],.rfind button[onclick="searchBox()"]')
 hide(site.showAccount,'header .acc')
 hide(site.trio,'button[onclick="builder()"]')
 hide(site.story,'button[onclick="movie()"]')
 hide(site.gifts,'button[onclick="openGift()"],.rgift')
 hide(site.audio,'#rsound')
 hide(site.plants,'.rplant,.rstars')
 hide(site.showArt,'.rstill')
 document.querySelectorAll('a.logo').forEach(a=>{
  a.innerHTML='<img src="'+artSrc(site.logo,'media/0.jpeg')+'" alt="">'+esc(site.brand)
 })
 hide(tourEnabled(),'button[onclick="toTaste(0)"]')
 const el=document.querySelector('.rtitle'),label=custom(site.catalogTitle,'')
 if(label)document.querySelector('.rshop h2').textContent=site.catalogTitle[lang]
 if(el)el.classList.toggle('longTitle',el.querySelector('h1').textContent.length>22)
 document.documentElement.style.scrollBehavior=!site.motion||get('quiet',false)?'auto':''
 document.querySelectorAll('.site-strip,.site-contact').forEach(x=>x.remove())
 const announcement=copyOr(site.banner,'')
 if(announcement){
  const strip=document.createElement('button');strip.className='site-strip';strip.innerHTML=announcement
  strip.onclick=()=>storeGo(site.bannerAction);$('header').append(strip)
 }
 const contact=document.createElement('div');contact.className='site-contact'
 const links=[[site.email,'mailto:'],[site.phone,'tel:'],[site.social,'']]
 for(const [v,scheme] of links){
  if(!v||!scheme&&!/^https:\/\//i.test(v))continue
  const a=document.createElement('a');a.href=scheme+v;a.textContent=scheme?v:a.hostname
  if(!scheme&&!a.hostname)continue
  if(!scheme){a.target='_blank';a.rel='noopener noreferrer'}contact.append(a)
 }
 if(copyOr(site.footer,'')){const p=document.createElement('p');p.innerHTML=copyOr(site.footer,'');contact.prepend(p)}
 if(contact.childNodes.length)$('foot').querySelector('.wrap').prepend(contact)
 if(!isPreview||!new URLSearchParams(location.search).has('popup'))offerLauncher()
}
function placeSections(){
 const store=$('store'),cats=$('catalog')
 const tour=$('tasting'),gift=store.querySelector('.rgift')
 for(const entry of site.sections){
  const node=entry.id==='tour'?tour:entry.id==='catalog'?cats:entry.id==='gifts'?gift:null
  if(node){
   node.hidden=entry.id==='catalog'?false:!entry.on||entry.id==='gifts'&&!site.gifts
   store.append(node)
  }else if(entry.id.startsWith('feature')&&entry.on){
   const panel=document.createElement('section');panel.id=entry.id;panel.className='custom-feature'+(entry.flip?' flip':'')
   panel.innerHTML=`<img loading="lazy" src="${artSrc(entry.img)}" alt=""><div><h2>${copyOr(entry.title,'')}</h2><p>${copyOr(entry.body,'')}</p>${b(copyOr(entry.cta,N()[1]),"storeGo('"+safeAction(entry.action)+"')",'primary')}</div>`
   store.append(panel)
  }
 }
}
const campaignKey=c=>c.id+'-'+c.version
const activeCampaign=c=>!!c&&Sales.active(c,Flash.now())
const available=()=>[...site.campaigns.filter(activeCampaign),...Flash.groups()]
let seenPop=false,currentPromo=null,selectedOffer=null
const offerLabel=()=>copyOr(site.offersLabel,t('Offers','දීමනා','சலுகைகள்'))
function offerLauncher(){
 let el=$('offersBtn')
 const showIt=!isPreview&&available().length
 if(!showIt){el?.remove();return}
 if(!el){
  el=document.createElement('button');el.id='offersBtn';el.onclick=()=>offerShow();document.body.append(el)
 }
 const label=offerLabel()+' ('+showIt+')'
 if(el.dataset.label===label)return
 el.dataset.label=label
 el.innerHTML=badgeTag+offerLabel()+'<b class="fsCount">'+showIt+'</b>'
 el.setAttribute('aria-label',offerLabel())
}
function dismissed(c){
 const key='offer.'+campaignKey(c)
 try{
  if(c.frequency==='session')return !!sessionStorage.getItem(key)
  const at=get(key,0)
  if(c.frequency==='daily')return at>0&&Date.now()-at<86400000
  if(c.frequency==='always')return false
  return !!at
 }catch{return false}
}
function rememberOffer(c){
 if(!c||isPreview)return
 const key='offer.'+campaignKey(c)
 if(c.frequency==='session'){try{sessionStorage.setItem(key,'1')}catch{}}
 else set(key,Date.now())
}
function beginPromotions(){
 if(isPreview){
  const target=params.get('popup'),pick=site.campaigns.find(x=>x.id===target)
  if(params.get('section')==='offers'&&available().length)Flash.board(available())
  else if(pick)offerShow(pick)
  else if(params.get('section'))requestAnimationFrame(()=>{
   const anchor=params.get('section')
   const el=anchor.startsWith('feature')?document.getElementById(anchor):document.querySelector({flash:'#flashSales',discover:'#discoverSection',gift:'.rgift',gifts:'.rgift',catalog:'#catalog',tour:'#tasting',footer:'#foot'}[params.get('section')]||'#hero')
   if(el)window.scrollTo({top:scrollY+el.getBoundingClientRect().top-(el.id==='tasting'?0:68),behavior:'instant'})
  })
  return
 }
 if(params.get('flash')==='1'&&!dlg.open){seenPop=true;requestAnimationFrame(()=>{if(!dlg.open)Flash.go()})}
 if(params.get('offers')==='1'&&available().length&&!dlg.open){
  const u=new URL(location.href);u.searchParams.delete('offers');history.replaceState(null,'',u)
  offerShow()
 }
 // Group eligible popups in one closable panel. Respect each trigger and delay.
 const due=new Map(),displayed=new Set()
 function evaluateCampaigns(){
  offerLauncher()
  const boardOpen=dlg.open&&dlg.classList.contains('fsBoard')
  if(get('hideOffers',false)||!site.popup||params.get('gift')==='1'||document.hidden||$('memberGate').open||dlg.open&&!boardOpen||document.querySelector('.drop:not([hidden])'))return
  const now=Flash.now(),ready=[]
  for(const c of available()){
   const key=campaignKey(c)
   if(c.trigger==='manual'||displayed.has(key)||dismissed(c)||c.trigger==='scroll'&&scrollY<innerHeight*.52)continue
   if(!due.has(key))due.set(key,now+Math.max(0,Math.min(90,Number(c.delay)||0))*1000)
   if(now>=due.get(key)){ready.push(c);displayed.add(key)}
  }
  if(!ready.length)return
  if(boardOpen)Flash.append(ready)
  else if(!seenPop)Flash.board(ready,true)
 }
 evaluateCampaigns()
 document.addEventListener('visibilitychange',evaluateCampaigns)
 setInterval(evaluateCampaigns,1000)
}
function offerShow(c){
 if(!c)return Flash.board(available())
 if(c.kind==='flash')return Flash.board([c])
 seenPop=true;currentPromo=c;Club.metric('offer.'+c.id)
 rememberOffer(c)
 const allLive=available()
 const tabs=allLive.length>1?`<div class="moreDeals">${allLive.map((x,i)=>b(esc(x.label[lang]||x.label[0]||String(i+1)),'offerShow(available()['+i+'])',x===c?'selected':'')).join('')}</div>`:''
 const off=c.kind==='percent'?c.amount+'%':c.kind==='fixed'?money(c.amount):''
 const terms=off?`<p class="dealTerms">${t('Discount','වට්ටම','தள்ளுபடி')} · ${off} ${c.min?' · '+t('Minimum','අවම මුදල','குறைந்தபட்சம்')+' '+money(c.min):''} · ${t('Products only','නිෂ්පාදන සඳහා පමණි','பொருட்களுக்கு மட்டும்')}</p>`:''
 const closing=c.end?`<small>${t('Ends','අවසන් දිනය','முடிவு')} · ${esc(c.end.replace('T',' '))} (LK)</small>`:''
 const later=t('Maybe later','පසුව බලන්න','பிறகு பார்க்கலாம்')
 const closeTxt=t('Close offer','දීමනාව වසන්න','சலுகையை மூடவும்')
 dismiss()
 dlg.className='dealBox'
 dlg.innerHTML=`<button class="dealClose" aria-label="${closeTxt}" onclick="shut()" autofocus>${icon('close')}</button>
 <img class="dealImage" src="${artSrc(c.img,'media/hamper.webp')}" alt="">
 <div class="dealCopy">${tabs}<div class="dealLabel">${badgeTag} ${copyOr(c.label,offerLabel())}</div>
 <h2 id="promoTitle">${copyOr(c.title,offerLabel())}</h2>
 <p>${copyOr(c.body,'')}</p>${terms}${closing}${site.club.play?Club.link('play',tr(ClubData.labels.play),'ccGameLink'):''}
 <div class="dealActions">${b(copyOr(c.cta,N()[1]),'claimOffer()','primary') +b(later,'shut()','dealLater')}</div></div>`
 dlg.setAttribute('aria-labelledby','promoTitle')
 // A refreshed live preview must not take focus away from the editor field.
 let focusBefore=null
 if(isPreview)try{focusBefore=window.parent.document.activeElement}catch{}
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 if(isPreview&&focusBefore?.matches('input,textarea,select,button'))focusBefore.focus({preventScroll:true})
 else dlg.querySelector('.dealClose').focus({preventScroll:true})
}
function claimOffer(){
 const c=currentPromo
 if(isPreview){shut();storeGo(c.action);return}
 if(!c||!activeCampaign(c)){shut();return offerLauncher()}
 if(c.kind!=='notice'&&Member.block('offer',claimOffer))return
 if(c.kind!=='notice')Club.metric('claim.'+c.id)
 if(c.kind!=='notice'){
  selectedOffer=campaignKey(c);set('appliedCampaign',selectedOffer)
  toast(t('Offer applied','දීමනාව යෙදුවා','சலுகை சேர்க்கப்பட்டது'))
 }
 shut();storeGo(c.action)
}
function discountFor(total,qty=count(),contents=bag,copies=1){return Flash.best(Club.deals(total,baseDiscount(total),qty),contents,copies)}
function baseDiscount(total){
 if(!Member.active())return null
 const key=selectedOffer||get('appliedCampaign','')
 const c=available().find(x=>campaignKey(x)===key&&x.kind!=='notice'&&x.kind!=='flash')
 if(!c)return null
 const value=c.kind==='fixed'?c.amount:Math.round(total*c.amount/100)
 const discount=total>=c.min?Math.min(total,Math.max(0,value)):0
 return {key,label:c.label[0],name:tr(c.label),min:c.min,discount}
}
function itemSubtotal(total){
 return '<div class="fsSubtotal"><span>'+t('Original subtotal','මුල් එකතුව','அசல் மொத்தம்')+'</span><b>'+money(total)+'</b></div>'
}
function dealLine(deal){
 if(!deal)return ''
 return Flash.breakdown(deal)+`<div class="dealRow"><span>${badgeTag} ${deal.name}</span><strong>${deal.discount?'−'+money(deal.discount):t('Minimum','අවම මුදල','குறைந்தபட்சம்')+' '+money(deal.min)}</strong></div>`
}
function saveDeal(deal){
 if(!deal?.discount)return null
 return {key:deal.key,label:deal.label,discount:deal.discount,...(deal.key==='flash'?{lines:deal.lines.map(l=>({...l,name:P[l.i].name}))}:{})}
}
function usedDeal(deal){
 if(deal?.discount&&deal.key!=='flash'){Club.consume(deal);selectedOffer=null;set('appliedCampaign','')}
}
