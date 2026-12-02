import {closeWorld} from './world/view.js';
import {locations,gazetteer} from './locations.js';
import {cityNames,renderCities} from './cities.js';
import {pmOffice, showBuilding} from './buildings.js';
import {renderWeb, compactWeb} from './web.js';
const $ = id => document.getElementById(id);
const groups = [
  ['Pentadbiran & keselamatan','Government & security','#ccf18f'],
  ['Pendidikan & masyarakat','Education & society','#ffc2c6'],
  ['Ekonomi & pekerjaan','Economy & work','#ffd684'],
  ['Infrastruktur & wilayah','Infrastructure & regions','#91d6fd'],
  ['Alam & sumber','Environment & resources','#8de4bb'],
  ['Teknologi & budaya','Technology & culture','#d4bcff']
];
const copy = [
  {scope:'Malaysia / Persekutuan', title:'Peta kementerian Malaysia',lead:'Cari kementerian mengikut urusan anda dan terus ke laman rasmi.',searchLabel:'Apa yang anda perlukan?',placeholder:'Cari urusan, kementerian atau singkatan',example:'Contoh: MyKad, cukai jalan, KKM',web:'Jejaring',webTitle:'Jejaring Perdana Menteri',cities:'Peta bandar',citiesTitle:'Peta ibu pejabat',map:'Laluan',list:'Senarai',filterLabel:'Topik',all:'Semua topik',boardKicker:'27 kementerian + Jabatan Perdana Menteri',mapTitle:'Laluan mengikut topik',listTitle:'Direktori portfolio',count:'portfolio',line:'Laluan',foot:'Projek komuniti bebas. Laluan mewakili topik pilihan editor. Liputan perkhidmatan dan agensi masih terhad.',roster:'Sumber senarai kementerian',feedback:'Cadangkan pembetulan',credits:'Kredit logo',close:'Tutup',site:'Portal rasmi',reference:'Rujukan organisasi',tasks:'Urusan berkaitan',empty:'Tiada portfolio sepadan. Cuba nama dalam bahasa lain atau pilih semua topik.',reset:'Kosongkan carian dan penapis',error:'Peta gagal dimuatkan.',retry:'Cuba lagi'},
  {scope:'Malaysia / Federal government',title:'Malaysia’s ministry map',lead:'Find the ministry for your question and go straight to its official website.',searchLabel:'What do you need?',placeholder:'Search a task, ministry or abbreviation',example:'Try MyKad, road tax or KKM',web:'Spiderweb',webTitle:'Prime Minister’s web',cities:'City map',citiesTitle:'Headquarters atlas',map:'Routes',list:'List',filterLabel:'Topic',all:'All topics',boardKicker:'27 ministries + Prime Minister’s Department',mapTitle:'Routes by topic',listTitle:'Portfolio directory',count:'portfolios',line:'Route',foot:'Independent community project. Routes show editorial topics. Agency and service coverage is partial.',roster:'Ministry roster source',feedback:'Suggest a correction',credits:'Artwork credits',close:'Close',site:'Official portal',reference:'Organisation reference',tasks:'Related tasks',empty:'No matching portfolios. Try a different term or select all topics.',reset:'Clear search and filters',error:'The map could not load.',retry:'Try again'}
];
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'en' ? 1 : 0;
let view = ['map','web','list','cities'].includes(params.get('view')) ? params.get('view') : 'cities';
let requestedCity = Object.hasOwn(cityNames,params.get('city')) ? params.get('city') : null;
let items = [];
let ready = false;
let failed = false;
const dialog = $('profile');
function element(tag, text, css) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (css) node.className = css;
  return node;
}
function setPressed(id, value) { $(id).setAttribute('aria-pressed', String(value)); }
function syncURL() {
  const url = new URL(location.href);
  if (lang) url.searchParams.set('lang','en'); else url.searchParams.delete('lang');
  url.searchParams.set('view',view);
  if(view === 'cities' && requestedCity) url.searchParams.set('city',requestedCity); else url.searchParams.delete('city');
  history.replaceState(null,'',url);
}
function translate() {
  const c = copy[lang];
  document.documentElement.lang = lang ? 'en' : 'ms';
  document.title = 'Peta Awam · ' + c.title;
  for (const key of ['scope','title','lead','searchLabel','example','cities','map','web','list','filterLabel','boardKicker','foot','roster','feedback','credits','close']) $(key).textContent = c[key];
  $('search').placeholder = lang?'Search ministries or services':'Cari kementerian atau urusan';
  $('explore').textContent=lang?'Explore':'Teroka';
  $('menuTitle').textContent=lang?'Explore the atlas':'Teroka peta';
  $('menuClose').setAttribute('aria-label',c.close);
  syncScreenButton();
  const current = $('group').value;
  $('group').replaceChildren(new Option(c.all,''), ...groups.map((g,i)=>new Option(g[lang],String(i))));
  $('group').value = current;
  setPressed('ms',!lang); setPressed('en',!!lang);
  render(); showProfile();
}
function matched() {
  const terms = $('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const topic = $('group').value;
  const pool = view === 'cities' ? [...items,pmOffice] : items;
  return pool.filter(item => {
    if (topic !== '' && item.group !== Number(topic)) return false;
    const words = [item.code,item.id,...item.short,...item.name,...(groups[item.group] || []).slice(0,2),cityNames[item.hq.city],item.hq.city,item.keywords,...(item.tasks || []).flatMap(t=>t.slice(0,2))].join(' ').toLowerCase();
    return terms.every(t=>words.includes(t));
  });
}
function portfolioLabel(item, profile = false) {
  const label = element('span',undefined,'portfolio-label');
  const specific = item.id === 'moe' || item.id === 'mohe';
  const mark = element('img');
  mark.src = './artwork/' + (specific ? item.id : 'federal') + '.webp';
  mark.alt = profile ? (specific ? 'Logo · ' + item.name[lang] : ['Jata Negara Malaysia','Federal coat of arms of Malaysia'][lang]) : '';
  mark.addEventListener('error',()=>mark.hidden = true,{once:true});
  label.append(mark,element('b',item.code));
  return label;
}
function station(item, css) {
  const button = element('button',undefined,css);
  button.dataset.id = item.id;
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label',item.code + ' · ' + item.name[lang]);
  button.append(portfolioLabel(item),element('span',css === 'entry' ? item.name[lang] : item.short[lang],'station-name'));
  button.addEventListener('click',()=>{location.hash = item.id;});
  return button;
}
function render() {
  const c = copy[lang], list = $('lines');
  document.body.classList.toggle('map-page',view==='cities');
  $('mapKeySlot').replaceChildren();
  if(view!=='cities'||!ready)closeWorld();
  $('board').classList.toggle('city-board',view === 'cities');
  for (const id of ['cities','map','web','list']) setPressed(id,view === id);
  $('boardTitle').textContent = c[view + 'Title'];
  $('reset').hidden = true; list.className = ''; list.replaceChildren();
  if (!ready) {
    $('count').textContent = '';
    if (failed) {
      list.append(element('p',c.error,'empty'));
      const retry = element('button',c.retry);
      retry.onclick = load; list.append(retry);
    }
    return;
  }
  const results = matched();
  $('count').textContent = results.length + ' / ' + items.length + ' ' + c.count;
  if(view === 'cities') $('count').textContent=results.length+' / '+(items.length+1)+' '+(lang?'sites':'lokasi');
  if (!results.length) {
    closeWorld();
    list.append(element('p',c.empty,'empty'));
    $('reset').hidden = false; $('reset').textContent = c.reset; return;
  }
  if (view === 'cities') {
    renderCities({host:list,results,allSites:[...items,pmOffice],lang,requestedCity,portfolioLabel,choose:id=>{
      requestedCity=id;list.dataset.openedCity=id;syncURL();
    }});
    return;
  }
  if (view === 'web') {
    renderWeb({list,results,groups,lang,station,activeGroup:$('group').value,selectGroup});
    return;
  }
  if (view === 'list') {
    list.className = 'directory';
    results.sort((a,b)=>a.name[lang].localeCompare(b.name[lang],lang?'en':'ms'));
    for (const item of results) list.append(station(item,'entry'));
    return;
  }
  groups.forEach((g,i)=>{
    const members = results.filter(item=>item.group === i);
    if (!members.length) return;
    const line = element('section',undefined,'line');
    line.style.setProperty('--route',g[2]);
    const title = element('div');
    title.append(element('span',c.line+' '+String(i+1).padStart(2,'0'),'line-id'),element('h3',g[lang]));
    const stations = element('div',undefined,'stations');
    for (const item of members) stations.append(station(item,'stop'));
    line.append(title,stations); list.append(line);
  });
}
function link(label,url) {
  const anchor = element('a',label);
  anchor.href = url;
  return anchor;
}
function showProfile() {
  const id = location.hash.slice(1);
  const item = id === pmOffice.id ? pmOffice : items.find(row=>row.id === id);
  if (!item) {
    if(dialog.open) dialog.close();
    return;
  }
  const c=copy[lang];
  $('profileGroup').textContent=item === pmOffice ? ['Malaysia / Persekutuan','Malaysia / Federal government'][lang] : groups[item.group][lang];
  $('profileCode').replaceChildren(item === pmOffice ? element('b','PM','portfolio-label') : portfolioLabel(item,true));
  $('profileTitle').textContent=item.name[lang];
  $('otherName').textContent=item.name[1-lang];
  const links=$('links');
  links.replaceChildren(link(c.site+' · '+new URL(item.url).hostname.replace(/^www\./,''),item.url));
  links.append(link((lang?'Headquarters':'Ibu pejabat')+' · '+cityNames[item.hq.city],item.hq.source));
  const locationRecord=locations[item.hq.city][item.id];
  const precision={building:['Bangunan','Building'],complex:['Anggaran kompleks','Approximate complex'],area:['Anggaran kawasan','Approximate area']}[locationRecord.precision][lang];
  links.append(link(precision+' · '+locationRecord.site,locationRecord.source==='gazetteer'?gazetteer:locationRecord.source));
  if(item.reference) links.append(link(c.reference,item.reference));
  if(item.artworkSource) links.append(link(['Lihat logo di laman rasmi','View artwork on the official site'][lang],item.artworkSource));
  if(item.tasks) {
    links.append(element('h3',c.tasks));
    for(const task of item.tasks) links.append(link(task[lang],task[2]));
  }
  if (!dialog.open) dialog.showModal();
  showBuilding($('profileBuilding'),item.building,lang);
}
for(const [index,id] of ['ms','en'].entries()) $(id).onclick=()=>{lang=index;syncURL();translate();};
for(const id of ['cities','map','web','list']) $(id).onclick=()=>{view=id;$('mapMenu').close();syncURL();render();};
$('reset').onclick=()=>{$('search').value='';$('group').value='';render();$('search').focus();};
$('search').oninput=render;
$('group').onchange=render;
function selectGroup(value) {
  $('group').value = value;
  render();
  $('lines').querySelector('.web-leaf, .web-topic')?.focus({preventScroll:true});
}
compactWeb.addEventListener('change',()=>{if (view === 'web') render();});
function closeProfile() {
  const id=location.hash.slice(1);
  history.replaceState(null,'',location.pathname+location.search);
  dialog.close();
  if(document.activeElement?.dataset.id===id) return;
  document.querySelector('[data-id="'+CSS.escape(id)+'"]')?.focus();
}
dialog.addEventListener('close',()=>{if (!dialog.open) $('profileBuilding').replaceChildren();});
$('close').onclick=closeProfile;
dialog.addEventListener('cancel',e=>{e.preventDefault();closeProfile();});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeProfile();}});
window.addEventListener('hashchange',showProfile);
const mapMenu=$('mapMenu');
$('menuOpen').onclick=()=>mapMenu.showModal();
$('menuClose').onclick=()=>mapMenu.close();
mapMenu.addEventListener('click',event=>{
  if(event.target.closest('.city-key-item')) mapMenu.close();
  else if(event.target===mapMenu){
    const box=mapMenu.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)mapMenu.close();
  }
});
function syncScreenButton(){
  const b=$('screenToggle'),full=Boolean(document.fullscreenElement);
  b.hidden=!document.fullscreenEnabled;
  b.setAttribute('aria-pressed',String(full));
  b.title=lang?(full?'Exit fullscreen':'Enter fullscreen'):(full?'Keluar skrin penuh':'Buka skrin penuh');
  b.setAttribute('aria-label',b.title);
}
document.addEventListener('fullscreenchange',syncScreenButton);
$('screenToggle').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{syncScreenButton();}
};
async function load() {
  failed=false;render();$('board').setAttribute('aria-busy','true');
  try {
    const res=await fetch('./portfolios.json');
    if(!res.ok) throw new Error('Directory unavailable');
    items=await res.json();ready=true;
  } catch {failed=true;}
  $('board').setAttribute('aria-busy','false');render();showProfile();
}
translate();load();
