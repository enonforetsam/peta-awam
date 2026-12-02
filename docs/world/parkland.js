import * as T from '../vendor/three-atlas-r180.js';
import {paperFinish} from './paper.js';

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
// The cut profiles follow the slope beneath them. Keep terrain vertices on the backing
// sheet and sample the finished surface for trees, paths and other scenery.
const cutHills=[
  [-77,-41,21,8,.3],[-14,-45,15,7,1.7],[46,-48,21,8,2.8],
  [-67,44,22,8,3.7],[-5,54,14,7,4.9],[85,51,17,9,.9],
  [-137,34,18,12,4.1],[135,24,18,13,1.9],
  [-90,-81,29,14,2.3],[4,-90,24,12,5.5],[80,-82,30,16,.6],
  [-79,83,28,15,.7],[2,92,25,12,3.4],[91,85,25,14,5.8]
];
const hillTiers=[
  {radius:1,lift:1.02,face:0x876442,top:0x829c53},
  {radius:.73,lift:2.16,face:0xb38b58,top:0x73934f},
  {radius:.46,lift:3.40,face:0xc1a46f,top:0x679153}
];
// Folded backdrops sit beyond the tree belt. Each profile has a different
// sequence of peaks and a slightly wandering crease, like scored cardstock.
const foldedRidges=[
  {x:-82,z:-48,rx:20,rz:5.0,h:7.5,angle:-.08,ink:[0x426c4d,0x73915b,0x517c54,0x9caa65],profile:[0,.64,.36,1,.47,.70,.26,0]},
  {x:46,z:-53,rx:17,rz:5.7,h:8.4,angle:.17,ink:[0x345e4d,0x698657,0x4e7754,0x889959],profile:[0,.36,.82,.49,1,.28,.39,0]},
  {x:-8,z:-79,rx:26,rz:6.1,h:9.0,angle:-.07,ink:[0x517a67,0x7c976c,0x5b856a,0xa4a36d],profile:[0,.57,.40,.86,.60,1,.38,0]},
  {x:85,z:-85,rx:21,rz:6.0,h:7.6,angle:.12,ink:[0x718353,0xa4a46d,0x839363,0xb9ab71],profile:[0,.37,.58,.31,1,.46,.28,0]}
];
for(const ridge of foldedRidges){ridge.cos=Math.cos(ridge.angle);ridge.sin=Math.sin(ridge.angle);}
function onFold(x,z){
  return foldedRidges.some(ridge=>{
    const dx=x-ridge.x,dz=z-ridge.z;
    const u=Math.abs(dx*ridge.cos+dz*ridge.sin)/ridge.rx;
    const v=Math.abs(dz*ridge.cos-dx*ridge.sin);
    return u<1.04&&v<1.8+ridge.rz*(1.17-.45*u);
  });
}
function hillOutline(a,phase){
  return 1+.13*Math.sin(3*a+phase)+.075*Math.cos(2*a-phase)+.045*Math.cos(5*a+phase);
}
function hillRadius(hill,x,z){
  const [cx,cz,rx,rz,phase]=hill,u=(x-cx)/rx,v=(z-cz)/rz;
  if(Math.abs(u)>1.26||Math.abs(v)>1.26)return Infinity;
  return Math.hypot(u,v)/hillOutline(Math.atan2(v,u),phase);
}
const bankRings=[
  {start:.96,end:1.04,lift:.98,edge:0xc49b65,top:0xe9d5a9},
  {start:1.04,end:1.13,lift:1.46,edge:0xa88555,top:0xc5bb80},
  {start:1.13,end:1.30,lift:1.85,edge:0x97774e,top:0x90ad63}
];
function bankLift(r,ring){
  return ring===bankRings[2]?ring.lift*(1-smooth((r-ring.start)/(ring.end-ring.start))):ring.lift;
}
export function parkReliefHeight(x,z){
  let lift=0;
  for(const hill of cutHills){
    const r=hillRadius(hill,x,z);
    for(const tier of hillTiers){
      if(r>tier.radius)break;
      lift=tier.lift;
    }
  }
  for(const lake of lakes){
    const r=lakeRadius(lake,x,z);
    for(const ring of bankRings)if(r>=ring.start&&r<ring.end)return bankLift(r,ring);
  }
  return lift;
}
export function parkHeight(x,z,base){
  const outside=Math.max((Math.abs(z)-41)/11,(Math.abs(x)-101)/10);
  if(outside<=0)return base+parkReliefHeight(x,z);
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
  return height+parkReliefHeight(x,z);
}
function dryParkland(x,z){return lakes.every(lake=>lakeRadius(lake,x,z)>1.16);}

export function plantParkland(scene,{prop,tree,palm,pavilion,rand,height}){
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,color){
    positions.push(x,y,z);colors.push(color.r,color.g,color.b);return positions.length/3-1;
  }
  const deep=new T.Color(0x329994),blue=new T.Color(0x47aba4),mint=new T.Color(0x71bfb0);
  const glint=new T.Color(0x8bc9b8),color=new T.Color();
  function grove(x,z,size){
    if(onFold(x,z))return;
    const kind=rand();if(kind<.32)tree(x,z,size*1.15,rand()<.09,'rain');
    else if(kind<.41)palm(x,z,size);
    else tree(x,z,size,rand()<.035);
  }
  function backing(x,z){return height(x,z)-parkReliefHeight(x,z);}
  // Use fresh vertices at each lip so the flat stock and the exposed edge retain
  // their own normals and pigments. Triangle winding faces up for the top rings.
  function loop(segments,point,ink){
    const start=positions.length/3;
    for(let j=0;j<segments;j++)vertex(...point(j*2*Math.PI/segments),ink);
    return start;
  }
  function stitch(inner,outer,count){
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      indices.push(inner+i,outer+j,outer+i,inner+i,inner+j,outer+j);
    }
  }
  for(const hill of cutHills){
    const [cx,cz,rx,rz,phase]=hill,segments=44;
    const at=(a,r,lift)=>{
      const f=hillOutline(a,phase)*r;
      const x=cx+Math.cos(a)*rx*f,z=cz+Math.sin(a)*rz*f;
      return [x,backing(x,z)+lift,z];
    };
    for(const [i,tier] of hillTiers.entries()){
      const next=hillTiers[i+1]?.radius||0,previous=hillTiers[i-1]?.lift||-.32;
      const edgeInk=new T.Color(tier.face);
      const upper=loop(segments,a=>at(a,tier.radius,tier.lift),edgeInk);
      const lower=loop(segments,a=>at(a,tier.radius,previous-.06),edgeInk);
      stitch(upper,lower,segments);
      // A narrow, lighter strip of exposed stock catches the light under the turf.
      const lip=new T.Color(0xd3b680);
      const rim=loop(segments,a=>at(a,tier.radius+.001,tier.lift-.05),lip);
      const rimBase=loop(segments,a=>at(a,tier.radius+.001,tier.lift-.20),lip);
      stitch(rim,rimBase,segments);
      const topInk=new T.Color(tier.top);
      let ring=loop(segments,a=>at(a,tier.radius,tier.lift),topInk);
      const rings=next?3:5;
      for(let k=1;k<=rings;k++){
        const r=tier.radius+(Math.max(next*.97,.055)-tier.radius)*k/rings;
        const inside=loop(segments,a=>at(a,r,tier.lift),topInk);
        stitch(inside,ring,segments);ring=inside;
      }
      if(!next){
        const middle=vertex(cx,backing(cx,cz)+tier.lift,cz,topInk);
        for(let j=0;j<segments;j++)indices.push(middle,ring+(j+1)%segments,ring+j);
      }
    }
  }
  for(const ridge of foldedRidges){
    const pigments=ridge.ink.map(hex=>new T.Color(hex));
    function point(t,depth,lift){
      const u=t*ridge.rx,v=depth*ridge.rz;
      const x=ridge.x+u*ridge.cos-v*ridge.sin,z=ridge.z+u*ridge.sin+v*ridge.cos;
      return [x,height(x,z)+lift,z];
    }
    function facet(a,b,c,ink){
      const start=vertex(...a,ink);vertex(...b,ink);vertex(...c,ink);
      const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
      indices.push(start,start+(normalY>0?1:2),start+(normalY>0?2:1));
    }
    const crossSections=ridge.profile.map((peak,i)=>{
      const t=-1+2*i/(ridge.profile.length-1),width=1-Math.abs(t)**2.4;
      const wanderingCrease=.17*Math.sin(i*1.63+.8);
      return {
        front:point(t,width*(.83+.17*Math.cos(2*i)),-.80),
        peak:point(t+.034*width*Math.sin(i*2.3),width*wanderingCrease,.15+ridge.h*peak),
        back:point(t,-width*(.79+.21*Math.sin(i*1.5)),-.80)
      };
    });
    for(let i=1;i<crossSections.length;i++){
      const a=crossSections[i-1],b=crossSections[i];
      const rising=ridge.profile[i]>ridge.profile[i-1];
      facet(a.front,b.front,rising?b.peak:a.peak,pigments[rising?1:0]);
      facet(rising?a.front:b.front,b.peak,a.peak,pigments[rising?3:2]);
      facet(a.back,b.back,b.peak,pigments[rising?2:1]);
      facet(a.back,b.peak,a.peak,pigments[rising?0:2]);
    }
  }
  const segments=88;
  for(const [index,lake] of lakes.entries()){
    const start=vertex(lake.x,lake.level,lake.z,deep);
    for(const [ring,r] of [.42,.74,.90,.975].entries()){
      for(let j=0;j<segments;j++){
        const a=j*Math.PI*2/segments,[x,z]=shorePoint(lake,a,r);
        if(r<.9)color.copy(deep).lerp(blue,r*r+.08*Math.sin(a+lake.phase));
        else color.copy(blue).lerp(mint,(r-.74)/.24);
        const i=vertex(x,lake.level+.055,z,color),next=i-j+(j+1)%segments;
        if(ring===0)indices.push(start,next,i);
        else indices.push(i-segments,next-segments,next,i-segments,next,i);
      }
    }
    // Interlocking, concentric strips expose the pale cut edge next to the water.
    for(const [i,bank] of bankRings.entries()){
      const at=(a,r,lift)=>{
        const [x,z]=shorePoint(lake,a,r);return [x,backing(x,z)+lift,z];
      };
      const edgeInk=new T.Color(bank.edge),topInk=new T.Color(bank.top);
      const top=loop(segments,a=>at(a,bank.start,bank.lift),edgeInk);
      const bottom=loop(segments,a=>at(a,bank.start,i?bankRings[i-1].lift-.12:-.35),edgeInk);
      stitch(bottom,top,segments);
      let inner=loop(segments,a=>at(a,bank.start,bank.lift),topInk);
      for(let k=1;k<=5;k++){
        const r=bank.start+(bank.end-bank.start)*k/5;
        // The last sheet tucks just under the backing at its outermost edge.
        const outer=loop(segments,a=>at(a,r,bankLift(r,bank)-(i===2&&k===5?.24:0)),topInk);
        stitch(inner,outer,segments);inner=outer;
      }
    }
    // Short pale strokes follow sheltered coves. Leave the deep water open.
    for(let j=0;j<15;j++){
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
      prop('post',ix,y+.03,iz,5.8,.48,3.35,0xc69d64,.17);
      prop('post',ix+.11,y+.32,iz,5.25,.22,2.98,0xefdbb1,.17);
      prop('post',ix+.16,y+.51,iz,4.82,.18,2.63,0x91ac67,.17);
      palm(ix-.56,iz,.92,y+.60);palm(ix+.92,iz-.14,.64,y+.60);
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
      const y=height(x,z)+.21,count=Math.ceil(length/.42);
      for(let k=0;k<=count;k++){
        const t=k/count,px=x+(wx-x)*t,pz=z+(wz-z)*t;
        prop('block',px,y,pz,1.65,.14,length/count*.94,k%3?0xc59863:0xb78655,angle);
        if(k%4===0)for(const sign of [-1,1])prop('post',px+sign*.68*Math.cos(angle),(y+lake.level-.22)/2,pz-sign*.68*Math.sin(angle),.14,y-lake.level+.35,.14,0x87623e);
      }
      const [gx,gz]=shorePoint(lake,a,1.33);pavilion(gx,gz,.76);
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
  const surface=new T.Mesh(mesh,paperFinish(new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));
  surface.castShadow=true;surface.receiveShadow=true;scene.add(surface);
}
