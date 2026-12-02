import * as T from '../vendor/three-atlas-r180.js';

export function elevation(x,z) {
  const rim=Math.min(1.3,Math.max(0,(Math.abs(z)-32)/16));
  const hill=(cx,cz,rx,rz,h)=>h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
  const ridges=hill(-76,-31,16,9,6.5)+hill(-54,-38,19,8,7.5)+hill(-15,-37,13,9,6)+hill(49,-42,18,7,5)+hill(-68,34,17,8,3.4);
  const beyond=Math.min(1,Math.max(0,(Math.abs(z)-42)/23,(Math.abs(x)-98)/23));
  const rolling=2.3*Math.sin(x*.061+z*.047)+1.9*Math.cos(z*.089-x*.032)+1.1*Math.sin(x*.116-z*.072);
  return beyond*beyond*(3-2*beyond)*rolling+ridges+.13*Math.sin(x*.17+z*.13)+.13*Math.cos(z*.23)+rim*rim*(1.8+.8*Math.sin(x*.13));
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
  const xs=groundAxis(106),zs=groundAxis(50);
  const positions=[],uv=[],colors=[],indices=[];
  const pasture=new T.Color(0xa7c968),wood=new T.Color(0x59984f),color=new T.Color();
  for(let row=0;row<zs.length;row++)for(let col=0;col<xs.length;col++){
    const x=xs[col],z=zs[row];
    const wash=.49+.21*Math.sin(x*.093+z*.064)+.17*Math.sin(z*.117-x*.028)+.12*Math.cos(x*.04-z*.135);
    color.copy(pasture).lerp(wood,wash);
    positions.push(x,elevation(x,z),z);uv.push(x/layout.width+.5,.5-z/layout.depth);colors.push(color.r,color.g,color.b);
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
  const ground=new T.Mesh(mesh,material);ground.receiveShadow=true;scene.add(ground);
}

export function addLandscape(scene,layout,texture,sites) {
  terrain(scene,layout,texture);
  const shapes={
    block:new T.BoxGeometry(1,1,1),round:new T.SphereGeometry(.5,12,8),
    leaf:new T.IcosahedronGeometry(.53,1),post:new T.CylinderGeometry(.5,.5,1,12),
    taper:new T.CylinderGeometry(.34,.5,1,10),spire:new T.ConeGeometry(.5,1,10),
    roof:new T.ConeGeometry(.7,1,4)
  };
  const batches=new Map(),origin=new T.Object3D();
  function prop(shape,x,y,z,w,h,d,color,rotation=0,tilt=0){
    origin.position.set(x,y,z);origin.scale.set(w,h,d);origin.rotation.set(0,rotation,tilt);origin.updateMatrix();
    if(!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([origin.matrix.clone(),color]);
  }
  let sequence=3206;
  function rand(){sequence=(1664525*sequence+1013904223)>>>0;return sequence/4294967296;}
  function tree(x,z,size=1,pink=false){
    const y=elevation(x,z),c=pink?0xe88983:[0x528a4d,0x6ba94a,0x24755d,0x80ab43][Math.floor(rand()*4)];
    prop('post',x,y+.76*size,z,.24*size,1.52*size,.24*size,0x936b43);
    prop('leaf',x,y+2.03*size,z,2.3*size,2.55*size,2.05*size,c,rand()*3);
    prop('leaf',x-.52*size,y+2.37*size,z+.18*size,1.22*size,1.31*size,1.28*size,pink?0xffb09d:0x9cc658);
  }
  function palm(x,z,s){
    const y=elevation(x,z);
    prop('taper',x,y+1.85*s,z,.34*s,3.7*s,.34*s,0x956b46);
    for(let i=0;i<7;i++){
      const a=i*.8976;
      prop('leaf',x+.63*s*Math.cos(a),y+3.64*s,z+.63*s*Math.sin(a),2.25*s,.37*s,.68*s,i%2?0x468d52:0x79af51,-a);
    }
  }
  function pavilion(x,z,s){
    const y=elevation(x,z);
    prop('block',x,y+.17*s,z,3.7*s,.34*s,3*s,0xf3d992);
    for(const a of [-1,1])for(const b of [-1,1])prop('post',x+a*1.3*s,y+1.1*s,z+b*s,.24*s,2*s,.24*s,0xad6344);
    prop('roof',x,y+2.64*s,z,4.1*s,1.65*s,3.7*s,0xd96140,Math.PI/4);
  }
  function towers(x,z){
    const y=elevation(x,z);
    for(const offset of [-1.45,1.45]){
      const tx=x+offset;
      for(const [base,h,w] of [[0,4.6,2],[4.6,3.5,1.65],[8.1,2.2,1.27],[10.3,1,.86]]){
        prop('taper',tx,y+base+h/2,z,w,h,w,0x8ebcca);
        for(let i=.2;i<h;i+=.59)prop('post',tx,y+base+i,z,w*(1-.25*i/h)+.1,.12,w*(1-.25*i/h)+.1,0xe2e8da);
      }
      prop('spire',tx,y+12.45,z,.67,2.4,.67,0xe8e3cc);
    }
    prop('block',x,y+5.7,z,2.9,.52,.67,0x719799);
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
    prop('block',x,y+.75,z,4.2,1.5,3.9,0xffc9af);
    prop('round',x,y+1.72,z,3.25,3.3,3.25,0xee839c);
    prop('spire',x,y+3.58,z,.32,.7,.32,0xe8aa3b);
    for(const a of [-1,1])for(const b of [-1,1]){
      prop('post',x+a*1.9,y+.98,z+b*1.62,.48,1.98,.48,0xe8a289);
      prop('round',x+a*1.9,y+2.02,z+b*1.62,.62,.7,.62,0xe787a4);
    }
    prop('post',x+2.8,y+2.65,z-.85,.55,5.3,.55,0xf3b8a0);
    prop('post',x+2.8,y+4.64,z-.85,.87,.27,.87,0xffccc0);
    prop('spire',x+2.8,y+5.68,z-.85,.68,.95,.68,0xe68796);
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
  // Carry the illustrated woodland into every side of the camera overview.
  for(let grove=0;grove<210;grove++){
    const cx=(rand()-.5)*410,cz=(rand()-.5)*300;
    if(Math.abs(cx)<107&&Math.abs(cz)<50)continue;
    const trees=3+Math.floor(rand()*7);
    for(let i=0;i<trees;i++){
      const x=cx+(rand()-.5)*12,z=cz+(rand()-.5)*8;
      tree(x,z,.53+rand()*.96,rand()<.04);
    }
  }
  const mat=new T.MeshStandardMaterial({roughness:.95});
  for(const [shape,items] of batches){
    const mesh=new T.InstancedMesh(shapes[shape],mat,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));});
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
}
