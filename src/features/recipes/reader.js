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
