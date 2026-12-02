import {bounds, locations} from './locations.js';
import {poster,pmOffice} from './buildings.js';

export const cityNames = {putrajaya:'Putrajaya',kl:'Kuala Lumpur'};
const copy = [
  {count:'lokasi', key:'Petunjuk peta', hint:'Pilih bangunan atau nombor untuk membuka profil dan miniatur 3D.', note:'● Bangunan   ○ Kompleks atau kawasan (anggaran). Garisan menghubungkan miniatur dengan lokasi pada peta.', swipe:'Leret untuk meneroka peta', generic:'* Bangunan ilustrasi', office:'Pejabat Perdana Menteri'},
  {count:'sites', key:'Map key', hint:'Select a building or a number to open its profile and 3D miniature.', note:'● Building   ○ Complex or approximate area. Follow each line from the miniature to its location.', swipe:'Swipe to explore the map', generic:'* Illustrative building', office:'Prime Minister’s Office'}
];

const northing=lat=>Math.asinh(Math.tan(lat*Math.PI/180));
function project(city,lon,lat) {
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
const landmarks={
  putrajaya:[[88.6,21.4,'Taman Rimba Alam'],[33,17.7,'Taman Rekreasi Presint 9'],[47.2,87.6,'Taman Ekuestrian Putrajaya']],
  kl:[[56,34.2,'Taman Tasik Titiwangsa'],[60.4,67.9,'Menara Berkembar Petronas'],[52.8,76.5,'Menara Kuala Lumpur'],[33.5,91.9,'Taman Botani Perdana']]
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
  const counts=Object.fromEntries(Object.keys(locations).map(city=>[city,results.filter(item=>item.hq.city===city).length]));
  const city=counts[requestedCity] ? requestedCity : Object.keys(locations).find(id=>counts[id]);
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
  bg.alt=''; bg.src='./cities/'+city+'-geo.webp';bg.draggable=false;
  const [west,south,east,north]=bounds[city];
  const height=1000*(northing(north)-northing(south))/((east-west)*Math.PI/180);
  stage.style.aspectRatio=String(1000/height);
  const layer=svgElement('svg',{class:'city-leaders',viewBox:'0 0 1000 '+height,'aria-hidden':true});
  stage.append(bg,layer);
  const compass=tag('span','city-compass',lang?'N':'U');
  compass.setAttribute('aria-label',lang?'North':'Utara');
  stage.append(compass);
  for(const [x,y,name] of landmarks[city]) {
    const place=tag('span','map-landmark',name);
    place.style.left=x+'%';place.style.top=y+'%';
    stage.append(place);
  }
  const key=tag('div','city-index');
  let generic=false;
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
    if(item.building.illustrative){generic=true;plate.append(tag('sup','','*'));}
    pin.append(poster(item.building),plate,tag('span','city-number',number));
    stage.append(pin);
    const entry=openButton(item,label,'city-key-item');
    entry.append(tag('b','',number),tag('span','',name));
    key.append(entry);
  });
  scroller.append(stage);
  const bar=tag('div','city-folio '+city);
  bar.append(tag('h3','',cityNames[city]),tag('p','',c.hint));
  const legend=tag('div','city-key');
  legend.append(tag('h4','',c.key),key);
  const note=tag('p','city-footnote',c.note+(generic?' '+c.generic:''));
  const attribution=tag('a','map-attribution','© OpenStreetMap contributors');
  attribution.href='https://www.openstreetmap.org/copyright';
  note.append(' · ',attribution);
  host.className='city-guide';
  host.append(nav,bar,tag('small','city-swipe',c.swipe+' ↔'),scroller,note,legend);
  if(scroller.scrollWidth>scroller.clientWidth) {
    const pins=[...stage.querySelectorAll('.city-pin')];
    const center=pins.reduce((sum,pin)=>sum+pin.offsetLeft,0)/pins.length;
    scroller.scrollLeft=center-scroller.clientWidth/2;
  }
}
