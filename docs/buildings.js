const words = [
  {rotate:'Seret untuk memutar. Gunakan kekunci anak panah dengan papan kekunci.', unavailable:'Paparan 3D tidak tersedia. Pratonton bangunan dipaparkan.', preview:'Miniatur 3D', illustrative:'Bangunan ilustrasi'},
  {rotate:'Drag or use the arrow keys to rotate.', unavailable:'3D is unavailable. Showing the building preview.', preview:'3D miniature', illustrative:'Illustrative building'}
];

export const pmOffice = {
  id:'pm-office',code:'PM',short:['Pejabat Perdana Menteri','Prime Minister’s Office'],keywords:'PMO Perdana Putra',hq:{city:'putrajaya',source:'https://www.pmo.gov.my/en/contact-us/'},name:['Perdana Menteri','Prime Minister'],url:'https://www.pmo.gov.my/',
  building:{asset:'perdana-putra',name:['Perdana Putra','Perdana Putra'],illustrative:false}
};

function assetPath(building, ext) {
  return './buildings/'+building.asset+'.'+ext;
}
export function poster(building) {
  const image = document.createElement('img');
  image.src = assetPath(building,'webp');
  image.alt = '';
  image.className = 'building-poster';
  image.decoding = 'async';
  return image;
}

let viewerModule;
function loadViewer() {
  viewerModule ??= import('./vendor/model-viewer-4.4.0.min.js').catch(error=>{
    viewerModule = undefined;
    throw error;
  });
  return viewerModule;
}

function model(building) {
  const viewer = document.createElement('model-viewer');
  viewer.setAttribute('camera-orbit','32deg 68deg auto');
  viewer.setAttribute('interaction-prompt','none');
  viewer.setAttribute('shadow-intensity','0.65');
  viewer.setAttribute('environment-image','neutral');
  viewer.setAttribute('src',assetPath(building,'glb'));
  return viewer;
}

// Only the pointed-at building gets a live map preview. Touch devices use the profile viewer.
export function attachMiniature(node,building) {
  const tile = document.createElement('span');
  tile.className = 'building-tile';
  tile.setAttribute('aria-hidden','true');
  tile.append(poster(building));
  node.prepend(tile);
  if (!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) return;
  let timer;
  let generation = 0;
  function stop() {
    generation++;
    clearTimeout(timer);
    tile.querySelector('model-viewer')?.remove();
  }
  node.addEventListener('pointerenter',()=>{
    const current = ++generation;
    timer = setTimeout(async()=>{
      try {
        await loadViewer();
        if (current !== generation || !node.isConnected || !node.matches(':hover')) return;
        const viewer = model(building);
        viewer.setAttribute('auto-rotate','');
        viewer.setAttribute('auto-rotate-delay','0');
        viewer.setAttribute('rotation-per-second','18deg');
        viewer.tabIndex = -1;
        viewer.addEventListener('load',()=>viewer.classList.add('ready'),{once:true});
        viewer.addEventListener('error',stop,{once:true});
        tile.append(viewer);
      } catch { /* The local poster remains visible. */ }
    },450);
  });
  node.addEventListener('pointerleave',stop);
  node.addEventListener('click',stop);
}

export function showBuilding(container,building,lang) {
  const c = words[lang];
  const figure = document.createElement('figure');
  const stage = document.createElement('div');
  stage.className = 'building-stage';
  stage.append(poster(building));
  const caption = document.createElement('figcaption');
  const name = document.createElement('strong');
  name.textContent = building.name[lang];
  const status = document.createElement('span');
  status.textContent = c.preview;
  caption.append(name,status);
  figure.append(stage,caption);
  container.replaceChildren(figure);
  function fallback() {
    stage.querySelector('model-viewer')?.remove();
    stage.classList.remove('ready');
    status.textContent = c.unavailable;
  }
  loadViewer().then(()=>{
    if (!stage.isConnected) return;
    const viewer = model(building);
    viewer.setAttribute('alt',building.name[lang]+' · '+c.preview);
    viewer.setAttribute('camera-controls','');
    viewer.setAttribute('touch-action','pan-y');
    viewer.addEventListener('load',()=>{
      stage.classList.add('ready');
      status.textContent = c.rotate;
    },{once:true});
    viewer.addEventListener('error',fallback,{once:true});
    stage.append(viewer);
  }).catch(fallback);
}
