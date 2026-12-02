import {pmOffice, attachMiniature} from './buildings.js';
// Positions use a 100 × 100 drawing surface. HTML controls keep native focus and tap behaviour.
export const compactWeb = matchMedia('(max-width: 800px)');
const svgNS = 'http://www.w3.org/2000/svg';
const labels = [
  {pm:'Perdana Menteri', topics:'Topik', all:'Semua topik', hint:'Pilih portfolio untuk membuka profilnya.', compact:'Pilih topik untuk melihat portfolio di sekeliling Perdana Menteri.', note:'Warna menunjukkan topik pilihan editor. Garisan menghubungkan portfolio dengan pusat peta.'},
  {pm:'Prime Minister', topics:'Topics', all:'All topics', hint:'Select a portfolio to open its profile.', compact:'Select a topic to see its portfolios around the Prime Minister.', note:'Colours show editorial topics. Spokes connect each portfolio to the centre of the map.'}
];
function make(tag, css, text) {
  const node = document.createElement(tag);
  node.className = css;
  if (text) node.textContent = text;
  return node;
}
function svgShape(tag, attributes) {
  const shape = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attributes)) shape.setAttribute(key,value);
  return shape;
}
function position(angle,radius) {
  return {x:50+radius*Math.cos(angle), y:50+radius*Math.sin(angle)};
}
function topicButton(group,index,lang,selectGroup) {
  const button = make('button','web-topic',String(index+1).padStart(2,'0'));
  button.title = group[lang];
  button.setAttribute('aria-label',group[lang]);
  button.onclick = ()=>selectGroup(String(index));
  return button;
}
export function renderWeb({list,results,groups,lang,station,activeGroup,selectGroup}) {
  const c = labels[lang];
  const groupIds = [...new Set(results.map(item=>item.group))];
  const showTopics = compactWeb.matches && results.length > 6;
  const entries = showTopics ? groupIds : results;
  const layout = make('div','web-layout');
  const chart = make('div','web-chart');
  const mesh = svgShape('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'});
  chart.append(mesh);
  const hub = make('button','web-hub');
  hub.dataset.id = pmOffice.id;
  hub.setAttribute('aria-haspopup','dialog');
  hub.setAttribute('aria-label',c.pm+' · Perdana Putra');
  hub.title = 'Perdana Putra';
  hub.onclick = ()=>{location.hash=pmOffice.id;};
  hub.append(make('strong','', 'PM'),make('span','',c.pm));
  attachMiniature(hub,pmOffice.building);
  chart.append(hub);

  const longRing = entries.length > 12;
  for (const radius of [12,24,35,44]) {
    mesh.append(svgShape('circle',{cx:50,cy:50,r:radius,class:'web-ring'}));
  }
  entries.forEach((entry,index)=>{
    const groupId = showTopics ? entry : entry.group;
    const group = groups[groupId];
    const angle = -Math.PI/2 + index*2*Math.PI/entries.length;
    const radius = longRing ? (index%2 ? 31 : 44) : (compactWeb.matches ? 36 : 39);
    const point = position(angle,radius);
    mesh.append(svgShape('line',{x1:50,y1:50,x2:point.x,y2:point.y,stroke:group[2]}));
    const node = showTopics ? topicButton(group,groupId,lang,selectGroup) : station(entry,'web-leaf');
    node.style.left = point.x+'%';
    node.style.top = point.y+'%';
    node.style.setProperty('--node',group[2]);
    if (!showTopics) {
      attachMiniature(node,entry.building);
      node.title = entry.name[lang]+' · '+entry.building.name[lang];
      node.setAttribute('aria-label',node.title);
      if (entry.building.illustrative) node.classList.add('illustrative');
    }
    chart.append(node);
  });

  const key = make('aside','web-key');
  key.append(make('h3','',c.topics),make('p','web-hint',showTopics ? c.compact : c.hint));
  const legend = make('div','web-legend');
  groupIds.forEach(index=>{
    const button = make('button','web-key-item');
    const group = groups[index];
    button.style.setProperty('--node',group[2]);
    button.append(make('b','',String(index+1).padStart(2,'0')),make('span','',group[lang]));
    button.onclick = ()=>selectGroup(String(index));
    legend.append(button);
  });
  key.append(legend);
  if (activeGroup !== '') {
    const back = make('button','web-back',c.all);
    back.onclick = ()=>selectGroup('');
    key.append(back);
  }
  if (!showTopics && results.some(item=>item.building.illustrative)) {
    key.append(make('p','web-note',['* Bangunan ilustrasi','* Illustrative building'][lang]));
  }
  key.append(make('p','web-note',c.note));
  layout.append(chart,key);
  list.append(layout);
}
