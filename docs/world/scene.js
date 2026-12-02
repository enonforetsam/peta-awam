import * as T from '../vendor/three-atlas-r180.js';
import {buildingStands,preparePaperModel} from './paper-buildings.js';
import {locations} from '../locations.js';
import {project} from '../cities.js';
import {addLandscape,elevation,onSheet} from './landscape.js';

export function createScene(frame,items,portfolioLabel,onFailure) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  canvas.tabIndex=0;canvas.setAttribute('role','region');frame.prepend(canvas);
  const overlay=document.createElement('div');overlay.className='world-labels';frame.append(overlay);
  const world=new T.Scene(),camera=new T.OrthographicCamera(-100,100,55,-55,.1,3500);
  world.background=new T.Color(0x8da562);
  const controls=new T.OrbitControls(camera,canvas);
  controls.enableDamping=false;controls.minPolarAngle=.13;controls.maxPolarAngle=1.18;
  controls.minZoom=.70;controls.maxZoom=7;controls.rotateSpeed=.7;controls.zoomSpeed=.88;
  world.add(new T.HemisphereLight(0xfff3da,0xc0b596,1.52));
  const sun=new T.DirectionalLight(0xffefd9,2.14);sun.position.set(-65,104,52);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-121,right:121,top:99,bottom:-99,near:1,far:260});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.13;sun.shadow.bias=-.00018;world.add(sun);
  const sites=[],cityLabels=[],selectables=[],assets=new Map(),loader=new T.GLTFLoader(),lookup=new Map(items.map(i=>[i.id,i]));
  const ownedGeometries=new Set(),ownedMaterials=new Set(),ownedTextures=new Set();
  let layout=null,active=true,alive=true,raf=0,focus='all',locale=0,allowed=new Set(lookup.keys()),requested=null;
  let rectangle={x:0,z:0,width:196,depth:88},keySet='';
  const v=new T.Vector3(),ndc=new T.Vector2(),ray=new T.Raycaster();
  function releaseTree(root){
    root.traverse(obj=>{
      if(obj.geometry)ownedGeometries.add(obj.geometry);
      for(const mat of [].concat(obj.material||[])){ownedMaterials.add(mat);if(mat.map)ownedTextures.add(mat.map);}
      if(obj.isInstancedMesh)obj.dispose();
    });
  }
  function invalidate(){
    if(alive&&active&&!raf)raf=requestAnimationFrame(()=>{raf=0;if(alive&&active)draw();});
  }
  function label(cls){
    const element=document.createElement(cls==='world-city'?'span':'button');
    element.className=cls;overlay.append(element);return element;
  }
  function locate(object,w,h){
    v.set(object.x,object.y,object.z).project(camera);
    return {x:(v.x+1)*w/2,y:(1-v.y)*h/2,visible:v.z>-1&&v.z<1};
  }
  function draw(){
    const w=frame.clientWidth,h=frame.clientHeight;if(!w||!h)return;
    renderer.render(world,camera);
    const occupied=[];
    function place(element,position,width,height,force=false){
      const p=locate(position,w,h),box={l:p.x-width/2,r:p.x+width/2,t:p.y,b:p.y+height};
      const visible=p.visible&&box.l>=2&&box.r<=w-2&&box.t>=2&&box.b<=h-2 &&
        (force||!occupied.some(a=>box.l<a.r+2&&box.r>a.l-2&&box.t<a.b+2&&box.b>a.t-2));
      element.hidden=!visible;
      if(visible){element.style.left=p.x+'px';element.style.top=p.y+'px';occupied.push(box);}
    }
    for(const city of cityLabels)place(city.label,city,105,21,true);
    for(const site of sites){
      if(!site.group.visible){site.label.hidden=true;continue;}
      place(site.label,site.caption,site.labelWidth,18);
    }
  }
  function setFrustum(){
    const w=frame.clientWidth,h=frame.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.updateMatrixWorld();
    const r=rectangle;
    let ex=0,ey=0;
    for(const x of [-r.width/2,r.width/2])for(const z of [-r.depth/2,r.depth/2])for(const y of [-3,8]){
      v.set(r.x+x,y,r.z+z).applyMatrix4(camera.matrixWorldInverse);
      ex=Math.max(ex,Math.abs(v.x));ey=Math.max(ey,Math.abs(v.y));
    }
    // Frame the city landmarks inside the controls. The surrounding terrain fills the viewport.
    const verticalGutter=h<490?96:w<650?207:144;
    const half=Math.max(ey*h/Math.max(h*.50,h-verticalGutter),ex*h/(w*.966));
    // Orthographic scale is independent of camera distance. Leave room for the ground
    // under the near edge even at the lowest tilt and widest permitted zoom.
    const reach=half/controls.minZoom*Math.tan(controls.maxPolarAngle)+40;
    camera.position.sub(controls.target).setLength(Math.max(215,reach)).add(controls.target);
    camera.far=Math.max(3500,2*reach+250);
    camera.updateMatrixWorld();
    camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();invalidate();
  }
  let autoOverview=false,lastPortrait=false;
  const portraitFrame=()=>frame.clientHeight>frame.clientWidth*1.18;
  function center(which='all',single=null){
    focus=which;
    const sheet=layout?.cities[which];
    rectangle=single?{...single.place,width:35,depth:25}:sheet?{x:sheet.west+sheet.width/2,z:sheet.north+sheet.depth/2,width:sheet.width,depth:sheet.depth}:{x:0,z:0,width:196,depth:88};
    controls.target.set(rectangle.x,0,rectangle.z);
    autoOverview=which==='all'&&!single;lastPortrait=portraitFrame();
    const portraitOverview=autoOverview&&lastPortrait;
    const angle=portraitOverview?new T.Vector3(142,191,24):new T.Vector3(5,116,143);
    camera.position.copy(controls.target).add(angle);
    camera.zoom=1;camera.lookAt(controls.target);controls.update();setFrustum();
  }
  function transform(action){
    autoOverview=false;
    if(action==='in'||action==='out'){
      camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*(action==='in'?1.38:1/1.38)));
      camera.updateProjectionMatrix();
    }else{
      const offset=camera.position.clone().sub(controls.target);
      if(action==='up'||action==='down'){
        const polar=Math.min(controls.maxPolarAngle,Math.max(controls.minPolarAngle,controls.getPolarAngle()+(action==='up'?-.15:.15)));
        const theta=controls.getAzimuthalAngle(),r=offset.length();
        offset.set(r*Math.sin(polar)*Math.sin(theta),r*Math.cos(polar),r*Math.sin(polar)*Math.cos(theta));
      }else offset.applyAxisAngle(new T.Vector3(0,1,0),action==='left'?-.24:.24);
      camera.position.copy(controls.target).add(offset);controls.update();
    }
    invalidate();
  }
  function update(ids,lang,city){
    allowed=new Set(ids);locale=lang;requested=city;
    canvas.setAttribute('aria-label',lang?'3D map. Arrow keys rotate and tilt. Plus and minus zoom. Home resets.':'Peta 3D. Kekunci anak panah memutar dan mencondongkan peta. Tambah dan tolak untuk zum. Home menetapkan semula.');
    for(const site of sites){
      site.group.visible=allowed.has(site.item.id);
      const precision={building:['Bangunan','Building'],complex:['Anggaran kompleks','Approximate complex'],area:['Anggaran kawasan','Approximate area']}[site.location.precision][lang];
      site.label.title=site.item.name[lang]+' · '+precision+' · '+site.location.site;
      site.label.setAttribute('aria-label',site.label.title);
    }
    const signature=[...allowed].join(',')+'/'+city;
    if(layout&&sites.length&&signature!==keySet){
      keySet=signature;
      const visible=sites.filter(s=>s.group.visible),cities=new Set(visible.map(s=>s.city));
      center(cities.size===1?visible[0].city:(city||'all'),visible.length===1?visible[0]:null);
    }
    renderer.shadowMap.needsUpdate=true;invalidate();
  }
  function key(e){
    const action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','=':'in','-':'out'}[e.key];
    if(action){e.preventDefault();transform(action);}
    else if(e.key==='Home'){e.preventDefault();center();}
  }
  let down=null;
  function start(e){down={x:e.clientX,y:e.clientY,id:e.pointerId};}
  function pick(e){
    if(!down||e.pointerId!==down.id||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down=null;return;}
    down=null;
    const rect=canvas.getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(selectables.filter(obj=>allowed.has(obj.userData.portfolio)),false)[0];
    if(hit)location.hash=hit.object.userData.portfolio;
  }
  function lost(e){e.preventDefault();if(alive)onFailure();}
  canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('keydown',key);
  canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointerup',pick);
  controls.addEventListener('change',()=>{
    // Pan across both cities and their greenbelt while keeping the surface in reach.
    const target=controls.target;
    v.set(Math.max(-130,Math.min(130,target.x))-target.x,-target.y,Math.max(-85,Math.min(85,target.z))-target.z);
    target.add(v);camera.position.add(v);invalidate();
  });
  controls.addEventListener('start',()=>{autoOverview=false;});
  const resize=new ResizeObserver(()=>{
    if(!active)return;
    if(autoOverview&&lastPortrait!==portraitFrame())center();
    else setFrustum();
  });
  resize.observe(frame);
  async function setup(){
    const response=await fetch('./world/layout.json');if(!response.ok)throw Error('layout');
    layout=await response.json();if(!alive)return;
    const texture=await new T.TextureLoader().loadAsync('./world/terrain.webp');
    if(!alive){texture.dispose();return;}
    const ring=new T.RingGeometry(.39,.67,24),disc=new T.CircleGeometry(.54,24);
    for(const city of ['kl','putrajaya']){
      const sheet=layout.cities[city],color=city==='kl'?0x904426:0x13564e;
      const dotMaterial=new T.MeshBasicMaterial({color,side:T.DoubleSide});
      const stroke=new T.LineBasicMaterial({color});
      const badge=label('world-city');badge.classList.add(city);badge.textContent=city==='kl'?'Kuala Lumpur':'Putrajaya';
      cityLabels.push({label:badge,x:sheet.west+sheet.width*.49,y:.8,z:sheet.north+sheet.depth+4.6});
      for(const [id,loc] of Object.entries(locations[city])){
        const item=lookup.get(id),[x,y]=project(city,loc.lon,loc.lat);
        const anchor=onSheet(sheet,x/100,y/100),place=onSheet(sheet,(x+loc.offset[0])/100,(y+loc.offset[1])/100);
        const group=new T.Group();world.add(group);
        const dot=new T.Mesh(loc.precision==='building'?disc:ring,dotMaterial);
        dot.rotation.x=-Math.PI/2;dot.position.set(anchor.x,elevation(anchor.x,anchor.z)+.19,anchor.z);
        dot.userData.portfolio=id;group.add(dot);selectables.push(dot);
        const route=[];
        for(let i=0;i<=18;i++){const t=i/18,px=anchor.x+(place.x-anchor.x)*t,pz=anchor.z+(place.z-anchor.z)*t;route.push(new T.Vector3(px,elevation(px,pz)+.15,pz));}
        group.add(new T.Line(new T.BufferGeometry().setFromPoints(route),stroke));
        const element=label('world-name');element.type='button';element.dataset.id=id;element.setAttribute('aria-haspopup','dialog');
        element.append(portfolioLabel(item));if(item.building.illustrative)element.append('*');
        element.onclick=()=>{location.hash=id;};
        sites.push({item,city,location:loc,anchor,place,group,label:element,labelWidth:31+item.code.length*7,caption:{x:place.x,z:place.z+2.1,y:elevation(place.x,place.z)+.1}});
      }
    }
    addLandscape(world,layout,texture,sites);
    center(requested||'all');update(allowed,locale,requested);
    const makeStand=buildingStands();
    await Promise.all(sites.map(async site=>{
      const asset=site.item.building.asset;
      if(!assets.has(asset))assets.set(asset,loader.loadAsync('./buildings/'+asset+'.glb').then(result=>{
        preparePaperModel(result.scene);return result;
      }));
      const {scene:model}=await assets.get(asset);
      if(!alive){releaseTree(model);disposeResources();return;}
      const object=model.clone(true);object.rotation.y=-.40;
      let box=new T.Box3().setFromObject(object);const dims=box.getSize(new T.Vector3());
      const sz=site.city==='kl'?11:8.25;
      const scale=Math.min(sz/Math.max(dims.x,dims.z),sz*1.16/dims.y);
      object.scale.setScalar(scale);box=new T.Box3().setFromObject(object);
      const mid=box.getCenter(new T.Vector3()),p=site.place;
      const baseY=elevation(p.x,p.z)-.09;
      const stand=makeStand(dims.x*scale,dims.z*scale);
      stand.position.set(p.x,baseY,p.z);
      stand.userData.portfolio=site.item.id;site.group.add(stand);selectables.push(stand);
      object.position.set(p.x-mid.x,baseY+.53-box.min.y,p.z-mid.z);
      object.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.userData.portfolio=site.item.id;selectables.push(m);}});
      site.group.add(object);site.caption.z=p.z+Math.min(sz*.5,Math.max(1.6,dims.z*scale*.48));
      renderer.shadowMap.needsUpdate=true;invalidate();
    }));
    invalidate();
  }
  function disposeResources(){
    for(const set of [ownedTextures,ownedMaterials,ownedGeometries]){for(const item of set)item.dispose();set.clear();}
  }
  function dispose(){
    if(!alive)return;alive=false;cancelAnimationFrame(raf);resize.disconnect();controls.dispose();
    canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('keydown',key);
    canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointerup',pick);
    releaseTree(world);disposeResources();sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();overlay.remove();
  }
  center();
  return {ready:setup(),update,center,transform,dispose,setActive(value){active=value;if(value){setFrustum();invalidate();}}};
}
