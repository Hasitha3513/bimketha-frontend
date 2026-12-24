const $=id=>document.getElementById(id),{get,set,items:P,categories:C,escape:esc}=BK;
const params=new URLSearchParams(location.search);
let lang=SiteModel.preview?Number(params.get('lang')||0):+get('lang',site.locale),category=-1,bag=get('bag',{}),likes=get('likes',[]),paused=!site.motion||get('quiet',false)||matchMedia('(prefers-reduced-motion: reduce)').matches,filmTimer,toastTimer;
function validBag(contents){return Object.fromEntries(Object.entries(contents).filter(([i,n])=>P[i]&&Number.isInteger(n)&&n>0))}
bag=validBag(bag);likes=likes.filter(i=>P[i])
const orderCaptions=items=>Object.fromEntries(Object.keys(items).map(i=>[i,P[i].name]))
const t=(...a)=>a[lang],tr=a=>esc(a[lang]||a[0]),money=x=>['Rs. ','රු. ','ரூ. '][lang]+x.toLocaleString('en-US'),pic=i=>P[i].img, names=['English','සිංහල','தமிழ்'];
const paths={leaf:'M12 22C12 13 7 9 1 9C1 14 5 19 12 19M12 19C12 11 15 6 23 4C23 12 20 17 12 19M5 13L12 19L19 9',globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12H22M12 2C6 7 6 17 12 22C18 17 18 7 12 2',down:'m6 9 6 6 6-6',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',pause:'M6 4h3v16H6zM15 4h3v16h-3z',play:'M7 4l12 8-12 8z',search:'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0M16 16l6 6',user:'M16.3 7a4.3 4.3 0 1 0-8.6 0 4.3 4.3 0 1 0 8.6 0M4 21v-1a8 6 0 0 1 16 0v1z',bag:'M4 7h16l1 14H3L4 7zM8 9V6a4 4 0 1 1 8 0v3',heart:'M12 21 3 12C-3 5 7-1 12 6C17-1 27 5 21 12Z',menu:'M2 5h20M2 12h20M2 19h20',close:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',check:'m3 12 6 6L21 6',pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`,b=(s,a,c='',label='')=>`<button class="${c}" onclick="${a}" ${label?'aria-label="'+label+'"':''}>${s}</button>`;
const logo=`<a class="logo" href="/"><img src="media/0.jpeg" alt="">BIM KETHA</a>`,N=()=>[t('Home','මුල් පිටුව','முகப்பு'),custom(site.shopLabel,t('Shop','වෙළඳසැල','கடை')),custom(site.storyLabel,t('Our story','අපේ කතාව','எங்கள் கதை')),t('Find an outlet','අලෙවිසැල්','கடைகள்'),t('Partner with us','අප හා එක්වන්න','கூட்டாளராக'),t('Search','සොයන්න','தேடல்'),t('My account','මගේ ගිණුම','என் கணக்கு'),t('Shopping bag','බඩු මල්ල','பை')];
const all=()=>t('All products','සියලු නිෂ්පාදන','அனைத்துப் பொருட்களும்'),addText=()=>t('Add to bag','මල්ලට එක් කරන්න','பையில் சேர்க்க'),wish=()=>t('Wishlist','ප්‍රියතම දේ','விருப்பப் பட்டியல்'),demo=()=>t('Sample only. No real payment or delivery.','ආදර්ශයක් පමණි. සැබෑ ගෙවීමක් හෝ බෙදාහැරීමක් සිදු නොවේ.','மாதிரி மட்டும். உண்மையான கட்டணம் அல்லது விநியோகம் இல்லை.'),empty=()=>t('Nothing here yet','තවම කිසිවක් නැහැ','இன்னும் எதுவும் இல்லை');
const sum=()=>Object.entries(bag).reduce((a,[i,n])=>a+P[i].price*n,0),count=()=>Object.values(bag).reduce((a,n)=>a+n,0);
function pop(title,id,list,css=''){return `<div class="pop"><button class="${css}" aria-label="${id==='language'?names[lang]:N()[1]}" aria-haspopup="true" aria-expanded="false" onclick="toggle('${id}')">${title}${icon('down')}</button><div hidden class="drop" id="${id}">${list}</div></div>`}
function dismiss(){document.querySelectorAll('.drop').forEach(x=>{x.hidden=true;x.previousElementSibling.setAttribute('aria-expanded','false')})}
function toggle(id){const open=$(id).hidden;dismiss();$(id).hidden=!open;$(id).previousElementSibling.setAttribute('aria-expanded',open)}
document.addEventListener('click',e=>{if(!e.target.closest('.pop>button'))dismiss()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
function header(){
 reserveHeader();refreshTheme()
 if($('rsound'))renderSound()
}
function menu(){reserveMenu();if(site.club.mobile===false||dlg.open)dlg.querySelector('.list')?.insertAdjacentHTML('afterbegin',b(Club.art('discover')+Club.name(),'Club.home()','ccBtn'))}
function home(){shut();window.scrollTo(0,0)}
function switchLang(l){lang=l;set('lang',lang);draw()}
function draw(){
 document.documentElement.lang=['en','si','ta'][lang];$('skipCatalog').textContent=t('Skip to products','නිෂ්පාදන වෙත යන්න','பொருட்களுக்குச் செல்லவும்')
 header()
 reserveHero()
 reserveStore()
 footer()
 applyWebsite();Club.drawExtra();Flash.mount();Member.mark();
}
function renderShop(){
 const chosen=site.order.map(SiteModel.idx)
 const newest=P.slice(12).map((p,i)=>12+i).reverse()
 const order=[...chosen,...newest.filter(i=>!chosen.includes(i))].filter(i=>P[i])
 window.BimViews.catalog({products:P,categories:C,lang,order,category,likes,all:all(),wish:wish(),addLabel:addText(),
   empty:empty(),choose:shop,like,open:detail,add,money,unit:Flash.unit,deals:Flash.offers()})
 reveal()
}
function shop(c=-1){shut();category=c;renderShop();$('catalog').scrollIntoView()}
function like(i){if(Member.block('wishlist',()=>like(i)))return;let has=likes.includes(i);likes=has?likes.filter(a=>a!==i):likes.concat(i);set('likes',likes);renderShop();toast(has?t('Removed','ඉවත් කළා','நீக்கப்பட்டது'):t('Saved to wishlist','ප්‍රියතම ලැයිස්තුවට එක් කළා','விருப்பப் பட்டியலில் சேர்த்தது'))}
function footer(){
 const n=N()
 const explore=[
  tourEnabled()?b(reserveLabel(),'toTaste(0)'):'',
  site.club.kitchen?b(tr(ClubData.labels.kitchen),"Club.open('kitchen')"):'',
  site.trio?b(trioName(),'builder()'):'',
  site.club.passport?b(tr(ClubData.labels.passport),"Club.open('passport')"):''
 ].join('')
 $('foot').innerHTML=`<div class="wrap">
  <div class="columns">
   ${logo}
   <div class="footerShop"><h3>${n[1]}</h3>${b(all(),'shop()')}${giftEntry()}${b(n[5],'searchBox()')}${b(n[7],'cart()')}</div>
   <div><h3>${esc(site.brand)}</h3>${b(n[2],'movie()')}${b(n[3],'outlets()')}${b(n[4],'partners()')}${b(n[6],'account()')}${b(wish(),'saved()')}</div>
   ${explore?'<div class="footerExplore"><h3>'+Club.name()+'</h3>'+explore+'</div>':''}
  </div>
  <div class="row"><span>© ${new Date().getFullYear()} ${esc(site.brand)}</span><span>${demo()}</span></div>
 </div>`
}
const dlg=$('panel');
function shut(){clearInterval(filmTimer);dlg.close()}
dlg.onclose=()=>{if($('toast')?.parentElement===dlg)document.body.append($('toast'));if(!dlg.open){clearInterval(filmTimer);Customer.clear();if(dlg.matches('.aAccount,.cuHome,.cuPage'))dlg.replaceChildren()}};
dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut()}};
function show(title,body,cl=''){
 dlg.removeAttribute('aria-label')
 clearInterval(filmTimer);dismiss();dlg.removeAttribute("aria-labelledby");dlg.className=cl;dlg.innerHTML=`<div class="row dhead"><h3>${title}</h3>${b(icon('close'),'shut()','round',t('Close','වසන්න','மூடுக'))}</div><div class="dbody">${body}</div>`;
 const menu=dlg.querySelector('.list')
 if(menu)customMenu(menu,true)
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function toast(s){let x=$('toast');if(!x){x=document.createElement('div');x.id='toast';x.setAttribute('role','status')}if(dlg.open)dlg.append(x);else document.body.append(x);x.textContent=s;x.className='up';clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.className='',2100)}
function mini(i,original=false){let p=P[i];return b(`<img src="${p.img}" alt=""><div>${tr(p.name)}<br><small>${esc(p.size)} · ${original?money(p.price):Flash.price(i)}</small></div>`,'detail('+i+')','mini')}
function searchBox(){show(N()[5],`<input type="search" id="q" autocomplete="off" placeholder="${t('Search products or categories','නිෂ්පාදන හෝ කාණ්ඩ සොයන්න','பொருள் அல்லது வகையைத் தேடுங்கள்')}" oninput="results(this.value)"><div id="hits"></div>`);results('');$('q').focus()}
function results(v){$('hits').innerHTML=P.map((p,i)=>!p.hidden&&[...p.name,...C[p.cat]].join(' ').toLowerCase().includes(v.trim().toLowerCase())?mini(i):'').join('')||t('No matches','ගැළපෙන දේ හමු නොවීය','பொருத்தம் இல்லை')}
function saved(){if(Member.block('wishlist',saved))return;Customer.open('wishlist')}
function qty(value,less,more){return `<div class="quantity">${b(icon('minus'),less,'',t('Decrease','අඩු කරන්න','குறைக்க'))}<span>${value}</span>${b(icon('plus'),more,'',t('Increase','වැඩි කරන්න','கூட்டுக'))}</div>`}
let units=1;
function detail(i){units=1;const p=P[i];show(tr(C[p.cat]),`<div class="detail" data-item="${i}"><img src="${p.img}" alt="${tr(p.name)}"><div class="stack"><h2>${tr(p.name)}</h2><strong>${Flash.price(i,true)} &nbsp; · &nbsp; ${esc(p.size)}</strong><p>${tr(p.desc)}</p><div class="row"><div id="units"></div>${b(icon('heart'),'like('+i+')','round heart'+i+(likes.includes(i)?' liked':''),wish())}</div>${b(icon('bag')+addText()+' <span id="line"></span>','add('+i+',units);cart()','primary')}${b(t('Buy now','දැන් මිලදී ගන්න','இப்போது வாங்கவும்'),'add('+i+',units);checkout()','filter')}${giftProduct(i)}${Club.detailLinks(i)}<small>${demo()}</small></div></div>`,'big');quantity(i,0)}
function quantity(i,d){units=Math.max(1,Math.min(99,units+d));$('units').innerHTML=qty(units,'quantity('+i+',-1)','quantity('+i+',1)');$('line').textContent=money(Flash.unit(i)*units)}
function add(i,n=1){if(n>0)Club.metric('bag');bag[i]=(bag[i]||0)+n;if(bag[i]<=0)delete bag[i];set('bag',bag);$('count').textContent=count();if(!dlg.open&&n>0)toast(t('Added to bag','මල්ලට එක් කළා','பையில் சேர்க்கப்பட்டது')+' · '+count())}
const bagDiscount=()=>{const d=discountFor(sum());return (d?.discount?itemSubtotal(sum()):'')+dealLine(d)}
const total=()=>bagDiscount()+`<div class="row total"><b>${t('Total','මුළු මුදල','மொத்தம்')}</b><b>${money(sum()-(discountFor(sum())?.discount||0))}</b></div>`,check=()=>t('Checkout','ඇණවුම සකසන්න','கட்டணம் செலுத்த');
function cart(){const pricing=discountFor(sum());show(N()[7],'<div class="fsCart"></div>'+(count()?Object.entries(bag).map(([i,n])=>`<div class="cartrow">${mini(i,pricing?.better)}<div class="row">${qty(n,'add('+i+',-1);cart()','add('+i+');cart()')}<b>${money((pricing?.key==='flash'?Flash.unit(i):P[i].price)*n)}</b>${b(icon('close'),'add('+i+',-'+n+');cart()','',t('Remove','ඉවත් කරන්න','நீக்கு'))}</div></div>`).join('')+total()+Club.progress(sum())+b(check(),'checkout()','primary wide'):empty())+giftCartEntry()+'<div class="ccRow">'+Club.link('play')+Club.link('plans')+'</div>'+b(t('Continue shopping','තවත් මිලදී ගන්න','தொடர்ந்து வாங்குங்கள்'),'shop()','filter wide'))}
const stages=()=>[t('Payment under review','ගෙවීම පරීක්ෂා කරමින්','கட்டணம் ஆய்வில்'),t('Confirmed','තහවුරු කළා','உறுதி செய்யப்பட்டது'),t('Dispatched','පිටත් කළා','அனுப்பப்பட்டது'),t('Delivered','ලබා දුන්නා','வழங்கப்பட்டது'),t('Payment rejected','ගෙවීම ප්‍රතික්ෂේප විය','கட்டணம் நிராகரிக்கப்பட்டது')];
let reviewedTotal
function pricesUpdated(){alert(t('The offer changed. Please review the updated total.','දීමනාව වෙනස් වී ඇත. නව එකතුව බලන්න.','சலுகை மாறிவிட்டது. புதிய மொத்தத்தைச் சரிபார்க்கவும்.'))}
function checkout(){reviewedTotal=sum()-(discountFor(sum())?.discount||0);if(!count())return cart();if(Member.block('checkout',checkout))return;show(check(),`<div class="stack"><p>${demo()}</p>${giftCartEntry()}${site.club.delivery?Club.shipping():`<label>${t('Delivery','බෙදාහැරීම','விநியோகம்')}<select id="shipping"><option>${t('Home delivery','නිවසට ගෙන්වා ගන්න','வீட்டு விநியோகம்')} · ${places()[0]}</option><option>${t('Collect in store','වෙළඳසැලෙන් ලබාගන්න','கடையில் பெறுக')} · ${places()[1]}</option></select></label>`}<label>${t('Payment method','ගෙවීමේ ක්‍රමය','கட்டண முறை')}<select id="pay" onchange="$('slip').hidden=!this.selectedIndex"><option>${t('Online payment','මාර්ගගත ගෙවීම','இணையக் கட்டணம்')}</option><option>${t('Bank transfer','බැංකු හුවමාරුව','வங்கிப் பரிமாற்றம்')}</option></select></label><div hidden id="slip"><p>${t('Sample bank slip attached','ආදර්ශ බැංකු රිසිට්පත අමුණා ඇත','மாதிரி வங்கி ரசீது இணைக்கப்பட்டது')} · BK-081</p></div>${site.club.delivery?bagDiscount()+'<div id="ccNet">'+Club.shipSummary()+'</div>':total()}${b(t('Place demo order','ආදර්ශ ඇණවුම යවන්න','மாதிரி ஆர்டர் செய்க'),'place()','primary')}</div>`)}
async function place(){
 if(Member.block('checkout',checkout)||!count()||isPreview)return
 const btn=$('pay')?.closest('.stack')?.querySelector('button.primary')
 if(!btn||btn.disabled)return
 btn.disabled=true
 const valid=await Member.verify(true)
 btn.disabled=false
 if(!valid||!btn.isConnected||!dlg.open||!count())return
 const address=Club.address();if(!address)return;if(reviewedTotal!==sum()-(discountFor(sum())?.discount||0)){pricesUpdated();return checkout()}const orders=get('orders',[]),o={id:'BK-'+(1101+orders.length),items:bag,names:orderCaptions(bag),promo:saveDeal(discountFor(sum())),amount:sum()-(discountFor(sum())?.discount||0)+Club.fee(),delivery:address,shipping:$('shipping').selectedIndex,stage:$('pay').selectedIndex?0:1};orders.unshift(o);btn.disabled=true;if(!await BK.write('orders',orders)){btn.disabled=false;return}Club.metric('checkout');usedDeal(o.promo);bag={};set('bag',bag);$('count').textContent=count();Customer.open('orders')}
function account(){if(Member.block('account',account))return;Customer.open('home')}

const places=()=>[[t('Colombo','කොළඹ','கொழும்பு')],[t('Kandy','මහනුවර','கண்டி')],[t('Galle','ගාල්ල','காலி')]];
function outlets(){show(N()[3],`<div class="stack"><p>${t('Demo locations only. Select a town to preview collection hours.','ආදර්ශ ස්ථාන පමණි. විවෘත වේලාවන් බැලීමට නගරයක් තෝරන්න.','மாதிரி இடங்கள் மட்டும். திறந்திருக்கும் நேரம் அறிய நகரத்தைத் தேர்ந்தெடுங்கள்.')}</p>${places().map((c,i)=>`<details><summary>${icon('pin')} ${c}</summary><p>${t('Daily','දිනපතා','தினமும்')} · ${['09:00 – 18:00','09:30 – 17:30','10:00 – 18:00'][i]}</p></details>`).join('')}</div>`)}
const roles=()=>[t('Marketing agent','අලෙවි නියෝජිත','விற்பனை முகவர்'),t('Franchise partner','ෆ්‍රැන්චයිස් හවුල්කරු','உரிமக் கூட்டாளர்'),t('Wholesale','තොග වෙළඳාම','மொத்த விற்பனை')];
function partners(){show(N()[4],`<div class="stack">${roles().map((role,i)=>`<details><summary>${role}</summary><p>${[t('Share products and earn commission on eligible sales.','නිෂ්පාදන හඳුන්වාදී සුදුසුකම් ලත් අලෙවි සඳහා කොමිස් ලබන්න.','பொருட்களை அறிமுகப்படுத்தி தகுதியான விற்பனைக்கு கமிஷன் பெறுங்கள்.'),t('Apply to operate an approved BIM KETHA outlet.','BIM KETHA අලෙවිසැලක් සඳහා අයදුම් කරන්න.','BIM KETHA கடையை நடத்த விண்ணப்பிக்கவும்.'),t('Request a quote for a business order.','ව්‍යාපාරික ඇණවුමකට මිල ගණන් ඉල්ලන්න.','வணிக ஆர்டருக்கு விலை கோரவும்.')][i]}</p>${b(t('Try application','ආදර්ශ අයදුම්පත','மாதிரி விண்ணப்பம்'),'applyFor('+i+')','filter wide')}</details>`).join('')}</div>`)}
function applyFor(i){if(Member.block('partner',()=>applyFor(i)))return;show(roles()[i],`<div class="stack"><select id="city">${places().map(x=>'<option>'+x+'</option>').join('')}</select>${b(t('Submit sample','ආදර්ශය යවන්න','மாதிரியை அனுப்புக'),'submitPartner('+i+')','primary')}</div>`)}
async function submitPartner(i){
 if(Member.block('partner',()=>applyFor(i)))return
 const city=$('city'),btn=city?.nextElementSibling
 if(!btn||btn.disabled||isPreview)return
 btn.disabled=true
 if(!await Member.verify()||!city.isConnected||!dlg.open){btn.disabled=false;return}
 let a=get('applications',[]);a.push({role:i,city:$('city').selectedIndex});if(!await BK.write('applications',a)){btn.disabled=false;return toast(t('Storage unavailable','ගබඩා ඉඩ නැහැ','சேமிக்க இடமில்லை'))}show(roles()[i],t('Application saved to your account.','ආදර්ශ අයදුම්පත මෙම උපාංගයේ සුරැකුණා.','விண்ணப்பம் உங்கள் கணக்கில் சேமிக்கப்பட்டது.'))}
const storyText=()=>[t('Our collection starts with tea and spices from Sri Lankan suppliers. Each lot is recorded before packing.','අපේ එකතුව ඇරඹෙන්නේ දේශීය සැපයුම්කරුවන්ගෙන් ලැබෙන තේ සහ කුළුබඩුවලින්. ඇසුරුම් කිරීමට පෙර එක් එක් තොගය ලියාපදිංචි කරනවා.','இலங்கை வழங்குநர்களின் தேயிலை மற்றும் மசாலாப் பொருட்களுடன் எங்கள் பயணம் தொடங்குகிறது. பொதி செய்வதற்கு முன் ஒவ்வொரு தொகுதியும் பதிவு செய்யப்படுகிறது.'),t('From whole peppercorns to cinnamon quills, each pack carries its own batch identity.','ගම්මිරිස් ඇටයේ සිට කුරුඳු කූර දක්වා සෑම ඇසුරුමකටම අදාළ තොග අංකයක් තිබෙනවා.','மிளகு முதல் பட்டை வரை ஒவ்வொரு பொதிக்கும் தனித் தொகுதி எண் உண்டு.'),t('The collection comes together at your table, in a morning cup or a dish shared with friends.','උදෑසන තේ කෝප්පයකින් හෝ මිතුරන් සමඟ බෙදාගන්නා බත් වේලකින් ඒ රස ඔබේ මේසයට එනවා.','காலைத் தேநீரிலோ நண்பர்களுடன் பகிரும் உணவிலோ இந்தச் சுவைகள் உங்கள் மேசையை வந்தடைகின்றன.')];
let sceneIndex=0;
function movie(){sceneIndex=0;show(N()[2],'<div id="story"></div><div class="row" id="storyTools"></div>','big');scene(0);if(!paused)filmTimer=setInterval(()=>scene(1),6500)}
function scene(n){sceneIndex=(sceneIndex+n+3)%3;$('story').innerHTML=`<img src="${artSrc(site['scene'+sceneIndex])}" alt=""><p>${custom(site.storyPages[sceneIndex],storyText()[sceneIndex])}</p>`;$('storyTools').innerHTML=b(icon('prev'),'manualScene(-1)','round',t('Previous','පෙර','முந்தைய'))+b(all(),'shop()','filter')+b(icon('next'),'manualScene(1)','round',t('Next','ඊළඟ','அடுத்த'))}
function manualScene(n){clearInterval(filmTimer);scene(n)}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
draw()
if(site.gifts&&!isPreview&&!params.has('discover')&&params.get('gift')==='1')openGift()
Club.init();Flash.init()

if(!params.has('discover')&&!params.has('providerReturn'))beginPromotions()
function reveal(){
 if(paused)return;
 if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const obs=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const el=entry.target;el.animate([{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'none'}],{duration:540,easing:'ease-out',fill:'backwards',delay:+el.dataset.delay});obs.unobserve(el)}})
 document.querySelectorAll('.product').forEach((el,i)=>{el.dataset.delay=i%3*70;obs.observe(el)})
}
window.addEventListener('storage',e=>{
 if(isPreview)return
 if(['bim08.categories','bim08.items'].includes(e.key)){location.reload();return}
 if(e.key==='bim08.records'&&Member.active())syncCustomer()
 if(e.key==='bim08.liveRevision'&&!dlg.open&&!$('memberGate').open)location.reload()
 if(e.key==='bim08.theme'){shopNight=get('theme','light')==='dark';refreshTheme()}
 if(e.key&&e.key===BK.storageKey('likes')){likes=get('likes',[]).filter(i=>P[i]);renderShop()}
 if(e.key==='bim08.bag'&&!Member.active()){bag=validBag(get('bag',{}));$('count').textContent=count();if(dlg.open&&($('pay')||dlg.querySelector('.cartrow')))cart()}
 if(e.key==='bim08.lang'){if($('memberGate').open)return;lang=+get('lang',0);shut();draw()}
 if(e.key&&e.key===BK.storageKey('orders')&&dlg.open&&dlg.classList.contains('cuHome'))account()
})

async function syncCustomer(){
 if(isPreview||!Member.active())return
 try{
  await BK.refresh()
  likes=get('likes',[]).filter(i=>P[i])
  bag=validBag(get('bag',{}));$('count').textContent=count()
  if(dlg.open&&dlg.classList.contains('cuHome'))account()
  if(dlg.open&&dlg.querySelector('.cartrow'))cart()
 }catch(e){if(e.status===401)Member.reset()}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCustomer()})
