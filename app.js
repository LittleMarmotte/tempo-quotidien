'use strict'
const $ = id => document.getElementById(id)
const habits = [
 ['Écrire au moins 3 créas','3 créas','#ffd9be','M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4','Choisis trois angles ce soir et bloque un créneau demain matin pour rédiger les trois créas.'],
 ['Faire ma séance','Séance','#d9e7cb','M2 10v4m3-8v12m3-9v6m8-6v6m3-9v12m3-8v4M2 12h20','Prépare ta tenue ce soir et choisis une heure précise pour ta séance de demain.'],
 ['Me lever avant 9 h','Lever avant 9 h','#ffe8a6','M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 3v3M3 6l2 2m16-2-2 2M2 13h1m18 0h1','Ce soir, pose ton réveil loin du lit et règle-le à 8 h 45 pour te laisser une marge.']
]
const key = 'tempo.daily.v1'
const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const now = () => iso(new Date())
const noon = day => new Date(day+'T12:00:00')
function shift(day, n){
 const d=noon(day)
 d.setDate(d.getDate()+n)
 return iso(d)
}
function parse(raw){
 const obj=JSON.parse(raw)
 if(!obj || typeof obj!=='object'||Array.isArray(obj))throw Error()
 for(const [day,row] of Object.entries(obj)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||iso(noon(day))!==day||!Array.isArray(row)||row.length!==3||row.some(v=>![null,true,false].includes(v)))throw Error()
 }
 return obj
}
let today=now(), selected=today, data={}, locked=false
function load(){
 try{data=parse(localStorage.getItem(key)??'{}');locked=false;$('error').textContent=''}
 catch{locked=true;$('error').textContent='Lecture impossible. Vérifie le stockage avant de continuer.'}
}
function save(next){
 try{
  if(locked)throw Error()
  localStorage.setItem(key,JSON.stringify(next))
  data=next
  $('error').textContent=''
  render()
 }catch{$('error').textContent='Enregistrement impossible. Vérifie le stockage de ton appareil.'}
}
const row = day => data[day]??[null,null,null]
const count = values => values.filter(Boolean).length
const answered = values => values.filter(x=>x!==null).length
const percent = values => answered(values)?Math.round(100*count(values)/answered(values))+' %':'—'
function stats(){
 const n=Number($('period').value)
 const days=Array.from({length:n},(_,i)=>row(shift(today,-i)))
 const all=days.flat()
 const scores=habits.map(([label,name,color,path,tip],i)=>{
  const values=days.map(r=>r[i])
  return {name,tip,values,rate:count(values)/(answered(values)||1)}
 }).sort((a,b)=>Number(!!answered(b.values))-Number(!!answered(a.values))||b.rate-a.rate)
 const first=scores[0], last=scores[2]
 let title='Premier repère',tip='Utilise ✓ pour oui et × pour non. Touche à nouveau ta réponse pour l’effacer.'
 if(answered(all)){
  title='Encore un peu de recul'
  tip='Après trois réponses par habitude, tu verras ici laquelle travailler en priorité.'
 }
 if(scores.every(s=>answered(s.values)>=3)){
  if(first.rate===last.rate){
   title='Même régularité sur les trois habitudes'
   tip=first.rate===1?'Tout est validé sur les jours renseignés. Garde les mêmes créneaux demain.':'Choisis une habitude pour demain et réserve-lui un créneau dès ce soir.'
  }else{
   title=(first.rate===scores[1].rate?'En tête ex æquo · ':'En tête · ')+first.name+(first.rate===scores[1].rate?' et '+scores[1].name:'')
   tip='Priorité possible · '+last.name+'. '+last.tip
  }
 }
 $('results').innerHTML='<div class="line"><strong>'+percent(all)+'</strong><small>'+answered(all)+' réponses sur '+all.length+'</small></div><small>Réussite globale</small><br><br>'+
 scores.map(s=>'<div class="line"><span>'+s.name+' <small>('+count(s.values)+'/'+answered(s.values)+')</small></span><b>'+percent(s.values)+'</b></div><div class="bar"><div style="width:'+100*s.rate+'%"></div></div>').join('')+
 '<p><b>'+title+'</b>'+tip+'</p>'
}
function render(){
 $('date').max=today
 $('date').value=selected
 $('heading').textContent=selected===today?'Aujourd’hui':selected===shift(today,-1)?'Hier':noon(selected).toLocaleDateString('fr',{weekday:'long',day:'numeric'})
 const end=selected>shift(today,-7)?today:selected
 $('back').hidden=end===today
 $('week').innerHTML=Array.from({length:7},(_,i)=>{
  const day=shift(end,i-6), d=noon(day)
  return '<button data-day="'+day+'" aria-pressed="'+(day===selected)+'" aria-label="'+d.toLocaleDateString('fr',{dateStyle:'full'})+', '+count(row(day))+' réussites, '+answered(row(day))+' réponses">'+d.toLocaleDateString('fr',{weekday:'short'}).slice(0,3)+'<b>'+d.getDate()+'</b>'+row(day).map(v=>'<i class="'+(v===true?'y':v===false?'n':'')+'"></i>').join('')+'</button>'
 }).join('')
 const values=row(selected), yes=count(values), done=answered(values)
 $('score').innerHTML='<strong>'+yes+'<span> / 3</span></strong>'+(yes===3?'Journée complète !':yes>1?'habitudes réussies':yes===1?'habitude réussie':done===3?'À retenter demain':'habitudes validées')
 $('sun').style.transform='translateY('+(10-yes*4)+'%)'
 $('tasks').innerHTML=habits.map(([label,name,color,path],i)=>
 '<div class="task"><svg aria-hidden="true" viewBox="0 0 24 24" style="background:'+color+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+label+'<div class="choice">'+[false,true].map(v=>'<button class="'+(v?'yes':'no')+'" data-i="'+i+'" aria-label="'+label+' · '+(v?'Oui':'Non')+'" aria-pressed="'+(values[i]===v)+'">'+(v?'✓':'×')+'</button>').join('')+'</div></div>').join('')
 $('saved').textContent=done===3?'Bilan enregistré sur cet appareil':done?done+' sur 3 renseignées · Enregistré':'✓ Oui     ·     × Non     ·     Sauvegarde automatique'
 stats()
}
$('tasks').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const i=Number(b.dataset.i), v=b.className==='yes'
 const next=[...row(selected)]
 next[i]=next[i]===v?null:v
 save({...data,[selected]:next})
 document.querySelectorAll('#tasks button')[2*i+Number(v)].focus({preventScroll:true})
}
$('week').onclick=e=>{
 const b=e.target.closest('button')
 if(b){selected=b.dataset.day;render();$('week').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
}
$('date').onchange=e=>{
 if(e.target.value && e.target.validity.valid){selected=e.target.value;render()}
}
$('period').onchange=stats
const modal=document.querySelector('dialog')
$('settings').onclick=()=>modal.showModal()
$('close').onclick=()=>modal.close()
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.download='tempo-'+today+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
  const incoming=parse(await file.text())
  if(!Object.keys(incoming).length)throw Error()
  if(confirm('Importer '+Object.keys(incoming).length+' jour(s) ? Pour les dates communes, les réponses du fichier remplaceront celles de cet appareil.')){
   modal.close()
   save({...data,...incoming})
  }
 }catch{alert('Fichier vide ou invalide. Choisis une sauvegarde Tempo.')}
 e.target.value=''
}
function refresh(){
 if(today!==now()){today=now();selected=today}
 load();render()
}
window.addEventListener('storage',refresh)
window.addEventListener('pageshow',refresh)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(today!==now())refresh()},15000)
refresh()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{$('error').textContent='Mode hors ligne indisponible.'})
$('back').onclick=()=>{selected=today;render()}
