import * as T from '../vendor/three-atlas-r180.js';

// Scenic basins outside the two geographic sheets, in world units.
const lakes=[
  {x:-38,z:-60,rx:19,rz:9,angle:-.25,phase:.2,level:1.1},
  {x:39,z:58,rx:22,rz:9,angle:.16,phase:1.7,level:1.35},
  {x:-119,z:6,rx:9,rz:17,angle:.1,phase:2.8,level:.85},
  {x:119,z:-35,rx:11,rz:14,angle:-.25,phase:4.1,level:1.15}
];
for(const lake of lakes){lake.cos=Math.cos(lake.angle);lake.sin=Math.sin(lake.angle);}

const ridges=[
  [-82,-59,25,10,13],[-63,-70,21,10,9],[29,-58,23,10,12],[49,-67,17,11,16],
  [-52,57,24,10,11],[-71,69,20,12,13],[87,65,20,11,12],[-128,-38,13,22,10],[127,28,14,26,11]
];
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function shoreline(lake,a){
  return 1+.14*Math.sin(2*a+lake.phase)+.095*Math.cos(3*a-lake.phase)+.045*Math.sin(5*a+.6);
}
function lakeRadius(lake,x,z){
  const dx=x-lake.x,dz=z-lake.z,reach=(lake.rx+lake.rz)*1.6;
  if(Math.abs(dx)>reach||Math.abs(dz)>reach)return Infinity;
  const u=(dx*lake.cos+dz*lake.sin)/lake.rx,v=(dz*lake.cos-dx*lake.sin)/lake.rz;
  return Math.hypot(u,v)/shoreline(lake,Math.atan2(v,u));
}
function shorePoint(lake,a,r){
  const radius=shoreline(lake,a)*r,u=lake.rx*Math.cos(a)*radius,v=lake.rz*Math.sin(a)*radius;
  return [lake.x+u*lake.cos-v*lake.sin,lake.z+u*lake.sin+v*lake.cos];
}
export function parkHeight(x,z,base){
  const outside=Math.max((Math.abs(z)-41)/11,(Math.abs(x)-101)/10);
  if(outside<=0)return base;
  let hills=0;
  for(const [cx,cz,rx,rz,h] of ridges){
    const u=(x-cx)/rx,v=(z-cz)/rz;
    if(Math.abs(u)<3&&Math.abs(v)<3)hills+=h*Math.exp(-u*u-v*v);
  }
  let height=base+hills*smooth(outside);
  for(const lake of lakes){
    const r=lakeRadius(lake,x,z);
    if(r<1.52){
      const bank=lake.level+Math.max(-2.5,(r-1.035)*5.6);
      height=bank+(height-bank)*smooth((r-1.1)/.42);
    }
  }
  return height;
}
function dryParkland(x,z){return lakes.every(lake=>lakeRadius(lake,x,z)>1.16);}

export function plantParkland(scene,{prop,tree,palm,pavilion,rand,height}){
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,color){
    positions.push(x,y,z);colors.push(color.r,color.g,color.b);return positions.length/3-1;
  }
  const deep=new T.Color(0x187e91),blue=new T.Color(0x269ba8),mint=new T.Color(0x61cabc);
  const shore=new T.Color(0xbcd69a),glint=new T.Color(0xa4e3d5),color=new T.Color();
  function rainTree(x,z,s,flowering=false){
    const y=height(x,z);
    prop('taper',x,y+1.45*s,z,.54*s,2.9*s,.55*s,0x75573a);
    for(const sign of [-1,1]){
      prop('post',x+sign*.45*s,y+2.6*s,z,.24*s,1.55*s,.24*s,0x765a3e,0,-sign*.58);
      prop('leaf',x+sign*1.05*s,y+3.17*s,z,3.35*s,1.55*s,2.9*s,flowering?0xd68980:0x377c57,rand()*3);
    }
    prop('leaf',x,y+3.78*s,z-.23*s,3.3*s,1.55*s,3.1*s,flowering?0xf3b394:0x6ca45b,rand()*3);
  }
  function grove(x,z,size){
    const kind=rand();if(kind<.32)rainTree(x,z,size,rand()<.09);
    else if(kind<.41)palm(x,z,size);
    else tree(x,z,size,rand()<.035);
  }
  const segments=88;
  for(const [index,lake] of lakes.entries()){
    const start=vertex(lake.x,lake.level,lake.z,deep);
    for(const [ring,r] of [.42,.74,.90,.985,1.035].entries()){
      for(let j=0;j<segments;j++){
        const a=j*Math.PI*2/segments,[x,z]=shorePoint(lake,a,r);
        if(r<.9)color.copy(deep).lerp(blue,r*r+.08*Math.sin(a+lake.phase));
        else color.copy(mint).lerp(shore,smooth((r-.96)/.075));
        const i=vertex(x,lake.level+.055,z,color),next=i-j+(j+1)%segments;
        if(ring===0)indices.push(start,next,i);
        else indices.push(i-segments,next-segments,next,i-segments,next,i);
      }
    }
    // Short pale strokes follow sheltered coves. Leave the deep water open.
    for(let j=0;j<22;j++){
      const a=rand()*Math.PI*2,r=.34+.57*rand(),length=.1+.29*rand();
      let prev;
      for(let k=0;k<=8;k++){
        const angle=a+k/8*length,[x,z]=shorePoint(lake,angle,r);
        const [x2,z2]=shorePoint(lake,angle,r+.001+.012*Math.sin(k*Math.PI/8));
        const edge=vertex(x,lake.level+.086,z,glint);vertex(x2,lake.level+.086,z2,glint);
        if(k)indices.push(prev,edge,edge+1,prev,edge+1,prev+1);prev=edge;
      }
    }
    for(let j=0;j<37;j++){
      const a=rand()*Math.PI*2,[x,z]=shorePoint(lake,a,1.13+rand()*.2);
      if(j%6===0){palm(x,z,.55+rand()*.50);continue;}
      const y=height(x,z);
      for(let k=0;k<3;k++)prop('spire',x+rand()*.53,y+.27,z+rand()*.48,.20,.55+rand()*.5,.20,k===1?0x9cb548:0x577d45);
      if(j%4===0)prop('leaf',x,y+.26,z,1.25,.75,.9,0x909184,rand()*3);
    }
    if(index===1){
      const [ix,iz]=shorePoint(lake,2.72,.39),y=lake.level;
      prop('round',ix,y-.3,iz,5.4,1.65,2.85,0xd8bc81,.17);
      prop('leaf',ix+.16,y+.20,iz,4.52,.98,2.29,0x89b565,.17);
      palm(ix-.56,iz,.92,y+.55);palm(ix+.92,iz-.14,.64,y+.43);
      for(const sign of [-1,1])prop('leaf',ix+sign*2.17,y+.11,iz+.28,1.02,.63,.74,0x969879,.6);
    }else{
      for(let k=0;k<16;k++){
        const [lx,lz]=shorePoint(lake,.44+rand()*.52,.66+.23*rand()),size=.25+rand()*.37;
        prop('post',lx,lake.level+.107,lz,size,.054,size*.86,0x98c376,rand()*3);
        if(k%6===0)prop('round',lx,lake.level+.18,lz,.21,.15,.18,0xe69e9a);
      }
    }
    if(index<2){
      // A little timber jetty is a scale cue on the two lakes visible from home.
      const a=index===0?2.42:.64,[x,z]=shorePoint(lake,a,1.09),[wx,wz]=shorePoint(lake,a,.76);
      const angle=Math.atan2(wx-x,wz-z),length=Math.hypot(wx-x,wz-z);
      const y=lake.level+.87,count=Math.ceil(length/.42);
      for(let k=0;k<=count;k++){
        const t=k/count,px=x+(wx-x)*t,pz=z+(wz-z)*t;
        prop('block',px,y,pz,1.65,.14,length/count*.94,k%3?0xc59863:0xb78655,angle);
        if(k%4===0)for(const sign of [-1,1])prop('post',px+sign*.68*Math.cos(angle),y-.44,pz-sign*.68*Math.sin(angle),.14,1.04,.14,0x87623e);
      }
      const [gx,gz]=shorePoint(lake,a,1.23);pavilion(gx,gz,.76);
    }
  }
  // Narrow paths follow the slopes in two of the scenic groves.
  const ochre=new T.Color(0xd7bd80);
  for(const [x0,z0,span,rise,bend] of [[9,-45,47,-20,4.1],[-86,49,52,13,3.8]]){
    let prev;
    for(let k=0;k<=84;k++){
      const t=k/84,a=t*2.45*Math.PI;
      const x=x0+span*t+bend*Math.sin(a),z=z0+rise*t+bend*Math.sin(a*1.35);
      const dx=span+bend*2.45*Math.PI*Math.cos(a),dz=rise+bend*2.45*1.35*Math.PI*Math.cos(a*1.35);
      const half=.47*(.65+.35*Math.sin(t*Math.PI))/Math.hypot(dx,dz);
      const edge=positions.length/3;
      for(const sign of [-1,1]){
        const px=x+sign*dz*half,pz=z-sign*dx*half;vertex(px,height(px,pz)+.15,pz,ochre);
      }
      if(k)indices.push(prev,edge,edge+1,prev,edge+1,prev+1);prev=edge;
    }
  }
  // Arrange forest along the ridgelines, with open summits and breaks for sightlines.
  for(const [x,z,rx,rz] of ridges){
    for(let k=0;k<30;k++){
      const a=rand()*Math.PI*2,r=.46+.80*rand(),px=x+rx*r*Math.cos(a),pz=z+rz*r*Math.sin(a);
      if((Math.abs(px)>105||Math.abs(pz)>42)&&dryParkland(px,pz))grove(px,pz,.67+rand()*.72);
    }
  }
  for(let i=0;i<155;i++){
    const x=(rand()-.5)*410,z=(rand()-.5)*300;
    if(Math.abs(x)<109&&Math.abs(z)<52)continue;
    for(let j=0,n=3+Math.floor(rand()*6);j<n;j++){
      const px=x+(rand()-.5)*12,pz=z+(rand()-.5)*8;
      if(dryParkland(px,pz))grove(px,pz,.54+rand()*.85);
    }
  }
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.setIndex(indices);mesh.computeVertexNormals();
  const surface=new T.Mesh(mesh,new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide}));
  surface.receiveShadow=true;scene.add(surface);
}
