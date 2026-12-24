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
function pricesUpdated(){alert(t('The offer changed. Please review the updated total.','දීමනාව වෙනස් වී ඇත. නව එකතුව බලන්න.','சலுகை மாறிவிட்டது. புதிய மொத்தத்தைச் சரிபார்க்கவும்.'))}
function checkout(){
 if(!count())return cart()
 if(Member.block('checkout',checkout))return
 const c=site.club,addresses=get('addresses',[]),total=sum()-(discountFor(sum())?.discount||0)
 const fee=c.delivery?Club.deliveryFee(sum(),c.shipping):0
 show(check(),`<div class="stack"><p>${demo()}</p>${giftCartEntry()}${bagDiscount()}<div id="checkoutView"></div></div>`)
 const container=$('checkoutView')
 window.BimViews.checkout({lang,addresses,slots:[c.slot1,c.slot2,c.slot3].filter(Boolean),earliest:Club.day(c.sameday?0:1),zone:c.zone?.[lang]||c.zone?.[0]||site.brand,total,fee,delivery:c.delivery,allowPickup:!!c.pickup,currency:money,
  submit:async v=>{
   if(isPreview||!count()||!await Member.verify(true)||!container.isConnected||!dlg.open)return false
   if(total!==sum()-(discountFor(sum())?.discount||0)){pricesUpdated();checkout();return false}
   const {payment,redeem,referral,credit,address,date,slot}=v
   const o={id:'BK-'+crypto.randomUUID().slice(0,8).toUpperCase(),items:bag,names:orderCaptions(bag),promo:saveDeal(discountFor(sum())),amount:total+v.fee,delivery:{address,date,slot,fee:v.fee},shipping:v.pickup?1:0,stage:payment.method==='Transfer'?0:1,payment,redeem,referral,credit}
   if(!await BK.write('orders',[o,...get('orders',[])]))return false
   if(!v.pickup&&v.save&&addresses.length<8&&!addresses.some(a=>a.toLowerCase()===address.toLowerCase()))set('addresses',[...addresses,address])
   Club.metric('checkout');usedDeal(o.promo);bag={};set('bag',bag);$('count').textContent=count();Customer.open('orders')
   return true
  }
 })
}
