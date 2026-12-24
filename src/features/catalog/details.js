function mini(i,original=false){let p=P[i];return b(`<img src="${p.img}" alt=""><div>${tr(p.name)}<br><small>${esc(p.size)} · ${original?money(p.price):Flash.price(i)}</small></div>`,'detail('+i+')','mini')}
function searchBox(){show(N()[5],`<input type="search" id="q" autocomplete="off" placeholder="${t('Search products or categories','නිෂ්පාදන හෝ කාණ්ඩ සොයන්න','பொருள் அல்லது வகையைத் தேடுங்கள்')}" oninput="results(this.value)"><div id="hits"></div>`);results('');$('q').focus()}
function results(v){$('hits').innerHTML=P.map((p,i)=>!p.hidden&&[...p.name,...C[p.cat]].join(' ').toLowerCase().includes(v.trim().toLowerCase())?mini(i):'').join('')||t('No matches','ගැළපෙන දේ හමු නොවීය','பொருத்தம் இல்லை')}
function saved(){if(Member.block('wishlist',saved))return;Customer.open('wishlist')}
function qty(value,less,more){return `<div class="quantity">${b(icon('minus'),less,'',t('Decrease','අඩු කරන්න','குறைக்க'))}<span>${value}</span>${b(icon('plus'),more,'',t('Increase','වැඩි කරන්න','கூட்டுக'))}</div>`}
let units=1;
function followPrice(i){
 if(Member.block('wishlist',()=>followPrice(i))||isPreview)return
 window.BimLocal.toggleAlert(i,Flash.unit(i));detail(i)
}
function detail(i){if(!isPreview)window.BimLocal.remember(i);units=1;const p=P[i];show(tr(C[p.cat]),`<div class="detail" data-item="${i}"><img src="${p.img}" alt="${tr(p.name)}"><div class="stack"><h2>${tr(p.name)}</h2><strong>${Flash.price(i,true)} &nbsp; · &nbsp; ${esc(p.size)}</strong><p>${tr(p.desc)}</p><div class="row"><div id="units"></div>${b(icon('heart'),'like('+i+')','round heart'+i+(likes.includes(i)?' liked':''),wish())}</div>${b(icon('bag')+addText()+' <span id="line"></span>','add('+i+',units);cart()','primary')}${b(t('Buy now','දැන් මිලදී ගන්න','இப்போது வாங்கவும்'),'add('+i+',units);checkout()','filter')}${isPreview?'':b(window.BimLocal.alerts().some(x=>x.sku===i)?t('Remove alert','දැනුම්දීම ඉවත් කරන්න','அறிவிப்பை நீக்கு'):t('Watch price and stock','මිල සහ තොග ගැන දැනගන්න','விலை மற்றும் இருப்பைக் கவனி'),'followPrice('+i+')','filter')}${giftProduct(i)}${Club.detailLinks(i)}<small>${demo()}</small></div></div>`,'big');quantity(i,0)}
function quantity(i,d){units=Math.max(1,Math.min(99,units+d));$('units').innerHTML=qty(units,'quantity('+i+',-1)','quantity('+i+',1)');$('line').textContent=money(Flash.unit(i)*units)}
