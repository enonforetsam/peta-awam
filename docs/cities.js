import {attachWorld} from './world/view.js';
import {bounds, locations} from './locations.js';
import {poster,pmOffice} from './buildings.js';

export const cityNames = {putrajaya:'Putrajaya',kl:'Kuala Lumpur'};
const copy = [
  {count:'lokasi', key:'Petunjuk peta', hint:'Pilih miniatur untuk melihat kementerian. Leret pada peta untuk meneroka.', note:'Dua bandar dipaparkan pada skala berbeza. ● Bangunan   ○ Kompleks atau kawasan (anggaran). Garisan menghubungkan miniatur dengan lokasi pada peta.', generic:'* Bangunan ilustrasi', office:'Pejabat Perdana Menteri'},
  {count:'sites', key:'Map key', hint:'Select a miniature to open its profile. Swipe within a map to explore.', note:'Each city has its own map scale. ● Building   ○ Complex or approximate area. Follow each line from the miniature to its location.', generic:'* Illustrative building', office:'Prime Minister’s Office'}
];

const northing=lat=>Math.asinh(Math.tan(lat*Math.PI/180));
export function project(city,lon,lat) {
  const [west,south,east,north]=bounds[city];
  return [(lon-west)/(east-west)*100,(northing(north)-northing(lat))/(northing(north)-northing(south))*100];
}
function svgElement(name,attributes) {
  const el=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [key,value] of Object.entries(attributes)) el.setAttribute(key,value);
  return el;
}
function leader(layer,height,anchor,offset,precision) {
  const x=anchor[0]*10,y=anchor[1]*height/100;
  const g=svgElement('g',{class:'map-leader '+precision});
  const line={x1:x,y1:y,x2:x+10*offset[0],y2:y+offset[1]*height/100};
  g.append(svgElement('line',{...line,class:'underlay'}),svgElement('line',line),
    svgElement('circle',{cx:x,cy:y,r:4}));
  layer.append(g);
  return g;
}
// Positions are projected POIs on each city sheet. Widths are illustration sizes.
const landmarks={
  kl:[
    [56,34.2,'Taman Tasik Titiwangsa','lake-garden',19],
    [60.4,67.9,'Menara Berkembar Petronas','petronas',22],
    [52.8,76.5,'Menara Kuala Lumpur','kl-tower',17],
    [33.5,91.9,'Taman Botani Perdana','woodland',17]
  ],
  putrajaya:[
    [88.6,21.4,'Taman Rimba Alam','woodland',12],
    [33,17.7,'Taman Rekreasi Presint 9','lake-garden',10],
    [51.4,22.8,'Masjid Putra','putra-mosque',11],
    [47.2,87.6,'Taman Ekuestrian Putrajaya','equestrian',12]
  ]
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
function citySheet(city,byId,lang,portfolioLabel) {
  const c=copy[lang];
  const scroller=tag('div','city-scroll');
  scroller.tabIndex=0;
  scroller.setAttribute('role','region');
  scroller.setAttribute('aria-label',cityNames[city]+' · '+c.hint);
  const stage=tag('div','city-stage '+city);
  const bg=tag('img','city-art');
  bg.alt=''; bg.src='./cities/'+city+'-geo.webp';bg.draggable=false;
  const [west,south,east,north]=bounds[city];
  const height=1000*(northing(north)-northing(south))/((east-west)*Math.PI/180);
  stage.style.aspectRatio=String(1000/height);
  const layer=svgElement('svg',{class:'city-leaders',viewBox:'0 0 1000 '+height,'aria-hidden':true});
  stage.append(bg,layer);
  const compass=tag('span','city-compass',lang?'N':'U');
  compass.setAttribute('aria-label',lang?'North':'Utara');
  stage.append(compass);
  for(const [x,y,name,asset,size] of landmarks[city]) {
    const place=tag('span','map-landmark '+asset);
    const image=tag('img','');
    image.src='./cities/'+asset+'.webp';image.alt='';
    place.style.setProperty('--size',size+'%');
    place.append(image,tag('span','landmark-name',name));
    place.style.left=x+'%';place.style.top=y+'%';
    stage.append(place);
  }
  const key=tag('div','city-index');

  Object.entries(locations[city]).forEach(([id,loc],i)=>{
    const item=byId.get(id);
    if(!item || item.hq.city!==city) return;
    const number=String(i+1).padStart(2,'0');
    const name=item===pmOffice ? c.office : item.name[lang];
    const precision={building:['Bangunan','Building'],complex:['Anggaran lokasi kompleks','Approximate complex location'],area:['Anggaran kawasan','Approximate area']}[loc.precision][lang];
    const label=number+' · '+name+' · '+precision+' · '+loc.site+(item.building.illustrative?' · '+c.generic.slice(2):'');
    const pin=openButton(item,label,'city-pin');
    const [x,y]=project(city,loc.lon,loc.lat);
    const group=leader(layer,height,[x,y],loc.offset,loc.precision);
    pin.style.setProperty('--x',(x+loc.offset[0])+'%');
    pin.style.setProperty('--y',(y+loc.offset[1])+'%');
    for(const [event,active] of [['pointerenter',true],['pointerleave',false],['focus',true],['blur',false]]) {
      pin.addEventListener(event,()=>{
        if(active) layer.append(group);
        group.classList.toggle('highlight',active);
      });
    }
    const plate=item===pmOffice ? tag('span','portfolio-label','PM') : portfolioLabel(item);
    if(item.building.illustrative) plate.append(tag('sup','','*'));
    pin.append(poster(item.building),plate,tag('span','city-number',number));
    stage.append(pin);
    const entry=openButton(item,label,'city-key-item');
    entry.append(tag('b','',number),tag('span','',name));
    key.append(entry);
  });
  scroller.append(stage);
  const section=tag('section','atlas-leaf '+city);
  const title=tag('h3','',cityNames[city]);
  title.id='sheet-'+city;
  section.setAttribute('aria-labelledby',title.id);
  const bar=tag('div','city-folio '+city);
  bar.append(title,tag('span','sheet-count',key.childElementCount+' '+c.count));
  const legend=tag('section','city-key '+city);
  const keyTitle=tag('h4','',cityNames[city]);
  legend.append(keyTitle,key);
  section.append(bar,scroller);
  return {section,legend,scroller};
}
export function renderCities({host,results,allSites,lang,requestedCity,choose,portfolioLabel}) {
  const c=copy[lang];
  const byId=new Map(results.map(item=>[item.id,item]));
  const spread=tag('div','atlas-spread');
  const keys=tag('div','atlas-keys');
  const nav=tag('div','atlas-jumps');
  nav.setAttribute('aria-label',lang?'Jump to city':'Lompat ke bandar');
  nav.append(tag('span','',lang?'Jump to':'Lompat ke'));
  const sheets={};
  for(const city of ['kl','putrajaya']){
    if(!results.some(item=>item.hq.city===city)) continue;
    const sheet=citySheet(city,byId,lang,portfolioLabel);
    sheets[city]=sheet;
    spread.append(sheet.section);
    if(city==='kl') {
      sheet.legend.querySelector('h4').textContent=c.key+' · '+cityNames.kl;
      sheet.section.append(sheet.legend);
    } else keys.append(sheet.legend);
    const jump=tag('button','atlas-jump '+city,cityNames[city]);
    jump.type='button';jump.setAttribute('aria-controls','sheet-'+city);
    jump.onclick=()=>{
      choose(city);
      sheet.section.scrollIntoView({block:'start'});
      sheet.scroller.focus({preventScroll:true});
    };
    nav.append(jump);
  }
  if(Object.keys(sheets).length===1) spread.classList.add('single');
  const note=tag('p','city-footnote',c.note+(results.some(item=>item.building.illustrative)?' '+c.generic:''));
  const attribution=tag('a','map-attribution','© OpenStreetMap contributors');
  attribution.href='https://www.openstreetmap.org/copyright';
  note.append(' · ',attribution);
  const keyTitle=tag('h3','atlas-key-title',c.key);
  const hint=tag('p','atlas-hint',c.hint);
  host.className='city-guide';
  host.append(hint,nav,spread,note,...(keys.childElementCount?[keyTitle,keys]:[]));
  for(const {scroller} of Object.values(sheets)){
    if(scroller.scrollWidth>scroller.clientWidth) {
      const pins=[...scroller.querySelectorAll('.city-pin')];
      scroller.scrollLeft=pins.reduce((sum,pin)=>sum+pin.offsetLeft,0)/pins.length-scroller.clientWidth/2;
    }
  }
  const keySlot=document.getElementById('mapKeySlot');
  const credit=attribution.cloneNode(true);
  credit.className='map-credit';
  host.append(credit);
  attachWorld(host,{results,allSites,lang,requestedCity,choose,portfolioLabel,onMode(is3d){
    host.classList.toggle('atlas-in-3d',is3d);
    const kl=sheets.kl;
    if(kl) {
      if(is3d){keys.prepend(kl.legend);kl.legend.querySelector('h4').textContent=cityNames.kl;}
      else{kl.section.append(kl.legend);kl.legend.querySelector('h4').textContent=c.key+' · '+cityNames.kl;}
    }
    if(is3d){
      keySlot.replaceChildren(keyTitle,keys,note);
    }else{
      host.append(note);
      if(keys.childElementCount)host.append(keyTitle,keys);
      keySlot.replaceChildren();
    }
    if(is3d)note.firstChild.textContent=(lang?'The two city maps have different scales. The surrounding lakes and hills are illustrated scenery. ':'Kedua-dua peta bandar menggunakan skala berbeza. Tasik dan bukit di pinggir peta ialah ilustrasi. ')+c.note.slice(c.note.indexOf('●'))+(results.some(item=>item.building.illustrative)?' '+c.generic:'');
    else note.firstChild.textContent=c.note+(results.some(item=>item.building.illustrative)?' '+c.generic:'');
  }});
  if(!host.classList.contains('atlas-in-3d') && requestedCity && sheets[requestedCity] && !host.dataset.openedCity){
    host.dataset.openedCity=requestedCity;
    if(matchMedia('(max-width: 1099px)').matches)
      sheets[requestedCity].section.scrollIntoView({block:'start'});
  }
}
