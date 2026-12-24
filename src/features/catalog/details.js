function mini(i,original=false){let p=P[i];return b(`<img src="${p.img}" alt=""><div>${tr(p.name)}<br><small>${esc(p.size)} · ${original?money(p.price):Flash.price(i)}</small></div>`,'detail('+i+')','mini')}
const shopView=()=>({lang,products:P,price:i=>Flash.unit(i),money,detail})
function searchBox(){show(N()[5],'<div id="searchView"></div>');results('');$('q').focus()}
function results(query){window.BimViews.search({...shopView(),query,categories:C})}
function saved(){if(Member.block('wishlist',saved))return;Customer.open('wishlist')}
let units=1;
function followPrice(i){
 if(Member.block('wishlist',()=>followPrice(i))||isPreview)return
 window.BimLocal.toggleAlert(i,Flash.unit(i));detail(i)
}
function detail(i,initial=1){
 if(!isPreview)window.BimLocal.remember(i)
 units=initial
 const p=P[i]
 show(tr(C[p.cat]),'<div id="productView"></div>','big')
 window.BimViews.detail({...shopView(),i,initial,setUnits:n=>units=n,addLabel:addText(),wish:wish(),
 liked:likes.includes(i),like:()=>{like(i);return likes.includes(i)},
 watch:isPreview?undefined:()=>followPrice(i),watching:!isPreview&&window.BimLocal.alerts().some(x=>x.sku===i),
 buy:(n,now)=>{const before=count();add(i,n);if(count()>before)now?checkout():cart()}})
 $('detailExtras').innerHTML=giftProduct(i)+Club.detailLinks(i)+'<small>'+demo()+'</small>'
}
