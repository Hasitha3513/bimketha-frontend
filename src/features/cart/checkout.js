function add(i,n=1){
 if(!isPreview&&n>0&&(bag[i]||0)+n>(window.BimLocal.stock()[i]||0)){
  toast(t('Not enough stock','තොග ප්‍රමාණවත් නැහැ','போதிய இருப்பு இல்லை'))
  return
 }
 if(n>0)Club.metric('bag');bag[i]=(bag[i]||0)+n;if(bag[i]<=0)delete bag[i];set('bag',bag);$('count').textContent=count();if(!dlg.open&&n>0)toast(t('Added to bag','මල්ලට එක් කළා','பையில் சேர்க்கப்பட்டது')+' · '+count())}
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
 const address=Club.address();if(!address)return;if(reviewedTotal!==sum()-(discountFor(sum())?.discount||0)){pricesUpdated();return checkout()}const orders=get('orders',[]),o={id:'BK-'+crypto.randomUUID().slice(0,8).toUpperCase(),items:bag,names:orderCaptions(bag),promo:saveDeal(discountFor(sum())),amount:sum()-(discountFor(sum())?.discount||0)+Club.fee(),delivery:address,shipping:$('shipping').selectedIndex,stage:$('pay').selectedIndex?0:1};orders.unshift(o);btn.disabled=true;if(!await BK.write('orders',orders)){btn.disabled=false;return}Club.metric('checkout');usedDeal(o.promo);bag={};set('bag',bag);$('count').textContent=count();Customer.open('orders')}
