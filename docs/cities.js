import {poster,pmOffice} from './buildings.js';

export const cityNames = {putrajaya:'Putrajaya',kl:'Kuala Lumpur'};
const copy = [
  {count:'lokasi', key:'Petunjuk peta', hint:'Pilih bangunan atau nombor untuk membuka profil dan miniatur 3D.', note:'Lokasi mengikut bandar ibu pejabat. Susun atur ilustrasi tidak mengikut skala.', swipe:'Leret untuk meneroka peta', generic:'* Bangunan ilustrasi', office:'Pejabat Perdana Menteri'},
  {count:'sites', key:'Map key', hint:'Select a building or a number to open its profile and 3D miniature.', note:'Grouped by headquarters city. Illustrations are schematic and not to scale.', swipe:'Swipe to explore the map', generic:'* Illustrative building', office:'Prime Minister’s Office'}
];

// Percentages are illustration anchors, deliberately independent of geographic coordinates.
const sheets = {
  putrajaya: [
    ['pm-office',26,13],['jpm',38,15],['moha',51,13],['perpaduan',65,14],['nres',77,12],
    ['mosti',17,29],['moe',29,28],['moh',41,30],['treasury',53,28],['digital',66,29],['kln',79,27],
    ['kpk',9,43],['mohr',22,44],['kpdn',35,43],['kuskop',48,44],['ekonomi',61,43],['mot',74,44],
    ['petra',14,58],['kpkm',27,59],['kbs',40,58],['kpwkm',53,59],['kpkt',66,57],
    ['komunikasi',7,72],['rurallink',19,73],['mohe',32,72],['motac',44,71]
  ],
  kl:[['miti',25,40],['kkr',49,57],['mod',74,38]]
};
const tag=(type,cls,text)=>{
  const el=document.createElement(type);
  el.className=cls;
  if(text!==undefined) el.textContent=text;
  return el;
};
function openButton(item,label,cls) {
  const btn=tag('button',cls);
  btn.dataset.id=item.id;
  btn.setAttribute('aria-label',label);
  btn.setAttribute('aria-haspopup','dialog');
  btn.title=label;
  btn.onclick=()=>{location.hash=item.id;};
  return btn;
}
export function renderCities({host,results,lang,requestedCity,choose,portfolioLabel}) {
  const c=copy[lang];
  const byId=new Map(results.map(item=>[item.id,item]));
  const counts=Object.fromEntries(Object.keys(sheets).map(city=>[city,results.filter(item=>item.hq.city===city).length]));
  const city=counts[requestedCity] ? requestedCity : Object.keys(sheets).find(id=>counts[id]);
  const nav=tag('div','city-select');
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label',lang?'Headquarters city':'Bandar ibu pejabat');
  for(const [id,title] of Object.entries(cityNames)){
    const btn=tag('button','city-choice');
    btn.dataset.city=id;
    btn.append(tag('span','',title),tag('small','',String(counts[id])));
    btn.setAttribute('aria-pressed',String(city===id));
    btn.disabled=!counts[id];
    btn.onclick=()=>choose(id);
    nav.append(btn);
  }
  const scroller=tag('div','city-scroll');
  scroller.tabIndex=0;
  scroller.setAttribute('role','region');
  scroller.setAttribute('aria-label',cityNames[city]+' · '+c.hint);
  const stage=tag('div','city-stage '+city);
  const bg=tag('img','city-art');
  bg.alt=''; bg.src='./cities/'+city+'.webp';bg.draggable=false;
  stage.append(bg);
  const key=tag('div','city-index');
  let generic=false;
  sheets[city].forEach(([id,x,y],i)=>{
    const item=byId.get(id);
    if(!item || item.hq.city!==city) return;
    const number=String(i+1).padStart(2,'0');
    const name=item===pmOffice ? c.office : item.name[lang];
    const label=number+' · '+name+(item.building.illustrative?' · '+c.generic.slice(2):'');
    const pin=openButton(item,label,'city-pin');
    pin.style.setProperty('--x',x+'%');pin.style.setProperty('--y',y+'%');
    const plate=item===pmOffice ? tag('span','portfolio-label','PM') : portfolioLabel(item);
    if(item.building.illustrative){generic=true;plate.append(tag('sup','','*'));}
    pin.append(poster(item.building),plate,tag('span','city-number',number));
    stage.append(pin);
    const entry=openButton(item,label,'city-key-item');
    entry.append(tag('b','',number),tag('span','',name));
    key.append(entry);
  });
  scroller.append(stage);
  const bar=tag('div','city-folio');
  bar.append(tag('h3','',cityNames[city]),tag('p','',c.hint));
  const legend=tag('div','city-key');
  legend.append(tag('h4','',c.key),key);
  const note=tag('p','city-footnote',c.note+(generic?' '+c.generic:''));
  host.className='city-guide';
  host.append(nav,bar,tag('small','city-swipe',c.swipe+' ↔'),scroller,note,legend);
}
