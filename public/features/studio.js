// Administration only. Drafts remain local until explicitly published.
if(SiteModel.studio) (function(){
 const $id=id=>document.getElementById(id),E=BK.escape,live=SiteModel.live
 let revision=live.revision,source=SiteModel.defaults(live.content)
 let saved=BK.get('editorDraft',null),draft=structuredClone(saved&&saved.revision===revision?SiteModel.defaults(saved.data):source)
 let changed=!!saved&&saved.revision===revision,conflict=!!saved&&saved.revision!==revision,lang=0,handset=false,mode=draft.theme,sel=0,pick=0,catIndex=0,bl=0
 let wait,busy=false,section='home'
 const query=new URLSearchParams(location.search)
 const tabs=[
 ['features','Customer features','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 ['insights','Activity & reviews','M4 3v18h17M8 16v-5m5 5V6m5 10v-4'],
 ['site','General','M3 4h18v16H3zM3 9h18M9 10v10'],
 ['style','Appearance','M12 3a9 9 0 0 0 0 18q3 0 2-3t3-3q5 0 4-5a9 9 0 0 0-9-7ZM8 9v1m5-4v1m4 3v1M7 14v1'],
 ['nav','Navigation','M3 6h18M3 12h18M3 18h18'],
 ['home','Homepage','M3 11L12 3l9 8v10h-7v-6h-4v6H3z'],
 ['blocks','Sections','M3 3h18v6H3zM3 13h8v8H3zM15 13h6v8h-6z'],
 ['catalog','Catalog','M4 6l8-3 8 3v12l-8 3-8-3zM4 6l8 4 8-4M12 10v11'],
 ['recipes','Recipe book','M12 6C8 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 2v14'],
 ['gifts','Gifting','M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C4 8 4 3 8 3Q10 3 12 8Q14 3 16 3C20 3 20 8 12 8'],
 ['offers','Offers & popups','M3 3h9l9 9-9 9-9-9zM8 8v.4'],
 ['flash','Flash sales','M13 2 4 14h7l-1 8L20 9h-8z'],
 ['footer','Story & footer','M3 5h18v14H3zM3 14h18M8 14v5'],
 ['versions','History','M3 11a9 9 0 1 1 3 8M3 4v7h6M12 7v6l4 2']
 ]
 let tab=tabs.some(v=>v[0]===query.get('studio'))?query.get('studio'):'site'
 if(tab==='features'&&query.get('feature')==='kitchen')tab='recipes'
 const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
 const obj=(path)=>path.split('.').reduce((o,k)=>o[k],draft)
 const assign=(p,v)=>{const a=p.split('.'),key=a.pop();a.reduce((o,k)=>o[k],draft)[key]=v}
 const btn=(text,act,cl='')=>`<button type="button" class="${cl}" data-act="${E(act)}">${text}</button>`
 const input=(label,path,type='text',max=90,opts='')=>`<label class="cField"><span>${label}</span><input type="${type}" data-path="${path}" value="${E(obj(path)??'')}" maxlength="${max}" ${opts}></label>`
 const num=(l,p,max=9999999,min=0)=>input(l,p,'number',10,`min="${min}" max="${max}" step="1"`)
 const multi=(l,p,n=300)=>`<label class="cField"><span>${l}</span><textarea data-path="${p}" maxlength="${n}" rows="3">${E(obj(p)||'')}</textarea></label>`
 const trn=(l,p,max=66)=>max>100?multi(l,p+'.'+lang,max):input(l,p+'.'+lang,'text',max)
 const check=(l,p)=>`<label class="cCheck"><span>${l}</span><input type="checkbox" data-path="${p}" ${obj(p)?'checked':''}></label>`
 const options=(list,v)=>list.map(([i,l])=>`<option value="${E(i)}" ${String(v)===String(i)?'selected':''}>${E(l)}</option>`).join('')
 const select=(l,p,list)=>`<label class="cField"><span>${l}</span><select data-path="${p}" ${typeof obj(p)==='number'?'data-number':''}>${options(list,obj(p))}</select></label>`
 const switcher=(l,id,list,v)=>`<label class="cField"><span>${l}</span><select data-switch="${id}">${options(list,v)}</select></label>`
 const hint=s=>`<p class="cNote">${s}</p>`
 const title=s=>`<h3>${s}</h3>`
 const pair=(a,b)=>`<div class="cPair">${a}${b}</div>`
 const languages=[[0,'English'],[1,'සිංහල'],[2,'தமிழ்']]
 const Lang=()=>`<div class="cLang">${languages.map(([k,l])=>btn(l,'lang:'+k,k===lang?'sel':'')).join('')}</div>`
 const items=()=>draft.products.map((p,i)=>[i,p.name[0]||'New product'])
 const categories=()=>draft.categories.map((p,i)=>[i,p[0]||'New category'])
 const destinations=()=>[['catalog','Shop all'],['flash','Flash sales'],['gift','Send a gift'],['tour','Tasting tour'],['story','Our story'],['trio','Build a trio'],...categories().map(([i,l])=>['category-'+i,'Category · '+l]),...items().map(([i,l])=>['product-'+i,'Product · '+l])]
 const photos=[['media/0.jpeg','Bim Ketha logo'],['media/1.jpeg','Tea hills'],['media/valley.webp','Day valley'],['media/moon.webp','Moonlight'],['media/reserve.webp','Reserve lineup'],['media/hamper.webp','Gift hamper'],['media/giftpack.webp','Gift box'],['media/family.webp','Pantry collection'],...[0,1,2].map(i=>['media/scene'+i+'.webp',['Tea','Pepper','Cinnamon'][i]+' scene']),...BK.items.slice(0,12).map(p=>[p.img,p.name[0]])]
 function imagePick(label,p){
  const src=obj(p),list=photos.some(x=>x[0]===src)?photos:[...photos,[src,'Uploaded image']]
  return `<div class="cImage"><img alt="" src="${E(SiteModel.photo(src))}"><div>${select(label,p,list)}<label class="upload">Upload image<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${p}"></label></div></div>`
 }
 document.title='Website editor · BIM KETHA'
 const canvas=$id('cCanvas'),frame=$id('custView'),fields=$id('cFields')
 function notice(text,bad=false){
  const n=$id('cNotice');n.hidden=!text;n.textContent=text;n.classList.toggle('negative',bad)
  clearTimeout(n.timer)
  if(text&&!bad)n.timer=setTimeout(()=>{n.hidden=true},4400)
 }
 function status(){
  $id('cStatus').textContent=busy?'Working…':conflict?'Draft conflict':changed?'Draft saved locally':'Published'
  $id('cVersion').textContent='Live version '+revision
  document.querySelector('.cmsBar .cPublish').disabled=busy||conflict||!changed
 }
 function confirmAction(heading,text,action,ok='Confirm'){
  if(busy)return
  $id('cDTitle').textContent=heading;$id('cDText').textContent=text
  $id('cConfirm').textContent=ok
  $id('cConfirm').onclick=()=>{$id('cDialog').close();action()}
  $id('cDialog').showModal()
 }
 function fit(){
  const w=handset?390:1366,h=handset?844:875
  const zoom=Math.max(.03,Math.min(1,(canvas.clientWidth-30)/w,(canvas.clientHeight-32)/h))
  const device=$id('cDevice')
  device.style.width=w*zoom+'px';device.style.height=h*zoom+'px'
  frame.style.cssText='width:'+w+'px;height:'+h+'px;transform:scale('+zoom+')'
 }
 function preview(test=false){
  clearTimeout(wait)
  const sample=tab==='recipes'?RecipeBook.preview(draft,editingRecipe?bookNo:-1):draft
  try{sessionStorage.setItem('bim08.studioPreview',JSON.stringify(sample))}catch{return notice('Preview storage is full. Free space and try again.',true)}
  const args=new URLSearchParams({preview:'1',lang,theme:mode,section:tab==='catalog'?'catalog':tab==='gifts'?'gift':tab==='footer'?'footer':tab==='blocks'||tab==='style'?section:'home',rev:Date.now()})
  if(tab==='recipes'){
   args.set('discover',editingRecipe?'recipe':'kitchen')
   if(editingRecipe)args.set('item',bookNo)
  }
  if(tab==='offers'){
   if(test===true)args.set('section','offers')
   else if(draft.campaigns[sel])args.set('popup',draft.campaigns[sel].id)
  }
  if(tab==='flash'&&draft.flashSales[saleNo]){
   args.set('sale',draft.flashSales[saleNo].id)
   args.set('section','flash')
  }
  if(tab==='features'){
   if(feature==='seasons'&&testDate)args.set('seasonDate',testDate)
   if(test===true&&feature!=='marketing'&&feature!=='access'&&feature!=='seasons'&&draft.club[feature]){
    args.set('discover',feature)
    if(feature==='passport')args.set('item',lotNo)
   }else if(feature==='access'){args.set('section','discover');args.set('guest','1');if(test===true)args.set('discover','explore')}else if(feature==='marketing')args.set('section','discover')
  }
  frame.src='/?'+args
  fit()
 }
 function record(refresh=true){
  changed=true
  if(!conflict&&!BK.set('editorDraft',{revision,data:draft}))notice('Draft is in memory only. Local storage is full.',true)
  status()
  clearTimeout(wait)
  if(refresh)wait=setTimeout(preview,430)
 }
 let feature=['access','seasons'].includes(query.get('feature'))?query.get('feature'):'assistant',lotNo=0,bookNo=0
 const featureNames={access:'Sign-in rules',assistant:'AI shopping assistant',designer:'Gift designer',play:'Games & smart offers',passport:'Product passports',kitchen:'Recipe book',plans:'Subscriptions',delivery:'Delivery',community:'Community',seasons:'Seasonal themes',mobile:'Mobile app',marketing:'Marketing & homepage'}
 const themeOpts=Object.entries(ClubData.themes).map(([k,n])=>[k,n[0]])
 const seasonClock=Number.isFinite(live.serverTime)?live.serverTime-Date.now():0
 const localDay=()=>SeasonCalendar.today(Date.now()+seasonClock)
 let testDate=''
 function dateBadge(){
  const f=draft.club,date=testDate||localDay()
  const match=f.seasons?SeasonCalendar.resolve(f.calendar,date):null
  return E(!f.seasons?'Disabled':ClubData.themes[match?.type||'classic'][0])+' · '+SeasonCalendar.format(date)
 }
 function missingDates(){
  const year=Number((testDate||localDay()).slice(0,4))
  const missing=['lantern','light'].filter(k=>!draft.club.calendar.some(r=>r.type===k&&Number(r.year)===year&&SeasonCalendar.valid(r)))
  return missing.length?hint('No '+missing.map(k=>ClubData.themes[k][0]).join(' or ')+' dates for '+year+'.'):''
 }
 function updateCalendar(){
  const f=draft.club, match=f.seasons?SeasonCalendar.resolve(f.calendar,testDate||localDay()):null
  $id('bkMatch').textContent=dateBadge()
  $id('bkMissing').innerHTML=missingDates()
  for(const row of fields.querySelectorAll('[data-calendar-index]')){
   const i=Number(row.dataset.calendarIndex)
   row.classList.toggle('bkSelected',match?.index===i)
   row.querySelector('.bkInvalidDate').hidden=SeasonCalendar.valid(f.calendar[i])
  }
 }
 function seasonControls(f){
  const year=Number(localDay().slice(0,4))
  const today=testDate||localDay()
  const match=f.seasons?SeasonCalendar.resolve(f.calendar,today):null
  const years=Array.from({length:13},(_,i)=>String(year+i-1))
  const event=(r,i)=>{
   const path='club.calendar.'+i+'.',moving=SeasonCalendar.moving(r.type)
   const options=[...new Set([...years,r.year])].filter(Boolean).sort().map(x=>[x,x])
   if(!moving)options.unshift(['','Every year'])
   const valid=SeasonCalendar.valid(r)
   return '<div data-calendar-index="'+i+'" class="fCal bkEvent'+(match?.index===i?' bkSelected':'')+'">'+
     pair(select('Theme',path+'type',themeOpts),select('Year',path+'year',options))+
     pair(input('Start · MM-DD',path+'start','text',5,'placeholder="MM-DD"'),input('End · MM-DD',path+'end','text',5,'placeholder="MM-DD"'))+
     '<div class="bkInvalidDate" '+(valid?'hidden':'')+'>'+hint('Enter valid month and day values.')+'</div>'+
     '<div class="bkDateButtons">'+btn('Preview date','seasonTest:'+i)+btn('Remove','seasonDel:'+i,'danger')+'</div></div>'
  }
  const active=f.calendar.map((r,i)=>({r,i})).sort((a,b)=>{
   const next=r=>SeasonCalendar.example(r,localDay())||'9999-12-31'
   const first=next(a.r),second=next(b.r)
   const expired=r=>r.year&&(Number(r.year)+Number(r.start>r.end))+'-'+r.end<localDay()?1:0
   return expired(a.r)-expired(b.r)||first.localeCompare(second)
  })
  return '<div class="bkDatePreview"><b id="bkMatch">'+dateBadge()+'</b>'+
    '<label class="cField"><span>Preview date · Sri Lanka</span><input type="date" data-switch="seasonDate" value="'+E(today)+'"></label>'+
    '<div class="bkDateButtons">'+btn('Today','seasonToday')+btn('View preview','featureTest')+'</div>'+
    hint('This date only changes the preview. The shop follows the Sri Lanka calendar automatically.')+'</div>'+
    check('Seasonal animation','club.previewMotion')+
    select('Motion speed','club.motion',[[.6,'Gentle'],[1,'Natural'],[1.5,'Fast']])+
    title('Theme calendar')+
    hint('Both dates are included. Use 12-28 to 01-02 to cross New Year. Dated events take priority over annual themes. Only one animation plays at a time.')+
    hint('Vesak and Deepavali need separate dates each year. The default calendar includes 2026 and 2027.')+
    '<div id="bkMissing">'+missingDates()+'</div>'+
    btn('+ Add season','seasonAdd','cAdd')+
    active.map(({r,i})=>event(r,i)).join('')
 }
 function normalize(){
  draft.club=ClubData.merge(draft.club)
  draft.flashSales??=structuredClone(source.flashSales)
  while(draft.club.lots.length<draft.products.length)draft.club.lots.push(ClubData.lot(draft.club.lots.length))
  if(!draft.club.recipes[bookNo]||draft.club.recipes[bookNo].archived){bookNo=0;editingRecipe=false}
  if(!draft.products[lotNo])lotNo=0
 }
 function featurePanel(){
  normalize()
  const f=draft.club,field=(name,label)=>check(label,'club.'+name),number=(name,label,max=9999999,min=0)=>num(label,'club.'+name,max,min)
  const head=`<div class="fTabs">${Object.entries(featureNames).map(([k,l])=>btn(l,'feature:'+k,feature===k?'sel':'')).join('')}</div>`+title(featureNames[feature])+(feature==='marketing'||feature==='access'?'':field(feature,'Show to customers'))
  let html=''
  if(feature==='access')html=hint('Members-only features stay visible with a lock. Signing in returns the shopper to the selected action.')+
   title('Require shop sign-in')+field('memberAssistant','Use the shopping assistant')+field('memberCommunity','Read community posts')+
   title('Always protected')+hint('Checkout, gift design, personal greetings, saved items, subscriptions, daily rewards, offer claims, order tracking, partner applications, posting and voting require a signed-in shop account.')+
   title('Guest browsing')+hint('Products, search, bag, recipe reading, product passports and offer previews stay accessible. The preview uses sample data.')
  if(feature==='access')html+=title('Customer identity')+
   hint('This browser simulates account, provider, verification and device flows. No real credentials or emails are used.')+
   '<a class="cLink" href="admin.html#customers">View customer accounts</a>'
  if(feature==='assistant')html=Lang()+trn('Welcome message','club.intro',93)+number('limit','Suggested budget · LKR',9999999,1)+select('Recommended first','club.featured',items())+field('voice','Voice input when supported')+hint('Runs locally. Ranks products in the current catalog, works out budgets and opens recipes or order status. No external API key.')
  if(feature==='designer')html=check('Accept gifts','gifts')+select('Default ribbon','club.ribbon',[[0,'Pine'],[1,'Berry'],[2,'Gold'],[3,'Ocean']])+field('group','Allow group gifting')+field('media','Allow sample media attachments')+field('share','Enable sharing links')+hint('Shared design links omit addresses and greetings. Greeting files require the same private account.')+btn('Packaging, images & rates','tab:gifts','cAdd')
  if(feature==='play')html=select('Daily game','club.game',[['both','Wheel or scratch'],['spin','Wheel'],['scratch','Scratch']])+pair(number('prize','Max reward %',100,1),number('min','Minimum · LKR'))+field('free','Free delivery target')+number('goal','Free delivery from · LKR',99999999,1)+pair(number('bulkQty','Quantity from',99,2),number('bulk','Bulk offer %',100))+hint('A zero bulk rate disables it. The largest eligible product discount wins. The daily game is a browser-local demo.')+btn('Manage scheduled popups','tab:offers','cAdd')
  if(feature==='passport'){
   const path='club.lots.'+lotNo+'.'
   html=switcher('Product','lot',items(),lotNo)+field('scan','In-app scanner where supported')+input('Unique batch code',path+'code','text',42)+select('Record status',path+'status',[['sample','Sample'],['record','On file'],['hold','On hold']])+Lang()+trn('Origin',path+'origin')+trn('Ingredients',path+'ingredients',240)+trn('Storage',path+'storage',220)+trn('Quality notes',path+'note',260)+input('Date packed',path+'packed','date')+input('Best before',path+'expiry','date')+hint('One display batch per product. A matching code shows the record. It cannot prove a pack is genuine. Use documented product details only.')+btn('Save QR as SVG','downloadQr','cAdd')
  }
  if(feature==='plans')html=field('auto','Prepare due refills automatically')+select('Default interval','club.days',[7,14,30,60].map(n=>[n,n+' days']))+hint('Refills are prepared when the shop or subscription list is opened. No card is charged. Customers can edit, skip, pause or cancel.')
  if(feature==='delivery')html=number('shipping','Home delivery · LKR')+field('pickup','Enable pickup')+field('sameday','Offer today for standard orders')+Lang()+trn('Pickup location','club.zone',60)+[1,2,3].map(i=>input('Delivery window '+i,'club.slot'+i,'text',32)).join('')+hint('Gift shipping stays in Gifting. Advance demo orders from Orders in this browser.')+'<a href="admin.html#orders">Manage orders</a>'
  if(feature==='community')html=field('share','Show sharing controls')+field('media','Enable sample photos & greetings')+Lang()+f.poll.map((_,i)=>trn('Vote choice '+(i+1),'club.poll.'+i,42)).join('')+hint('Votes stay tied to the choice position. Submitted reviews, recipes, questions and ideas require approval.')+btn('Moderate posts','tab:insights','cAdd')
  if(feature==='seasons')html=seasonControls(f)
  if(feature==='mobile')html=field('offline','Cache catalog for offline use')+hint('The bottom navigation appears on phone screens. Installs depend on browser support. Only product names, sizes, prices and images are stored in the offline catalog.')
  if(feature==='marketing'){
   const opts=Object.entries(featureNames).filter(x=>x[0]!=='marketing'&&x[0]!=='access')
   html=field('analytics','Collect aggregate activity')+field('showcase','Show photo links on homepage')+f.modules.map((k,i)=>select('Photo link '+(i+1),'club.modules.'+i,opts)).join('')+title('Homepage A/B test')+field('test','Test a second shop button label')+Lang()+trn('Variant B','club.alt',32)+hint('Label A uses the original homepage action. Each browser keeps its assigned label. Counts are cumulative.')+btn('Open activity & moderation','tab:insights','cAdd')
  }
  if(feature==='seasons')return head+html
  return head+html+btn(feature==='access'?'Preview as guest':'Preview this feature','featureTest','cAdd')
 }
 function featureCheck(){
  const f=draft.club
  if(f.calendar.some(r=>!SeasonCalendar.valid(r)))return 'Check the theme calendar. Enter valid MM-DD dates and a year for Vesak and Deepavali.'
  if(f.calendar.length>=500)return 'The theme calendar supports up to 499 events.'
  if(f.lots.some(x=>!x.code.trim()||x.expiry&&x.packed&&x.expiry<x.packed)||new Set(f.lots.map(x=>x.code.trim().toLowerCase())).size!==f.lots.length)return 'Check unique batch codes and dates.'
  const problem=RecipeBook.problem(f.recipes);if(problem)return problem
  if(!f.slot1.trim()||f.test&&!f.alt[0].trim()||f.poll.some(v=>!v[0].trim()))return 'Check delivery window 1, poll options and the test label.'
  return ''
 }
 async function manage(path='activity',body){
  return window.BimLocal.community(path,body)
 }
 let feed=[]
 async function activity(){
  const el=$id('fData')
  if(!el)return
  el.textContent='Loading…'
  try{
   const {posts,counts,plans,votes}=await manage()
   if(!el.isConnected)return
   feed=posts
   const line=(l,v)=>`<div class="fLine"><span>${E(l)}</span><b>${E(v)}</b></div>`
   const n=l=>counts.find(x=>x.event===l)?.hits||0
   const trial=['A','B'].map(k=>line('Label '+k+' · clicks / views',n('click'+k)+' / '+n('hero'+k))).join('')
   const labels={visit:'Shop opens',bag:'Add actions',assistant:'Assistant requests',gift:'Demo gifts',checkout:'Demo checkouts',spin:'Daily plays',subscribe:'Refill saves',claim:'Claims',offer:'Popup views',passport:'Passports',scan:'Batch lookups',recipe:'Recipe views',review:'Post submissions',vote:'Votes cast',share:'Share actions'}
   el.innerHTML=title('Moderation')+hint('Approvals and replies take effect immediately. Use sample data only.')+(posts.map((p,i)=>`<article class="fCal"><b>${E(p.kind)} · ${E(p.state)}</b><p>${E(draft.products[p.item]?.name[0]||'')} ${'★'.repeat(p.score)}</p><p>${E(p.comment)}</p>${p.media?'<img width="120" alt="" src="'+E(SiteModel.photo(p.media))+'">':''}<textarea id="reply${i}" aria-label="Reply" placeholder="Reply" maxlength="400">${E(p.reply)}</textarea><div class="cCommands">${btn('Approve & save','approve:'+i)}${btn('Hide','hidePost:'+i)}</div></article>`).join('')||hint('No submissions yet.'))+
    title('Active subscriptions')+(plans.map(p=>line(p.status,p.n)).join('')||hint('No subscriptions yet.'))+title('Poll results')+draft.club.poll.map((v,i)=>line(v[0],votes.find(x=>x.choice===i)?.n||0)).join('')+title('Cumulative activity')+hint('Live storefront counts only. Preview activity is excluded.')+Object.entries(labels).map(([k,l])=>line(l,counts.filter(x=>x.event.split('.')[0]===k).reduce((a,b)=>a+b.hits,0))).join('')+title('A/B performance')+trial+title('Promotion activity')+draft.campaigns.map(p=>line(p.label[0]+' · claims / views',n('claim.'+p.id)+' / '+n('offer.'+p.id))).join('')+title('Batch lookups')+draft.products.map((p,i)=>line(p.name[0],n('scan.'+i))).join('')
  }catch(e){el.textContent=e.message}
 }
 function featureAction(key,arg,i){
  const f=draft.club
  if(key==='feature'&&arg==='kitchen'){selectTab('recipes');return true}
  if(key==='feature'){feature=arg;if(feature==='mobile'){handset=true;action('phone')}renderTab();fields.scrollTop=0;return true}
  if(key==='seasonToday'){testDate='';renderTab();return true}
  if(key==='seasonTest'){
   const target=SeasonCalendar.example(f.calendar[i],localDay())
   if(!target){notice('Check the dates first.',true);return true}
   testDate=target
   renderTab()
   if(f.seasons&&SeasonCalendar.resolve(f.calendar,target)?.index!==i)notice('Another calendar entry takes priority on this date.',true)
   if(innerWidth<=900&&!document.body.classList.contains('viewPreview'))action('mobilepreview')
   return true
  }
  if(key==='featureTest'){preview(true);if(innerWidth<=900&&!document.body.classList.contains('viewPreview'))action('mobilepreview');return true}
  if(key==='activity'){activity();return true}
  if(key==='approve'||key==='hidePost'){
   manage('moderate',{id:feed[i].id,state:key==='approve'?'approved':'hidden',reply:$id('reply'+i).value}).then(()=>{notice('Moderation saved.');activity()}).catch(e=>notice(e.message,true));return true
  }
  if(key==='downloadQr'){
   const code=f.lots[lotNo].code
   const q=new QREncoder(-1,0);q.addData(location.origin+'/?'+new URLSearchParams({discover:'passport',batch:code}));q.make()
   const n=q.getModuleCount();let path=''
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))path+='M'+(4+x)+' '+(4+y)+'h1v1h-1z'
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}"/></svg>`],{type:'image/svg+xml'}));a.download='BIM-KETHA-'+code+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return true
  }
  if(key==='seasonAdd'){
   const date=testDate||localDay()
   f.calendar.unshift({type:'midnight',year:date.slice(0,4),start:date.slice(5),end:date.slice(5)})
   record(false);renderTab()
   fields.querySelector('[data-path="club.calendar.0.type"]')?.focus()
   return true
  }
  else if(key==='seasonDel')f.calendar.splice(i,1)
  else return false
  record(false);renderTab();return true
 }

 // Hidden and archived recipes keep their index so existing bookmarks never change dishes.
 let editingRecipe=false,recipeFilter='book',recipeQuery='',ingredientQuery=''
 const linkedCount=n=>n+(n===1?' product linked':' products linked')
 const recipeTitle=(r,i)=>RecipeBook.text(r,'name',lang)||'Untitled recipe '+(i+1)
 function dishArt(r){
  if(r.img)return '<img class="rbThumb" alt="" src="'+E(SiteModel.photo(r.img))+'">'
  return '<span class="rbThumb rbDish" style="background-position:'+Math.min(100,(Number(r.art)||0)*50)+'% center" aria-hidden="true"></span>'
 }
 function recipeRows(){
  const term=recipeQuery.toLowerCase().trim()
  const list=draft.club.recipes.map((r,i)=>({r,i})).filter(({r})=>{
   if(recipeFilter==='archive'?!r.archived:r.archived||recipeFilter==='hidden'&&r.on)return false
   return [...r.name,...r.pantry].join(' ').toLowerCase().includes(term)
  })
  if(!list.length)return hint(term?'No matching recipes.':recipeFilter==='archive'?'No archived recipes.':recipeFilter==='hidden'?'No hidden recipes.':'Add a recipe to get started.')
  return list.map(({r,i})=>{
   const state=r.archived?'Archived':!r.on?'Hidden':!RecipeBook.languages(r).length?'Incomplete':draft.club.kitchen?'Enabled':'Book off'
   const langs=RecipeBook.languages(r).map(l=>['EN','සිං','தமிழ்'][l]).join(' · ')
   const caption='<span class="rbCaption"><b>'+E(recipeTitle(r,i))+'</b><small>'+r.time+' min · '+r.serves+(r.serves===1?' serving':' servings')+'</small><small><strong>'+state+'</strong>'+(langs?' · '+langs:'')+'</small></span>'
   return r.archived?'<div class="rbRow">'+dishArt(r)+caption+btn('Restore','rbRestore:'+i,'cLink')+'</div>':
    btn(dishArt(r)+caption+'<span class="rbEdit">Edit</span>','rbEdit:'+i,'rbRow')
  }).join('')
 }
 function shopLinks(){
  const r=draft.club.recipes[bookNo]
  const term=ingredientQuery.toLowerCase().trim()
  return items().filter(([i])=>draft.products[i].name.join(' ').toLowerCase().includes(term)).map(([i,l])=>{
   const p=draft.products[i],reason=Sales.reason(draft,i,stockTime())
   return '<label class="rbProduct"><input type="checkbox" data-ing="'+i+'" '+(r.items.includes(i)?'checked':'')+'><img alt="" src="'+E(SiteModel.photo(p.img))+'"><span>'+E(l)+'<small>'+E(p.size)+(reason?' · '+reason:'')+'</small></span></label>'
  }).join('')||hint('No matching products.')
 }
 function recipeListField(label,path,key,example){
  const value=RecipeBook.parts(obj(path+key+'.'+lang)).join('\n')
  return '<label class="cField"><span>'+label+'</span><textarea data-path="'+path+key+'.'+lang+'" rows="'+(key==='method'?6:4)+'" maxlength="4500" placeholder="'+E(example)+'">'+E(value)+'</textarea></label>'
 }
 function recipePanel(){
  const f=draft.club,r=f.recipes[bookNo]
  const visibility=check('Show recipe book on website','club.kitchen')
  const status=f.kitchen?'':hint('The book is hidden from customers. You can still preview and edit recipes here.')
  if(!editingRecipe||!r){
   return '<div class="rbPanel">'+btn('+ Add recipe','addRecipe','rbPrimary')+visibility+status+
    '<label class="cField"><span>Search recipes</span><input type="search" id="rbSearch" value="'+E(recipeQuery)+'" placeholder="Recipe or ingredient"></label>'+
    '<div class="fTabs rbTabs">'+[['book','Recipes'],['hidden','Hidden'],['archive','Archived']].map(([k,label])=>btn(label,'rbFilter:'+k,k===recipeFilter?'sel':'')).join('')+'</div>'+
    '<div id="rbList">'+recipeRows()+'</div>'+hint('Use Publish changes to update the customer recipe book.')+
    '<a class="rbOpen" target="_blank" rel="noopener" href="/?discover=kitchen">Open published recipe book</a></div>'
  }
  const path='club.recipes.'+bookNo+'.'
  return '<div class="rbPanel"><div class="rbBar">'+btn('All recipes','rbBack','cLink')+btn('Done','rbDone','rbDone')+'</div>'+
   (!f.kitchen?visibility+status:'')+check('Show this recipe after publishing',path+'on')+
   Lang()+trn('Recipe name',path+'name',86)+pair(num('Minutes',path+'time',500,1),num('Servings',path+'serves',50,1))+
   hint('Enter the name, ingredients and steps in at least one language. Other translations are optional.')+
   recipeListField('Ingredients · one per line',path,'pantry','2 tsp black tea\n1 cinnamon quill')+
   recipeListField('Instructions · one step per line',path,'method','Bring the water to a boil.\nAdd the tea and cinnamon.')+
   title('Recipe photo')+'<div class="rbCover">'+dishArt(r)+'<div><label class="rbUpload">Upload photo<input type="file" data-upload="'+path+'img" accept="image/jpeg,image/png,image/webp"></label><small>JPG, PNG or WebP up to 3 MB</small></div></div>'+
   '<div class="rbPhotos">'+[0,1,2].map(i=>btn(dishArt({art:i})+'<span>'+['Milk tea','Iced tea','Pudding'][i]+'</span>','rbArt:'+i,!r.img&&r.art===i?'sel':'')).join('')+'</div>'+
   title('Shop the recipe')+hint('Choose the packs customers can add to their bag. Hidden products and held or expired batches are excluded.')+
   '<label class="cField"><span>Find products</span><input type="search" id="rbProducts" value="'+E(ingredientQuery)+'" placeholder="Search catalog"></label><div id="rbChoices">'+shopLinks()+'</div>'+
   '<p class="cNote" id="rbCount">'+linkedCount(r.items.length)+'</p>'+
   btn('Done','rbDone','rbPrimary')+hint('Edits are saved in your local draft. Publish changes to update the website.')+
   '<div class="rbBar">'+btn('Duplicate','rbDuplicate')+btn('Archive recipe','rbArchive','danger')+'</div></div>'
 }
 function recipeAction(key,arg,i){
  if(key!=='addRecipe'&&!key.startsWith('rb'))return false
  const list=draft.club.recipes
  if(key==='rbFilter'){
   recipeFilter=arg;recipeQuery='';renderTab(false);return true
  }
  if(key==='rbEdit'){bookNo=i;editingRecipe=true;ingredientQuery='';lang=RecipeBook.languages(list[i])[0]??0}
  if(key==='rbArt'){
   list[bookNo].img='';list[bookNo].art=i
   record(false);renderTab();return true
  }
  if(key==='rbArchive'){
   const row=list[bookNo]
   confirmAction('Archive this recipe?',recipeTitle(row,bookNo)+' will leave the customer book after you publish. Restore it from Archived at any time.',()=>{
    RecipeBook.archive(row);editingRecipe=false;record(false);renderTab();fields.scrollTop=0
   },'Archive')
   return true
  }
  if(key==='rbRestore'){
   RecipeBook.restore(list[i]);recipeFilter='book';bookNo=i;editingRecipe=true;ingredientQuery='';lang=RecipeBook.languages(list[i])[0]??0
   record(false)
  }
  if(key==='rbDone'||key==='rbBack'){
   if(key==='rbDone'&&list[bookNo]?.on&&!RecipeBook.languages(list[bookNo]).length){
    notice('Complete the name, ingredients and steps in one language, or turn off visibility to keep an unfinished recipe.',true)
    return true
   }
   editingRecipe=false;recipeFilter='book';recipeQuery=''
  }
  if(key==='addRecipe'||key==='rbDuplicate'){
   if(list.length>=499){notice('The recipe book has reached its limit.',true);return true}
   const next=key==='addRecipe'?RecipeBook.create():structuredClone(list[bookNo])
   if(key==='rbDuplicate'){
    next.on=false
    next.name=next.name.map((v,l)=>v?v.slice(0,70)+[' copy',' පිටපත',' நகல்'][l]:'')
   }
   list.push(next);bookNo=list.length-1;editingRecipe=true;ingredientQuery='';recipeFilter='book'
   record(false)
  }
  notice('');renderTab();fields.scrollTop=0
  if(key==='rbRestore')notice('Restored as hidden. Enable it before publishing.')
  if(key==='addRecipe'||key==='rbDuplicate')fields.querySelector('[data-path^="club.recipes.'+bookNo+'.name."]')?.focus({preventScroll:true})
  return true
 }

 function general(){
  return input('Store name','brand','text',30)+imagePick('Logo','logo')+
   pair(select('Default language','locale',languages),select('Default theme','theme',[['light','Light'],['dark','Dark']]))+
   hint('Defaults apply to visitors without a saved preference.')+title('Header & navigation')+check('Language selector','showLang')+check('Light / dark switch','showTheme')+check('Search shortcut','showSearch')+check('Account shortcut','showAccount')+check('Our story','story')+check('Build a trio','trio')+check('Gift ordering','gifts')+title('Search & sharing')+input('Page title','pageTitle')+multi('Page description','description',180)
 }
 function styleTab(){
  return title('Store colours')+[['gold','Accent & buttons'],['paper','Light background'],['ink','Light text'],['night','Dark background']].map(([k,label])=>`<label class="cCheck swatch">${label}<span>${E(draft[k])}</span><input type="color" data-path="${k}" value="${E(draft[k])}"></label>`).join('')+
  select('Heading font','font',[['Reserve','Cormorant Garamond'],['Play','Playfair Display'],['Fraunces','Fraunces'],['DM','DM Sans']])+pair(num('Button radius (px)','corners',50),select('Desktop columns','columns',[[2,'Two'],[3,'Three'],[4,'Four']]))+title('Motion & sound')+check('Scroll and entrance animations','motion')+check('Leaves & light particles','plants')+check('Optional nature sounds','audio')+hint('Visitors who prefer reduced motion keep that preference.')
 }
 function navTab(){
  return Lang()+title('Menu labels')+hint('Leave labels blank to keep the original translations.')+trn('Shop','shopLabel',20)+trn('Our story','storyLabel',22)+trn('Send a gift','giftLabel',24)+title('Featured link')+trn('Link text · blank hides link','extraLabel',28)+select('Destination','extraAction',[['offers','Open offers'],...destinations()])+hint('Shown in the Shop menu, mobile menu and footer.')+title('More links')+check('Find an outlet','showOutlets')+check('Partnerships','showPartners')
 }
 function homeTab(){
  return Lang()+title('Homepage hero')+trn('Eyebrow','eyebrow')+trn('Headline','title',36)+trn('Highlighted words','accent',24)+trn('Button text','shopText',32)+select('Button destination','heroAction',destinations())+title('Photography')+imagePick('Day background','landscape')+imagePick('Night background','moon')+check('Show foreground products','showArt')+imagePick('Foreground image','art')+hint('Use a wide transparent PNG or WebP for foreground products. The original packshot includes clickable products.')+title('Announcement bar')+trn('Text · blank hides the bar','banner',94)+select('Destination','bannerAction',[['offers','Open offers'],...destinations()])
 }
 function blocksTab(){
  const s=draft.sections
  return hint('Arrange the homepage below the hero. The shop stays available.')+s.map((entry,i)=>`<div class="blockRow ${i===bl?'selected':''}">${btn(E(({tour:'Tasting tour',catalog:'Shop collection',gifts:'Gift banner'})[entry.id]||entry.title?.[0]||'Custom feature'),'block:'+i,'rowName')}${i?btn('Up','up:'+i):''}${i<s.length-1?btn('Down','down:'+i):''}</div>`).join('')+btn('+ Add image & text section','addBlock','cAdd')+blockFields(s[bl])
 }
 function blockFields(x){
  if(!x)return ''
  const k='sections.'+bl+'.'
  const base=title('Section settings')+(x.id==='catalog'?'':check('Show this section',k+'on'))+Lang()
  if(x.id==='tour')return base+trn('Tour title','tourTitle')+draft.tour.map((_,i)=>select('Featured product '+(i+1),'tour.'+i,items())).join('')
  if(x.id==='catalog')return base+trn('Collection heading','catalogTitle')+trn('Overline','catalogTag')
  if(x.id==='gifts')return base+giftCopy()
  return base+imagePick('Photo',k+'img')+check('Photo on right',k+'flip')+trn('Heading',k+'title')+trn('Description',k+'body',360)+trn('Button',k+'cta')+select('Destination',k+'action',destinations())+btn('Remove section','deleteBlock','danger')
 }
 function giftCopy(){return trn('Gift banner heading','giftTitle')+trn('Gift introduction','giftBody',270)}
 function giftTab(){
  return check('Allow gift orders','gifts')+title('Demo fees · LKR')+pair(num('Gift pack','giftpack'),num('Hamper','hamper'))+num('Delivery','delivery')+hint('Fees apply to new gift orders. Published orders retain their recorded amounts.')+imagePick('Gift pack','packPhoto')+imagePick('Hamper & banner','basketPhoto')+Lang()+giftCopy()
 }
 function footerTab(){return Lang()+trn('Footer message','footer',240)+title('Contact details')+input('Email','email','email')+input('Phone','phone','tel',30)+input('Social profile · https://','social','url',200)+title('Our story')+draft.storyPages.map((_,i)=>imagePick('Scene '+(i+1)+' photo','scene'+i)+trn('Scene '+(i+1),'storyPages.'+i,380)).join('')+hint('Blank story fields keep the original copy.')}
 function catalogTab(){
  const k='products.'+pick+'.',p=draft.products[pick],pos=draft.order.indexOf(pick)
  return switcher('Product','pick',items(),pick)+btn('+ New product','addProduct','cAdd')+Lang()+trn('Name',k+'name',50)+trn('Description',k+'desc',270)+imagePick('Product photo',k+'img')+pair(input('Size',k+'size','text',22),num('Price · LKR',k+'price',99999999,1))+select('Category',k+'cat',categories())+check('Hide from collection & search',k+'hidden')+
  btn('Create flash sale with this product','fsProduct:'+pick,'cAdd')+title('Collection order')+`<div class="cCommands">${btn('Move earlier','earlier')}<b>${pos+1} / ${draft.order.length}</b>${btn('Move later','later')}</div>`+
  title('Categories')+switcher('Edit category','category',categories(),catIndex)+trn('Category name','categories.'+catIndex,48)+btn('+ Add category','addCategory','cAdd')
 }

 // Sales use shared product indices. The separate browser-only POS examples never enter a release.
 let saleNo=0,stockQuery='',stockCategory=-1
 const moneyLK=n=>'Rs. '+n.toLocaleString('en-US')
 const stockTime=()=>Date.now()+seasonClock
 const statusOf=p=>!p.on?'Paused':p.end&&p.end<=nowLK()?'Ended':p.start&&p.start>nowLK()?'Scheduled':'Active'
 const salePath=()=> 'flashSales.'+saleNo+'.'
 function stockResults(){
  const term=stockQuery.trim().toLowerCase()
  return draft.order.filter(i=>{
   const p=draft.products[i]
   return (stockCategory<0||p.cat===stockCategory)&&[...p.name,p.size,...draft.categories[p.cat],draft.club.lots[i]?.code].join(' ').toLowerCase().includes(term)
  })
 }
 function stockRows(){
  const sale=draft.flashSales[saleNo]
  if(!sale)return ''
  return stockResults().map(i=>{
   const p=draft.products[i],reason=Sales.reason(draft,i,stockTime()),picked=sale.lines.some(l=>l.product===i)
   return '<label class="salePick"><input type="checkbox" data-stock="'+i+'" '+(picked?'checked':reason?'disabled':'')+'><img src="'+E(SiteModel.photo(p.img))+'" alt=""><span>'+E(p.name[0])+'<small>'+E(p.size)+' · '+moneyLK(p.price)+'</small><small>'+E(reason||draft.club.lots[i]?.code||'')+'</small></span></label>'
  }).join('')||hint('No matching products.')
 }
 function priceNote(row){
  const p=draft.products[row.product],off=Sales.saved(p.price,row)
  if(!off)return 'Choose a discount below the product price.'
  return '<s>'+moneyLK(p.price)+'</s> <b>'+moneyLK(p.price-off)+'</b><small>Save '+moneyLK(off)+' per pack</small>'
 }
 function saleLines(sale){
  return sale.lines.map((row,j)=>{
   const p=draft.products[row.product],k=salePath()+'lines.'+j+'.'
   const reason=Sales.reason(draft,row.product,stockTime())
   return '<div class="fCal saleLine"><div class="saleTitle"><img src="'+E(SiteModel.photo(p.img))+'" alt=""><b>'+E(p.name[0])+'<small>'+E(p.size)+'</small></b>'+btn('Remove','fsRemove:'+j,'cLink')+'</div>'+
    (reason?hint(E(reason)+' · excluded from the storefront.'):'')+
    pair(select('Discount',k+'kind',[['percent','Percent off'],['fixed','LKR off']]),num('Amount',k+'amount',99999999,1))+
    '<div class="saleQuote" id="fsQuote'+j+'">'+priceNote(row)+'</div></div>'
  }).join('')
 }
 function salePanel(){
  saleNo=Math.min(saleNo,Math.max(draft.flashSales.length-1,0))
  const sale=draft.flashSales[saleNo],k=salePath()
  const list=draft.flashSales.map((v,i)=>[i,v.label[0]+' · '+statusOf(v)+' ('+v.lines.length+')'])
  const top=btn('+ New flash sale','fsNew','cAdd')+(sale?switcher('Flash sale','saleNo',list,saleNo):'')
  if(!sale){
   const n=Number(query.get('product'))
   return top+(query.has('product')&&draft.products[n]?btn('Create sale with '+E(draft.products[n].name[0]),'fsProduct:'+n,'cAdd'):'')+hint('Create a sale, select products from inventory and set each discount.')
  }
  return top+check('Enabled',k+'on')+check('Include in automatic popups',k+'popup')+
   '<div class="cCommands">'+btn('Duplicate','fsCopy')+btn('Delete','fsDelete','danger')+'</div>'+
   Lang()+trn('Sale name',k+'label',55)+
   input('Starts · Sri Lanka',k+'start','datetime-local')+input('Ends · Sri Lanka',k+'end','datetime-local')+
   hint('Preview shows the selected sale even when paused or scheduled. The lowest active price wins for each product.')+
   title('Inventory')+'<label class="cField"><span>Find a product or batch</span><input type="search" id="fsSearch" placeholder="Search by name or batch" value="'+E(stockQuery)+'"></label>'+
   switcher('Category','stockCategory',[[-1,'All categories'],...categories()],stockCategory)+
   '<div class="cCommands">'+btn('Add all matches','fsAll')+btn('Clear filters','fsClear','cLink')+'</div>'+
   '<div id="fsStock">'+stockRows()+'</div><div id="fsSelection">'+title('Selected products · '+sale.lines.length)+
   (sale.lines.length?saleLines(sale):hint('Tick a product above to set its individual discount.'))+'</div>'+
   hint('Hidden products and expired or held batches are excluded. Each price uses the current catalog value. Publish changes when ready.')+btn('Manage offers & popups','tab:offers','cAdd')
 }
 function addStock(sale,i){
  if(!sale||!draft.products[i]||Sales.reason(draft,i,stockTime())||sale.lines.some(l=>l.product===i))return
  sale.lines.push({product:i,kind:'percent',amount:10})
 }
 function saleAction(key,i){
  if(!key.startsWith('fs'))return false
  const sales=draft.flashSales,old=sales[saleNo]
  if(key==='fsClear'){stockQuery='';stockCategory=-1;renderTab(false);return true}
  if(key==='fsDelete'){
   confirmAction('Delete this flash sale?','The published sale stays in place until you publish changes.',()=>{sales.splice(saleNo,1);saleNo=0;record(false);renderTab()},'Delete')
   return true
  }
  if(key==='fsNew'||key==='fsCopy'||key==='fsProduct'){
   const now=stockTime()
   const sale=key==='fsCopy'?structuredClone(old):{label:['Flash sale','',''],start:Sales.local(now),end:Sales.local(now+86400000),popup:true,lines:[]}
   if(key==='fsCopy')sale.label[0]+=' copy'
   sale.id=mkId();sale.version=1;sale.on=false
   if(key==='fsProduct')addStock(sale,i)
   sales.unshift(sale);saleNo=0;stockQuery='';stockCategory=-1;lang=0
   record(false);selectTab('flash');return true
  }
  if(key==='fsAll')stockResults().forEach(n=>addStock(old,n))
  if(key==='fsRemove')old.lines.splice(i,1)
  record(false);renderTab()
  return true
 }
 function chooseStock(el){
  const sale=draft.flashSales[saleNo],i=Number(el.dataset.stock),y=$id('fsStock').scrollTop,top=fields.scrollTop
  if(el.checked)addStock(sale,i)
  else sale.lines=sale.lines.filter(l=>l.product!==i)
  record(false);renderTab()
  fields.scrollTop=top;$id('fsStock').scrollTop=y
  fields.querySelector('[data-stock="'+i+'"]')?.focus({preventScroll:true})
 }


 function quickOffer(){
  return '<div class="fCal quickOffer"><label class="cField"><span>Offer headline</span><input maxlength="55" placeholder="e.g. Weekend special"></label>'+
   pair('<label class="cField"><span>Offer type</span><select><option value="percent">Percent off</option><option value="fixed">LKR off</option><option value="notice">Notice</option></select></label>',
        '<label class="cField"><span>Amount</span><input type="number" min="1" max="9999999" step="1" value="10"></label>')+
   btn('Remove row','quickRemove','cLink')+'</div>'
 }
 function addPromotions(){
  const offers=[]
  for(const row of fields.querySelectorAll('.quickOffer')){
   const headline=row.querySelector('input').value.trim(),kind=row.querySelector('select').value,amount=Number(row.querySelector('input[type=number]').value)
   if(!headline)continue
   if(kind!=='notice'&&(!Number.isInteger(amount)||amount<1||amount>(kind==='percent'?100:9999999)))return notice('Check the amount for '+headline+'.',true)
   const p=SiteModel.demo()
   offers.push({...p,id:mkId(),kind,amount:kind==='notice'?0:amount,label:[headline.slice(0,35),'',''],title:[headline,'',''],body:['','',''],cta:kind==='notice'?['Shop now','මිලදී ගන්න','வாங்குங்கள்']:p.cta})
  }
  if(!offers.length)return notice('Enter an offer headline first.',true)
  if(offers.length+draft.campaigns.length>=500)return notice('This release can contain up to 499 offers.',true)
  draft.campaigns.unshift(...offers);sel=0;lang=0
  record(false);renderTab(false);preview(true)
  notice(offers.length+' offers added to the draft. Review them before publishing.')
 }
 function promos(){
  const p=draft.campaigns[sel],k='campaigns.'+sel+'.'
  let out=btn('Manage flash sales','tab:flash','cAdd')+check('Show popups automatically','popup')+btn('Preview all active offers','featureTest','cAdd')+hint('Customers can reopen active campaigns from Offers even when automatic display is off.')+btn('+ New promotion','addPromo','cAdd')+
   '<details class="quickPromos"><summary>Add multiple offers</summary>'+hint('Enter one headline and discount per offer. Blank rows are ignored. New offers are enabled in the draft. You can edit photos, languages and schedules before publishing.')+'<div id="quickRows">'+quickOffer()+quickOffer()+'</div>'+btn('+ Add row','quickAdd','cAdd')+btn('Add offers to draft','quickApply','cAdd')+'</details>'+
   (draft.campaigns.length>1?'<div class="promoBulk">'+btn('Select all','promoAll')+btn('Enable','promoEnable')+btn('Pause','promoPause')+'</div>'+hint('Tick offers to change several at once. Their schedules stay in place.'):'')+
   draft.campaigns.map((c,i)=>`<div class="promoChoice">${draft.campaigns.length>1?'<input type="checkbox" aria-label="Select '+E(c.label[0])+'" data-bulk="'+i+'">':''}<button class="campaign ${sel===i?'selected':''}" data-act="promo:${i}"><img src="${E(SiteModel.photo(c.img))}" alt=""><span>${E(c.label[0]||'New promotion')}<small>${c.on?(c.end&&c.end<nowLK()?'Ended':c.start&&c.start>nowLK()?'Scheduled':'Active'):'Paused'} · ${c.kind==='percent'?c.amount+'%':c.kind==='fixed'?'LKR '+c.amount:'Announcement'}</small></span></button></div>`).join('')
  if(!p)return out+hint('Add a promotion to preview its popup.')
  return out+title('Selected promotion')+check('Enabled',k+'on')+`<div class="cCommands">${btn('Make first','priority')+btn('Duplicate','copyPromo')+btn('Delete','deletePromo','danger')}</div>`+Lang()+
  trn('Offers button','offersLabel',22)+trn('Campaign label',k+'label',35)+trn('Headline',k+'title',74)+trn('Message',k+'body',260)+trn('Action button',k+'cta',35)+select('Destination',k+'action',destinations().filter(x=>x[0]!=='offers'))+imagePick('Popup photo',k+'img')+
  title('Discount')+select('Offer type',k+'kind',[['notice','Announcement only'],['percent','Percentage off'],['fixed','LKR off']])+
  (p.kind==='notice'?'':pair(num(p.kind==='percent'?'Percent':'Amount · LKR',k+'amount',p.kind==='percent'?100:9999999,1),num('Minimum · LKR',k+'min'))+hint('Products only. The larger of the order discount and combined flash savings applies. Keep offer text consistent with the value.'))+
  title('Schedule · Sri Lanka')+input('Starts · optional',k+'start','datetime-local')+input('Ends · optional',k+'end','datetime-local')+
  select('Trigger',k+'trigger',[['timer','On page visit'],['scroll','After scrolling'],['manual','Offers button only']])+
  (p.trigger==='manual'?'':num('Delay in seconds',k+'delay',90)+select('Frequency',k+'frequency',[['once','Once until revised'],['daily','Once per 24 hours'],['session','Once per tab session'],['always','Every page visit']]))+hint('Eligible campaigns appear together in one closable panel. Each keeps its trigger, delay and frequency. Automatic offers wait during checkout. The editor can preview a paused campaign.')
 }
 function nowLK(){return Sales.local(stockTime())}
 async function api(path,data){
  return window.BimLocal.editor(path,data)
 }
 async function historyList(){
  const area=$id('cHistory')
  try{
   const list=await api('history')
   area.innerHTML=list.map(v=>`<div class="past"><b>Version ${v.revision}</b><small>${new Date(v.saved).toLocaleString('en-GB',{timeZone:'Asia/Colombo'})}</small>${btn('Load as draft','restore:'+v.revision)}</div>`).join('')||hint('No published edits yet.')
  }catch(err){area.textContent=err.message}
 }
 function renderTab(update=true){
  normalize()
  const active=tabs.find(t=>t[0]===tab)
  $id('tabname').textContent=active[1]
  $id('cNav').innerHTML=tabs.map(([id,l,d])=>btn(icon(d)+l,'tab:'+id,id===tab?'sel':'')).join('')+'<a href="admin.html">Back to admin</a>'
  fields.innerHTML=({recipes:recipePanel,features:featurePanel,insights:()=>btn('Refresh activity','activity','cAdd')+'<div id="fData"></div>',site:general,style:styleTab,nav:navTab,home:homeTab,blocks:blocksTab,catalog:catalogTab,gifts:giftTab,offers:promos,flash:salePanel,footer:footerTab,versions:()=>hint('Load a previous release into the preview, then publish to restore it. Times are in Sri Lanka.')+'<div id="cHistory"></div>'+btn('Load original design','original','cAdd')})[tab]()
  if(tab==='versions')historyList()
  if(tab==='insights')activity()
  status();if(update)preview()
 }
 function validate(){
  normalize();const featureError=featureCheck();if(featureError)return featureError
  if(!draft.brand.trim()||!draft.pageTitle.trim())return 'Enter the store name and page title in General.'
  if(draft.social){try{if(new URL(draft.social).protocol!=='https:')throw Error()}catch{return 'Enter a valid HTTPS social link in Story & footer.'}}
  if(!draft.title[0].trim()||!draft.shopText[0].trim())return 'Enter an English homepage headline and shop button.'
  if(draft.categories.some(c=>!c[0].trim()))return 'Give each category an English name.'
  for(let i=0;i<draft.products.length;i++){
   const p=draft.products[i]
   if(!p.name[0].trim()||!p.size.trim()||!Number.isInteger(p.price)||p.price<1)return 'Check the name, price and size of product '+(i+1)+'.'
  }
  const issue=Sales.validate(draft);if(issue)return issue
  if(draft.campaigns.length>=500)return 'This release can contain up to 499 offers.'
  if(draft.campaigns.some(c=>!c.label[0].trim()||!c.title[0].trim()||!c.cta[0].trim()))return 'Add a label, headline and action button in English to every promotion.'
  if(draft.campaigns.some(c=>c.start&&c.end&&c.end<=c.start))return 'The promotion end time must be later than its start.'
  if(draft.campaigns.some(c=>c.kind==='percent'&&!(c.amount>0&&c.amount<=100)||c.kind==='fixed'&&c.amount<=0))return 'Use 1–100% or a positive amount.'
  if(draft.sections.some(x=>x.id.startsWith('feature')&&!x.title[0].trim()))return 'Enter a heading for each custom feature.'
  return ''
 }
 async function publish(){
  if(busy||conflict||!changed)return
  busy=true;status()
  const send=structuredClone(draft)
  for(const sale of send.flashSales){
   const prev=source.flashSales.find(x=>x.id===sale.id)
   if(!prev||JSON.stringify({...sale,version:0})!==JSON.stringify({...prev,version:0}))sale.version=Date.now()
  }
  for(const c of send.campaigns){
   const prev=source.campaigns.find(old=>old.id===c.id)
   if(prev)c.version=prev.version
   if(!prev||JSON.stringify({...prev,version:0})!==JSON.stringify({...c,version:0}))c.version=Date.now()
  }
  const before=JSON.stringify(draft)
  try{
   const res=await api('publish',{revision,content:send})
   revision=res.revision;source=send
   if(before===JSON.stringify(draft)){draft=structuredClone(source);changed=false;BK.set('editorDraft',null)}
   else record(false)
   BK.set('liveRevision',revision)
   notice(tab==='recipes'?'Recipe book published. Only enabled recipes are visible when the book is on.':'Published version '+revision+'. Open the shop to see the changes.')
   if(tab==='versions')historyList()
  }catch(err){notice(err.message||'Could not publish. Your draft is preserved.',true)}
  finally{busy=false;status()}
 }
 function selectTab(id){
  if(id==='recipes'){editingRecipe=false;recipeQuery='';recipeFilter='book'}
  tab=id;section='home';fields.scrollTop=0
  const url=new URL(location.href);url.searchParams.set('studio',id);history.replaceState(null,'',url)
  renderTab()
 }
 function reloadDraft(data){
  draft=SiteModel.defaults(structuredClone(data));sel=pick=catIndex=bl=0;mode=draft.theme;section='home';record(false);renderTab()
 }
 const mkId=()=>crypto.randomUUID()
 function action(value){
  const [key,arg]=value.split(':'),i=+arg,c=draft.campaigns
  if(recipeAction(key,arg,i)||saleAction(key,i)||featureAction(key,arg,i))return
  if(key==='cancel')return $id('cDialog').close()
  if(key==='mobilepreview'){document.body.classList.toggle('viewPreview');$id('cPhoneView').textContent=document.body.classList.contains('viewPreview')?'Edit':'Preview';fit();return}
  if(key==='tab')return selectTab(arg)
  if(key==='publish'){
   const msg=validate()
   if(msg)return notice(msg,true)
   return confirmAction('Publish website changes?','Your changes will appear in the shop in this browser only. You can find the previous version in History.',publish,'Publish')
  }
  if(key==='discard')return confirmAction('Reset this draft?','Discard unpublished edits and return to the current published version.',()=>{draft=structuredClone(source);sel=pick=catIndex=bl=0;mode=draft.theme;section='home';conflict=false;changed=false;BK.set('editorDraft',null);notice('Draft reset.');renderTab()},'Reset')
  if(key==='original')return confirmAction('Load original design?','This replaces your draft. It will not change the live shop until published.',()=>reloadDraft({}),'Load')
  if(key==='restore')return confirmAction('Load version '+i+'?','This replaces your draft only.',async()=>{try{reloadDraft(await api('release/'+i))}catch(err){notice(err.message,true)}},'Load')
  if(key==='refresh')return preview()
  if(key==='theme'){mode=mode==='dark'?'light':'dark';updateMode();return preview()}
  if(key==='desktop'||key==='phone'){
   handset=key==='phone';document.querySelectorAll('.sizes button').forEach(b=>b.classList.toggle('sel',b.dataset.act===key));fit();return
  }
  if(key==='lang'){lang=i;return renderTab()}
  if(key==='quickAdd'){$id('quickRows').insertAdjacentHTML('beforeend',quickOffer());return $id('quickRows').lastElementChild.querySelector('input').focus()}
  if(key==='quickApply')return addPromotions()
  if(key==='promoAll'||key==='promoEnable'||key==='promoPause'){
   const picks=[...fields.querySelectorAll('[data-bulk]')]
   if(key==='promoAll'){
    const value=!picks.every(el=>el.checked)
    picks.forEach(el=>el.checked=value)
    return
   }
   if(!picks.some(el=>el.checked))return notice('Select the offers to change.',true)
   picks.filter(el=>el.checked).forEach(el=>c[Number(el.dataset.bulk)].on=key==='promoEnable')
   record(false);renderTab(false);preview(true);return
  }
  if(key==='promo'){sel=i;renderTab();return fields.querySelector('.campaign.selected')?.scrollIntoView({block:'start'})}
  if(key==='block'){bl=i;section=({gifts:'gift',catalog:'catalog',tour:'tour'})[draft.sections[bl].id]||draft.sections[bl].id;return renderTab()}
  if(key==='deletePromo')return confirmAction('Delete promotion?','The published promotion stays live until you publish your changes.',()=>{c.splice(sel,1);sel=0;record(false);renderTab()},'Delete')
  if(key==='deleteBlock')return confirmAction('Remove this section?','Remove the feature from your draft.',()=>{draft.sections.splice(bl,1);bl=0;section='home';record(false);renderTab()},'Remove')
  if(key==='priority'){c.unshift(c.splice(sel,1)[0]);sel=0}
  if(key==='addPromo'||key==='copyPromo'){
   const p=key==='copyPromo'?structuredClone(c[sel]):{...SiteModel.demo(),label:['New offer','',''],title:['A little something for you','',''],body:['','',''],cta:['Shop now','',''],kind:'notice'}
   if(key==='copyPromo')p.label[0]+=' copy'
   p.id=mkId();p.on=false;c.unshift(p);sel=0;lang=0
  }
  if(key==='addBlock'){
   draft.sections.push({id:'feature'+mkId(),on:true,title:['New collection','',''],body:['','',''],cta:['Discover','',''],action:'catalog',img:'media/family.webp',flip:false})
   bl=draft.sections.length-1;section=draft.sections[bl].id;lang=0
  }
  if(key==='up'||key==='down'){
   const j=i+(key==='up'?-1:1);draft.sections.splice(j,0,draft.sections.splice(i,1)[0]);bl=j;section=draft.sections[bl].id
  }
  if(key==='earlier'||key==='later'){
   const seq=draft.order,n=seq.indexOf(pick),j=n+(key==='later'?1:-1);if(j<0||j>=seq.length)return
   seq.splice(j,0,seq.splice(n,1)[0])
  }
  if(key==='addProduct'){
   pick=draft.products.length;lang=0
   draft.products.push({name:['New product','',''],desc:['','',''],price:100,size:'100 g',cat:catIndex,img:'media/0.jpeg'})
   draft.order.unshift(pick)
  }
  if(key==='addCategory'){catIndex=draft.categories.length;lang=0;draft.categories.push(['New category','',''])}
  record(false);renderTab()
 }
 function updateMode(){document.querySelector('.cMode').textContent=mode==='dark'?'Light':'Dark'}
 document.addEventListener('click',e=>{const btn=e.target.closest('[data-act]');if(btn?.dataset.act==='quickRemove')return btn.closest('.quickOffer').remove();if(btn)action(btn.dataset.act)})
 fields.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.path
  if(el.matches('.quickOffer select')){el.closest('.quickOffer').querySelector('input[type=number]').disabled=el.value==='notice';return}
  if(el.id==='rbSearch'){recipeQuery=el.value;$id('rbList').innerHTML=recipeRows();return}
  if(el.id==='rbProducts'){ingredientQuery=el.value;$id('rbChoices').innerHTML=shopLinks();return}
  if(el.id==='fsSearch'){stockQuery=el.value;$id('fsStock').innerHTML=stockRows();return}
  if(!k)return
  const v=el.type==='checkbox'?el.checked:el.type==='number'||el.hasAttribute('data-number')?Number(el.value):el.value
  if(el.type==='number'&&(!el.value||!el.validity.valid)){el.setAttribute('aria-invalid','true');return}
  el.removeAttribute('aria-invalid');assign(k,v)
  if(k.startsWith('flashSales.')){
   const sale=draft.flashSales[saleNo],j=k.split('.')[3]
   if(k.includes('.lines.')&&j!=null)$id('fsQuote'+j).innerHTML=priceNote(sale.lines[j])
   const choice=fields.querySelector('[data-switch="saleNo"]').selectedOptions[0]
   choice.textContent=sale.label[0]+' · '+statusOf(sale)+' ('+sale.lines.length+')'
  }
  if(k.startsWith('club.calendar.')){
   const event=draft.club.calendar[+k.split('.')[2]]
   if(SeasonCalendar.moving(event.type)&&!event.year)event.year=(testDate||localDay()).slice(0,4)
  }
  if($id('bkMatch'))updateCalendar()

  if(k.startsWith('products.')&&/\.(?:img|name|desc)(\.|$)/.test(k))draft.products[pick].custom=true
  if(k==='theme'){mode=v;updateMode()}
  if(k==='locale')lang=v
  if(k?.startsWith('campaigns.')&&(k.endsWith('.amount')||k.endsWith('.label.0'))){
   const p=draft.campaigns[sel],tag=fields.querySelector('.campaign.selected span')
   if(tag){const badge=tag.querySelector('small');tag.textContent=p.label[0]||'New promotion';if(badge){badge.textContent=badge.textContent.split(' · ')[0]+' · '+(p.kind==='percent'?p.amount+'%':p.kind==='fixed'?'LKR '+p.amount:'Announcement');tag.append(badge)}}
  }
  if(k==='columns'||k.startsWith('catalogTitle'))section='catalog'
  if(k.startsWith('tour.'))section='tour'
  if(k.startsWith('sections.'))section=draft.sections[bl].id
  if(el.type==='color')el.previousElementSibling.textContent=v
  if(el.closest('.cImage'))el.closest('.cImage').querySelector('img').src=SiteModel.photo(v)
  record()
 })
 fields.addEventListener('change',async e=>{
  const el=e.target,key=el.dataset.switch,k=el.dataset.path
  if(el.hasAttribute('data-stock'))return chooseStock(el)
  if(key==='stockCategory'){stockCategory=+el.value;$id('fsStock').innerHTML=stockRows();return}
  if(key==='saleNo'){saleNo=+el.value;stockCategory=-1;stockQuery='';return renderTab()}
  if(el.hasAttribute('data-ing')){
   const v=draft.club.recipes[bookNo],j=Number(el.dataset.ing)
   v.items=el.checked?[...new Set([...v.items,j])]:v.items.filter(x=>x!==j)
   $id('rbCount').textContent=linkedCount(v.items.length)
   record();return
  }
  if(key){
   if(key==='seasonDate'){
    testDate=SeasonCalendar.validDate(el.value)?el.value:''
    if(!el.value)el.value=localDay()
    updateCalendar()
    return preview()
   }
   if(key==='lot')lotNo=+el.value
   if(key==='pick')pick=Number(el.value)
   if(key==='category')catIndex=Number(el.value)
   return renderTab()
  }
  if(k==='club.kitchen'&&tab==='recipes'){renderTab();return}
  if(k?.startsWith('club.calendar.')&&k.endsWith('.type')){
   renderTab()
   fields.querySelector('[data-path="'+k+'"]')?.focus()
   return
  }
  if(k&&el.type==='number'&&(!el.value||!el.validity.valid)){el.value=obj(k);notice('Value outside the allowed range. Previous value kept.',true);return}
  if(k?.startsWith('flashSales.')){if(el.type==='number'&&(!el.value||!el.validity.valid)){el.value=obj(k);el.removeAttribute('aria-invalid');notice('Enter a positive whole number. Previous value kept.',true)}return}
  if(k&&/\.(kind|trigger|on)$/.test(k)){renderTab();return}
  if(el.dataset.upload&&el.files?.length){
   const file=el.files[0]
   if(file.size>3*1024*1024)return notice('Use an image smaller than 3 MB.',true)
   const url=URL.createObjectURL(file),target=el.dataset.upload
   try{
    busy=true;status()
    const img=new Image();img.src=url;await img.decode()
    const result=await api('upload',file)
    if(!el.isConnected)return notice('Select the image again on this page.',true)
    assign(target,result.url);if(target.startsWith('products.'))draft.products[pick].custom=true;record(false);renderTab();notice('Image uploaded to this site.')
   }catch(err){notice(err.message||'Could not upload this image.',true)}
   finally{URL.revokeObjectURL(url);busy=false;status()}
  }
 })
 if(conflict)notice('A previous draft is based on an older version. Reset draft to use the current release.',true)
 new ResizeObserver(fit).observe(canvas)
 if(tab==='flash'&&query.has('product')){
  const item=draft.products[Number(query.get('product'))]
  if(item){
   stockQuery=item.name[0]
   const n=Number(query.get('product')),sales=draft.flashSales||source.flashSales
   const selected=Sales.offers({...draft,flashSales:sales},stockTime()).get(n)?.sale
   if(selected)saleNo=sales.indexOf(selected)
  }
 }
 updateMode();renderTab()
 if(stockQuery)$id('fsSearch')?.scrollIntoView({block:'center'})
})()
