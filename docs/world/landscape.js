import * as T from '../vendor/three-atlas-r180.js';
import {paperPlantShapes,paperPlanting,plantForegroundCuttings} from './paper-foliage.js';
import {paperFinish} from './paper.js';
import {parkHeight,parkReliefHeight,plantParkland} from './parkland.js';

export function elevation(x,z) {
  const rim=Math.min(1.3,Math.max(0,(Math.abs(z)-32)/16));
  const hill=(cx,cz,rx,rz,h)=>h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
  const ridges=hill(-76,-31,16,9,6.5)+hill(-54,-38,19,8,7.5)+hill(-15,-37,13,9,6)+hill(49,-42,18,7,5)+hill(-68,34,17,8,3.4);
  const beyond=Math.min(1,Math.max(0,(Math.abs(z)-42)/23,(Math.abs(x)-98)/23));
  const rolling=2.3*Math.sin(x*.061+z*.047)+1.9*Math.cos(z*.089-x*.032)+1.1*Math.sin(x*.116-z*.072);
  const base=beyond*beyond*(3-2*beyond)*rolling+ridges+.13*Math.sin(x*.17+z*.13)+.13*Math.cos(z*.23)+rim*rim*(1.8+.8*Math.sin(x*.13));
  return parkHeight(x,z,base);
}
export function onSheet(sheet,u,v) {
  return {x:sheet.west+sheet.width*u,z:sheet.north+sheet.depth*v};
}

// Keep fine relief under the two maps and taper the grid resolution into the countryside.
function groundAxis(core) {
  const positive=[];
  for(let d=2;d<=core;d+=2)positive.push(d);
  for(let d=core+4;d<=220;d+=4)positive.push(d);
  for(let d=235;d<=445;d+=15)positive.push(d);
  positive.push(550,800,1200,2400,6000);
  return [...positive.map(n=>-n).reverse(),0,...positive];
}
function terrain(scene,layout,texture) {
  const xs=groundAxis(142),zs=groundAxis(92);
  const positions=[],uv=[],colors=[],indices=[];
  const pasture=new T.Color(0xb4c579),wood=new T.Color(0x4b8758),color=new T.Color(),upland=new T.Color(0x427864);
  for(let row=0;row<zs.length;row++)for(let col=0;col<xs.length;col++){
    const x=xs[col],z=zs[row];
    const wash=.49+.21*Math.sin(x*.093+z*.064)+.17*Math.sin(z*.117-x*.028)+.12*Math.cos(x*.04-z*.135);
    color.copy(pasture).lerp(wood,wash);
    const y=elevation(x,z)-parkReliefHeight(x,z);
    if(Math.abs(z)>42||Math.abs(x)>101)color.lerp(upland,Math.min(.75,Math.max(0,y-4)*.055));
    positions.push(x,y,z);uv.push(x/layout.width+.5,.5-z/layout.depth);colors.push(color.r,color.g,color.b);
    if(row&&col){
      const d=row*xs.length+col,c=d-1,b=d-xs.length,a=b-1;
      indices.push(a,c,b,c,d,b);
    }
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh.setIndex(indices);mesh.computeVertexNormals();
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material=new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:1});
  // The city texture ends at its geographic bounds. Blend its painted margin into the same ground mesh.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 border = min(vMapUv, 1.0 - vMapUv);
      float ink = smoothstep(0.0, 0.075, min(border.x * 2.0, border.y));
      diffuseColor.rgb *= mix(vColor, texture2D(map, vMapUv).rgb, ink);
    `).replace('#include <color_fragment>','');
  };
  const ground=new T.Mesh(mesh,paperFinish(material));ground.receiveShadow=true;scene.add(ground);
}

export function addLandscape(scene,layout,texture,sites) {
  terrain(scene,layout,texture);
  const shapes={
    block:new T.BoxGeometry(1,1,1),round:new T.SphereGeometry(.5,12,8),
    leaf:new T.IcosahedronGeometry(.53,1),post:new T.CylinderGeometry(.5,.5,1,12),
    taper:new T.CylinderGeometry(.34,.5,1,10),spire:new T.ConeGeometry(.5,1,10),
    roof:new T.ConeGeometry(.7,1,4),...paperPlantShapes()
  };
  const batches=new Map(),origin=new T.Object3D();
  function prop(shape,x,y,z,w,h,d,color,rotation=0,tilt=0){
    origin.position.set(x,y,z);origin.scale.set(w,h,d);origin.rotation.set(0,rotation,tilt);origin.updateMatrix();
    if(!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([origin.matrix.clone(),color]);
  }
  let sequence=3206;
  function rand(){sequence=(1664525*sequence+1013904223)>>>0;return sequence/4294967296;}
  const {tree,palm}=paperPlanting(prop,elevation,rand);
  function pavilion(x,z,s){
    const y=elevation(x,z);
    prop('block',x,y+.15*s,z,3.72*s,.30*s,3.12*s,0xbc8250);
    prop('block',x,y+.35*s,z,3.82*s,.14*s,3.18*s,0xf2d59b);
    for(const a of [-1,1])for(const b of [-1,1])prop('post',x+a*1.3*s,y+1.1*s,z+b*s,.24*s,2*s,.24*s,0x98683c);
    prop('roof',x,y+2.55*s,z,4.45*s,1.48*s,4.02*s,0xf0b881,Math.PI/4);
    prop('roof',x,y+2.70*s,z,4.28*s,1.60*s,3.88*s,0xc56d48,Math.PI/4);
  }
  function towers(x,z){
    const y=elevation(x,z);
    prop('block',x,y+.10,z,5.74,.20,2.98,0xba9a75);
    prop('block',x,y+.25,z,5.65,.12,2.87,0xf0debb);
    for(const offset of [-1.45,1.45]){
      const tx=x+offset;
      for(const [base,h,w] of [[0,4.6,2],[4.6,3.5,1.65],[8.1,2.2,1.27],[10.3,1,.86]]){
        prop('taper',tx,y+base+h/2,z,w,h,w,0x8a9e9a);
        for(let i=.2;i<h;i+=.59)prop('post',tx,y+base+i,z,w*(1-.25*i/h)+.1,.12,w*(1-.25*i/h)+.1,0xf8edd3);
      }
      prop('spire',tx,y+12.45,z,.67,2.4,.67,0xe8e3cc);
    }
    prop('block',x,y+5.66,z,2.9,.45,.58,0x67857e);
    prop('block',x,y+5.96,z,2.93,.14,.77,0xf3e3c5);
    for(const sign of [-1,1])prop('block',x+sign*.59,y+5.06,z,.11,1.16,.13,0xd7d7bb,0,-sign*.63);
  }
  function tower(x,z){
    const y=elevation(x,z);
    prop('taper',x,y+3.6,z,.8,7.2,.8,0xf4e7ca);
    prop('taper',x,y+7.6,z,2.9,1.1,2.9,0xc07968);
    prop('round',x,y+8.2,z,3.2,1.1,3.2,0xeeaf86);
    prop('post',x,y+8.65,z,1.9,.35,1.9,0x527f87);
    prop('spire',x,y+10.3,z,.46,3.25,.46,0xeaddc4);
  }
  function mosque(x,z){
    const y=elevation(x,z);
    prop('block',x,y+.10,z,5.25,.20,4.63,0xbb916e);
    prop('block',x,y+.27,z,5.10,.15,4.47,0xf6dec0);
    prop('block',x,y+1.01,z,4.32,1.36,3.84,0xedb39c);
    prop('block',x,y+1.73,z,4.60,.17,4.05,0xffd7b9);
    // Tiny printed recesses in the two arcades make the miniature legible from every side.
    for(const side of [-1,1]){
      for(const offset of [-1.32,-.44,.44,1.32])
        prop('arch',x+offset,y+.96,z+side*1.929,.54,1.08,1,0x896557,side>0?0:Math.PI);
      for(const offset of [-1.17,0,1.17])
        prop('arch',x+side*2.169,y+.96,z+offset,.55,1.08,1,0x986b58,side*Math.PI/2);
    }
    prop('post',x,y+1.91,z,2.99,.36,2.99,0xca8e7a);
    prop('post',x,y+2.10,z,3.13,.12,3.13,0xffd5b9);
    prop('dome',x,y+2.14,z,3.24,1.60,3.24,0xe28f9a);
    prop('spire',x,y+3.96,z,.23,.54,.23,0xd8ae56);
    for(const a of [-1,1])for(const b of [-1,1]){
      prop('post',x+a*1.88,y+1.16,z+b*1.65,.48,1.7,.48,0xf0bea4);
      prop('dome',x+a*1.88,y+2.01,z+b*1.65,.71,.42,.71,0xd999a4);
    }
    prop('taper',x+2.80,y+2.72,z-.85,.63,5.39,.63,0xf3c1a9);
    for(const h of [2.39,3.61,4.79])prop('post',x+2.8,y+h,z-.85,.79,.13,.79,0xf8d8bd);
    prop('spire',x+2.8,y+5.68,z-.85,.67,.88,.67,0xd78890);
  }
  function horse(x,z) {
    const y=elevation(x,z);prop('round',x,y+.83,z,1.55,.84,.62,0xaa5b37);
    for(const a of [-.48,.48])for(const b of [-.19,.19])prop('post',x+a,y+.34,z+b,.13,.7,.13,0x835237);
    prop('round',x+.62,y+1.25,z,.52,.94,.4,0xb46943,0,-.35);
    prop('round',x+.93,y+1.55,z,.65,.39,.38,0xa35e39);
  }
  // Scale the showpiece landmarks around their surveyed bases.
  function showpiece(build,scale){
    return (x,z)=>{
      const previous=new Map([...batches].map(([shape,list])=>[shape,list.length]));
      build(x,z);
      const base=elevation(x,z);
      const matrix=new T.Matrix4().makeTranslation(x,base,z)
        .multiply(new T.Matrix4().makeScale(scale,scale,scale))
        .multiply(new T.Matrix4().makeTranslation(-x,-base,-z));
      for(const [shape,list] of batches)for(let i=previous.get(shape)||0;i<list.length;i++)list[i][0].premultiply(matrix);
    };
  }
  const landmarks=[
    ['kl',.604,.679,showpiece(towers,1.45)],['kl',.528,.765,showpiece(tower,1.4)],['putrajaya',.514,.228,showpiece(mosque,1.35)],
    ['kl',.56,.342,pavilion],['putrajaya',.33,.177,pavilion],
    ['putrajaya',.472,.876,(x,z)=>{pavilion(x,z,1);horse(x+2.8,z+1.2);horse(x+4.2,z+.1);}]
  ];
  const keep=sites.flatMap(s=>[s.anchor,s.place]);
  for(const [id,u,v,build] of landmarks){const p=onSheet(layout.cities[id],u,v);build(p.x,p.z,1);keep.push(p);}
  // Populate the illustrated transition and parkland; leave the mapped water clear.
  const image=document.createElement('canvas');image.width=256;image.height=120;
  const ctx=image.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.image,0,0,256,120);
  const pixels=ctx.getImageData(0,0,256,120).data;
  for(let i=0;i<3000;i++){
    const x=(rand()-.5)*198,z=(rand()-.5)*91;
    if(Math.abs(x/99)**4+Math.abs(z/45)**4>.9)continue;
    const ix=Math.floor((x/layout.width+.5)*256),iz=Math.floor((z/layout.depth+.5)*120),p=4*(iz*256+ix);
    if(pixels[p+1]<pixels[p]*1.04 || pixels[p+2]>pixels[p+1]*.82)continue;
    if(keep.some(k=>(k.x-x)**2+(k.z-z)**2<9))continue;
    if(rand()>(Math.abs(x+6)<7?.73:.19))continue;
    tree(x,z,.52+rand()*.72,rand()<.06);
  }
  for(const [cx,cz,rx,rz] of [[-74,-32,14,5],[-53,-36,12,6],[-71,33,14,5],[-14,-34,9,5],[48,-40,10,4]]){
    for(let i=0;i<37;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
      if(Math.abs(x/99)**4+Math.abs(z/46)**4<.90&&keep.every(k=>Math.hypot(k.x-x,k.z-z)>3.3))
        tree(x,z,.7+rand()*.78,rand()<.085);
    }
  }
  for(const z of [-27,-20,-9,6,14,24,32]){
    const x=-6+2.6*Math.sin(z*.125)+1.5*Math.sin(.26*z);
    palm(x-1.65,z,.88);palm(x+1.75,z+.35,.8);
  }
  for(const [id,u,v] of [['kl',.335,.919],['putrajaya',.886,.214]]){
    const p=onSheet(layout.cities[id],u,v);
    for(let i=0;i<8;i++)tree(p.x+(rand()-.5)*5,p.z+(rand()-.5)*4,.76+rand()*.55,i===2);
  }
  // A suspended paper walkway forms a single scenic vignette in the KL-side woodland.
  const start={x:-58,z:-41},end={x:-44,z:-37.8};
  const dx=end.x-start.x,dz=end.z-start.z,length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
  const sideX=-dz/length,sideZ=dx/length;
  const startY=elevation(start.x,start.z)+3.5,endY=elevation(end.x,end.z)+3.1;
  const deckY=t=>(1-t)*startY+t*endY-1.48*Math.sin(Math.PI*t);
  for(let n=0;n<24;n++){
    const t=(n+.5)/24,x=start.x+t*dx,z=start.z+t*dz,y=deckY(t);
    const slope=Math.atan2(deckY((n+1)/24)-deckY(n/24),length/24);
    prop('block',x,y,z,length/24+.02,.19,1.48,n%3?0xd09c63:0xc18c57,angle,slope);
    for(const side of [-.70,.70]){
      const px=x+sideX*side,pz=z+sideZ*side;
      prop('block',px,y+.84,pz,length/24+.06,.10,.10,0xbb884c,angle,slope);
      if(n%3===0)prop('block',px,y+.41,pz,.11,.91,.11,0x9d6b3d);
    }
  }
  for(const [p,y] of [[start,startY],[end,endY]]){
    prop('block',p.x,y,p.z,2.35,.32,2.25,0xc69560,angle);
    for(const side of [-.88,.88]){
      const x=p.x+sideX*side,z=p.z+sideZ*side,foot=elevation(x,z)-.24;
      prop('block',x,(y+foot)/2,z,.22,y-foot,.22,0x976b46);
    }
  }
  tree(start.x-2.5,start.z+.55,1.65,false,'rain');
  tree(end.x+2.3,end.z-1.75,1.5,false,'rain');
  plantParkland(scene,{prop,tree,palm,pavilion,rand,height:elevation});
  plantForegroundCuttings(prop,elevation);
  const mat=paperFinish(new T.MeshStandardMaterial({roughness:1}));
  const printed=paperFinish(new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  for(const [shape,items] of batches){
    const geo=shapes[shape],mesh=new T.InstancedMesh(geo,geo.hasAttribute('color')?printed:mat,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));});
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
}
