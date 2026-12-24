// Shared shop prices. Only the editor's isolated preview can select a paused sale.
const Flash=(()=>{
 let offset=Number.isFinite(SiteModel.live.serverTime)?SiteModel.live.serverTime-Date.now():0
 const now=()=>Date.now()+offset
 function currentPrices(fresh){
  if(Number.isFinite(fresh.storeTime))offset=fresh.storeTime-Date.now()
  second=-1
  if(fresh.storeRevision===undefined||fresh.storeRevision===SiteModel.live.revision)return true
  alert(t('The store was updated. Reload the page and review your prices before placing the order.','වෙළඳසැල යාවත්කාලීන කර ඇත. ඇණවුම තහවුරු කිරීමට පෙර පිටුව නැවත පූරණය කර මිල පරීක්ෂා කරන්න.','கடை புதுப்பிக்கப்பட்டது. ஆர்டர் செய்வதற்கு முன் பக்கத்தை மீண்டும் ஏற்றி விலைகளைச் சரிபார்க்கவும்.'))
  return false
 }
 const test=SiteModel.preview?new URLSearchParams(location.search).get('sale'):''
 let snapshot,second=-1,signature='',deck=[],auto=false
 function offers(){
  const ms=now(),s=Math.floor(ms/1000)
  if(s!==second){snapshot=Sales.offers(site,ms,SiteModel.idx,test);second=s}
  return snapshot
 }
 const label=()=>t('Flash sale','ක්ෂණික වට්ටම්','அதிரடி விற்பனை')
 const bolt='<svg class="fsBolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1 3 14h8l-1 9 11-14h-8z"/></svg>'
 const unit=i=>offers().get(+i)?.price??P[i].price
 const badge=row=>row.line.kind==='percent'?'−'+row.line.amount+'%':'−'+money(row.discount)
 const tag=i=>{const row=offers().get(+i);return row?'<span class="fsBadge">'+bolt+badge(row)+'</span>':''}
 function price(i,full=false){
  const row=offers().get(+i)
  if(!row)return money(P[i].price)
  return '<span class="fsPrice"><del>'+money(row.original)+'</del> <b>'+money(row.price)+'</b></span>'+(full?'<span class="fsSaved">'+t('Save','ඉතිරිය','சேமிப்பு')+' '+money(row.discount)+(row.line.kind==='percent'?' · '+row.line.amount+'%':'')+'</span>':'')
 }
 function best(other,contents,copies){
  const result=Sales.savings(offers(),contents,copies)
  if(!result.discount)return other
  if(result.discount<(other?.discount||0))return {...other,better:true}
  return {...result,key:'flash',name:t('Total flash savings','මුළු ක්ෂණික වට්ටම','மொத்த அதிரடி சேமிப்பு'),label:'Flash sale',min:0}
 }
 function breakdown(deal){
  if(deal?.better)return '<small>'+t('The larger order discount replaces flash savings.','වැඩි වාසියක් ලැබෙන ඇණවුම් වට්ටම තෝරා ඇත.','அதிக சேமிப்புள்ள ஆர்டர் சலுகை தேர்வானது.')+'</small>'
  if(deal?.key!=='flash'||!Array.isArray(deal.lines))return ''
  return '<div class="fsSummary"><strong>'+t('Savings by product','භාණ්ඩ අනුව ඉතිරිය','பொருள் வாரியான சேமிப்பு')+'</strong>'+deal.lines.map(l=>'<div><span>'+tr(l.name||P[l.i]?.name||[''])+' × '+Number(l.qty)+'</span><b>−'+money(Number(l.discount))+'</b></div>').join('')+'</div>'
 }
 function time(end){
  const seconds=Math.max(0,Math.ceil((Sales.stamp(end)-now())/1000)),two=n=>String(n).padStart(2,'0')
  return (seconds>=86400?Math.floor(seconds/86400)+t('d ',' දින ',' நாட்கள் '):'')+two(Math.floor(seconds/3600)%24)+':'+two(Math.floor(seconds/60)%60)+':'+two(seconds%60)
 }
 const clock=sale=>test&&!Sales.active(sale,now())?'<b>Preview · '+esc(sale.end.replace('T',' '))+'</b>':'<span class="fsTimer">'+t('Ends in','ඉතිරි කාලය','மீதம்')+' <b data-ends="'+esc(sale.end)+'">'+time(sale.end)+'</b></span>'
 function groups(){
  const list=new Map()
  for(const row of offers().values()){
   const s=row.sale
   if(!list.has(s.id))list.set(s.id,{id:'flash-'+s.id,version:s.version,on:true,end:s.end,start:s.start,title:s.label,label:s.label,kind:'flash',trigger:s.popup?'timer':'manual',delay:3,frequency:'once',sale:s,rows:[]})
   list.get(s.id).rows.push(row)
  }
  return [...list.values()]
 }
 function card(row){
  const i=row.i,p=P[i]
  return '<article class="fsCard">'+b('<div class="fsPhoto"><img loading="lazy" src="'+p.img+'" alt="">'+tag(i)+'</div><span class="fsInfo"><strong>'+tr(p.name)+'</strong><small>'+esc(p.size)+'</small>'+price(i,true)+'</span>','detail('+i+')','fsView')+b(icon('bag'),'Flash.addItem('+i+',this)','fsBuy',addText()+' · '+tr(p.name))+'</article>'
 }
 function mount(){
  $('flashSales')?.remove()
  const live=groups()
  if(!live.length&&!test)return
  const section=document.createElement('section');section.id='flashSales'
  section.innerHTML='<div class="fsInner"><div class="fsHeading"><h2>'+bolt+label()+'</h2>'+(!isPreview?b(offerLabel()+' ('+available().length+')','offerShow()','fsAll'):'')+'</div>'+
   (live.length?live.map(g=>'<div class="fsGroup"><div class="fsSub"><h3>'+tr(g.label)+'</h3>'+clock(g.sale)+'</div><div class="fsRack">'+g.rows.map(card).join('')+'</div></div>').join(''):'<p>Select an available product and set its discount to preview this sale.</p>')+'</div>'
  $('store').prepend(section)
 }
 function addItem(i,button){
  if(!offers().has(+i)){refresh();return pricesUpdated()}
  add(i);Club.flash(button)
  setTimeout(()=>{if(button.isConnected)button.innerHTML=icon('bag')},1150)
 }
 function go(){
  shut()
  const node=$('flashSales')
  if(node)node.scrollIntoView({behavior:paused?'instant':'smooth'})
  else{
   show(label(),'<p>'+t('No flash sales are running right now.','මේ මොහොතේ ක්ෂණික වට්ටම් නැත.','இப்போது அதிரடி விற்பனை இல்லை.')+'</p>'+b(N()[1],'shop()','primary'))
  }
 }
 function saleLine(row){
  const i=row.i,p=P[i]
  return '<div class="fsLine">'+b('<img src="'+p.img+'" alt=""><span><strong>'+tr(p.name)+'</strong><small>'+esc(p.size)+'</small>'+price(i)+'</span>','detail('+i+')','fsLineInfo')+'<span class="fsOff">'+badge(row)+'</span>'+b(icon('bag'),'Flash.addItem('+i+',this)','fsBuy',addText()+' · '+tr(p.name))+'</div>'
 }
 function panel(c,k){
  const dismissOne=b(icon('close'),'Flash.drop('+k+')','fsDismiss',t('Dismiss','ඉවත් කරන්න','மூடு')+' · '+tr(c.label))
  if(c.kind==='flash')return '<article class="fsOffer fsSpecial">'+dismissOne+'<div class="fsTop">'+bolt+label()+'</div><h3>'+tr(c.label)+'</h3>'+clock(c.sale)+c.rows.map(saleLine).join('')+b(t('Shop flash sale','වට්ටම් බලන්න','சலுகைகளைப் பாருங்கள்'),'Flash.go()','fsLink')+'</article>'
  const discount=c.kind==='percent'?c.amount+'%':c.kind==='fixed'?money(c.amount):''
  return '<article class="fsOffer fsCampaign">'+dismissOne+'<img alt="" src="'+artSrc(c.img,'media/hamper.webp')+'"><div>'+(tr(c.label)===tr(c.title)?'':'<span class="fsTop">'+tr(c.label)+'</span>')+'<h3>'+tr(c.title)+'</h3><p>'+tr(c.body)+'</p>'+
   (discount?'<b class="fsOff">'+t('Save','ඉතිරිය','சேமிப்பு')+' '+discount+'</b> '+(c.min?'<small>'+t('Minimum','අවම මුදල','குறைந்தபட்சம்')+' '+money(c.min)+'</small>':''):'')+
   (c.end?'<small>'+t('Ends','අවසන්','முடிவு')+' '+esc(c.end.replace('T',' '))+' · LK</small>':'')+
   b(tr(c.cta),'Flash.choose('+k+')','primary')+'</div></article>'
 }
 function board(list,automatic=false,keep=false){
  if(!list.length){if(dlg.classList.contains('fsBoard'))shut();return}
  const top=keep?dlg.scrollTop:0
  deck=list;auto=automatic;seenPop=true
  if(!keep)for(const c of list){rememberOffer(c);Club.metric('offer.'+c.id)}
  const body='<div class="fsDeck">'+list.map(panel).join('')+'</div><p class="fsTerms">'+t('Flash prices apply automatically. The larger of your flash savings and your order discount applies.','ක්ෂණික වට්ටම් ස්වයංක්‍රීයයි. ඒවායේ එකතුව සහ ඇණවුම් වට්ටම අතරින් වැඩි වාසිය ලැබේ.','அதிரடி விலைகள் தானாகப் பொருந்தும். மொத்த அதிரடி சேமிப்பு அல்லது ஆர்டர் தள்ளுபடியில் அதிகமானது பொருந்தும்.')+'</p>'+(site.club.play?Club.link('play',tr(ClubData.labels.play),'ccGameLink'):'')
  show(offerLabel()+' · '+list.length,body,'fsBoard')
  dlg.setAttribute('aria-label',offerLabel())
  dlg.scrollTop=top
  dlg.querySelector('.dhead button')?.focus({preventScroll:true})
 }
 function drop(k){deck.splice(k,1);board(deck,auto,true)}
 function choose(k){
  currentPromo=deck[k]
  if(!currentPromo||!activeCampaign(currentPromo))return refresh()
  claimOffer()
 }
 function append(list){
  if(!auto||!dlg.open||!dlg.classList.contains('fsBoard'))return
  for(const c of list){rememberOffer(c);Club.metric('offer.'+c.id)}
  board([...deck,...list],true,true)
 }
 function refresh(){
  const current=available(),key=JSON.stringify([current.map(campaignKey),[...offers()].map(([i,r])=>[i,r.sale.id])])
  if(signature&&key!==signature){
   mount();offerLauncher();renderShop()
   document.querySelectorAll('[data-unit]').forEach(el=>{
    const i=el.dataset.unit
    el.textContent=money(unit(i))
    el.closest('.rspot')?.setAttribute('aria-label',P[i].name[lang]+' · '+el.textContent)
   })
   if(dlg.open){
    if(dlg.classList.contains('fsBoard'))board(deck.map(c=>current.find(x=>x.id===c.id)).filter(Boolean),auto,true)
    else if(dlg.classList.contains('dealBox')&&!isPreview&&!activeCampaign(currentPromo))shut()
    else if(dlg.querySelector('.fsCart'))cart()
    else if(dlg.querySelector('.detail[data-item]')){const n=units,i=+dlg.querySelector('.detail').dataset.item;detail(i);quantity(i,n-1)}
    else if(dlg.querySelector('#q'))results($('q').value)
    else if(dlg.classList.contains('gstep0'))giftStep(0)
    else if($('pay')||dlg.classList.contains('gstep2'))toast(t('Offers changed. Review the total before ordering.','දීමනා වෙනස් වී ඇත. මුළු මුදල පරීක්ෂා කරන්න.','சலுகைகள் மாறியுள்ளன. மொத்தத்தைச் சரிபார்க்கவும்.'))
   }
  }
  signature=key
  document.querySelectorAll('[data-ends]').forEach(el=>el.textContent=time(el.dataset.ends))
 }
 function init(){
  refresh()
  setInterval(()=>{if(!document.hidden)refresh()},1000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 }
 return {offers,now,currentPrices,unit,price,best,breakdown,tag,mount,groups,init,go,board,append,choose,drop,addItem,label}
})()
