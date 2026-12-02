import * as T from '../vendor/three-atlas-r180.js';

// Each tree is one instanced mesh silhouette. Model both surfaces of the cut sheets
// so their folds and coloured edges still read when the atlas is seen from the back.
class PaperModel {
  constructor(){this.positions=[];this.colours=[];this.swatches=new Map();}
  triangle(a,b,c,ink){
    if(!this.swatches.has(ink))this.swatches.set(ink,new T.Color(ink));
    const {r,g,b:blue}=this.swatches.get(ink);
    this.positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)this.colours.push(r,g,blue);
  }
  quad(a,b,c,d,ink){this.triangle(a,b,c,ink);this.triangle(a,c,d,ink);}
  geometry(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

const tau=Math.PI*2;
const bark=[0x96683d,0xa87944,0x79583e,0xb8854b,0x805a39];
function branch(model,from,to,foot,tip){
  // Horizontal pentagonal cross sections give every sloping branch a clean cut face.
  const ring=(point,radius)=>bark.map((_,i)=>{
    const a=tau*i/bark.length;
    return [point[0]+radius*Math.cos(a),point[1],point[2]+radius*Math.sin(a)];
  });
  const lo=ring(from,foot),hi=ring(to,tip);
  for(let i=0;i<lo.length;i++){
    const j=(i+1)%lo.length;
    model.quad(lo[i],hi[i],hi[j],lo[j],bark[i]);
  }
}

const fern={dark:0x52774b,mid:0x7aa04e,light:0x9cb95b,edge:0xb1be75};
const jungle={dark:0x285e4d,mid:0x477f50,light:0x78a35c,edge:0x9baa68};
const jade={dark:0x356d58,mid:0x559876,light:0x87b47e,edge:0xb0be86};
const flower={dark:0x976951,mid:0xcb847b,light:0xe7a397,edge:0xf0bc9a};

function crown(model,x,y,z,rx,rz,angle,steep,colour,phase=0){
  const upper=[],lower=[];
  const lobes=6,steps=4,n=lobes*steps,ca=Math.cos(angle),sa=Math.sin(angle);
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    // The short inward cut between lobes is sharper than the rounded outer edge.
    const lobe=[.85,.98,1,.95][i%steps];
    const r=lobe*(1+.045*Math.sin(3*a+phase)+.035*Math.cos(2*a-.8));
    const u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);
    const px=x+u*ca-v*sa,pz=z+u*sa+v*ca;
    const py=y+steep*v/rz+.10*(1-Math.abs(v/rz))+.055*Math.cos(a*lobes+phase);
    upper.push([px,py,pz]);lower.push([px,py-.088,pz]);
  }
  const peak=[x-.12*rx*ca,y+.38,z-.12*rx*sa],bottom=[x,y-.08,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    model.triangle(peak,upper[j],upper[i],colour.mid);
    model.quad(upper[i],upper[j],lower[j],lower[i],colour.edge);
    model.triangle(bottom,lower[i],lower[j],colour.dark);
  }
}

function rosette(model,x,y,z,scale){
  // Five individually folded petals, with a little saffron paper centre.
  for(let p=0;p<5;p++){
    const a=p*tau/5,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v,h)=>[x+(u*c-v*s)*scale,y+h*scale,z+(u*s+v*c)*scale];
    const root=at(.02,0,.02),tip=at(.38,0,.12);
    model.triangle(root,at(.23,.13,.05),tip,0xffb4a0);
    model.triangle(root,tip,at(.23,-.13,.08),0xe69083);
    model.triangle(at(0,0,.11),at(.095,.055,.07),at(.095,-.055,.07),0xffce72);
  }
}

function treeModel(form,colours){
  const m=new PaperModel(),wide=form==='rain'?1.36:1,tall=form==='slender'?1.18:1;
  const root=[0,-.12,0],fork=[.045,1.19*tall,-.04];
  branch(m,root,fork,.22,.13);
  const limbs=[[-.70,2.08,.17],[.84,2.29,.02],[.10,2.82,-.21]];
  for(const [x,y,z] of limbs)branch(m,fork,[x*wide,y*tall,z],.13,.069);
  const skirt={...colours,mid:colours.dark};
  if(form==='slender'){
    crown(m,-.41,1.87,-.04,1.00,.76,-.65,.31,skirt);
    crown(m,.48,2.42,.08,1.04,.81,.47,.26,colours,.6);
    crown(m,.03,3.01,-.10,.95,.80,-1.1,.42,{...colours,mid:colours.light});
  }else{
    crown(m,-.70*wide,2.02,.14,1.00*wide,.94,-.41,.20,skirt);
    crown(m,.79*wide,2.29,.02,1.08*wide,.93,.65,.28,colours,.7);
    crown(m,.02,2.79,-.21,1.40*wide,1.08,-.43,.26,{...colours,mid:colours.light},1.5);
  }
  if(form==='flowering'){
    rosette(m,-.56,3.11,.03,.82);
    rosette(m,.47,3.04,-.72,.70);
    rosette(m,.93,2.62,.15,.75);
  }
  return m.geometry();
}

function palmModel(){
  const m=new PaperModel(),head=[.20,3.30,-.08];
  branch(m,[0,-.1,0],[.06,1.75,.04],.19,.13);
  branch(m,[.06,1.75,.04],head,.13,.10);
  for(let i=0;i<8;i++){
    const a=tau*i/8+.08*Math.sin(i*2),len=i%2?1.86:2.22;
    const at=(t,w,h)=>[head[0]+t*len*Math.cos(a)-w*Math.sin(a),head[1]+h,head[2]+t*len*Math.sin(a)+w*Math.cos(a)];
    const width=[.015,.16,.26,.17,.28,.15,.20,.095,.115,.008];
    for(let j=0;j<width.length-1;j++){
      const strip=k=>{
        const t=k/(width.length-1),h=.64*Math.sin(t*Math.PI)-t*t*(i%2?.51:.73);
        return [at(t,-width[k],h),at(t,0,h+.46*width[k]),at(t,width[k],h)];
      };
      const s=strip(j),e=strip(j+1);
      m.quad(s[0],s[1],e[1],e[0],i%2?0x699541:0x538759);
      m.quad(s[1],s[2],e[2],e[1],i%2?0x97b957:0x79a451);
    }
  }
  return m.geometry();
}

// Foreground paper cuttings have long creased leaves and a few hibiscus flowers.
// Individual clumps sit on the terrain so visitors can orbit and zoom through them.
function strapLeaves(m,scale=1){
  const leafInk=[[0x28684d,0x589352],[0x537a35,0x96b94f],[0x34785c,0x72a763]];
  for(let i=0;i<9;i++){
    const a=i*2.39996,reach=(1.75+.72*Math.sin(i*1.7+.4))*scale;
    const h=(1.85+.52*Math.cos(i*2.1))*scale,width=(.36+.10*(i%3))*scale;
    const at=(t,w,crease)=>{
      // Overhanging tips and a raised midrib make the double fold clear in silhouette.
      const radial=reach*(.10*t+.90*t*t),arc=h*(Math.sin(t*1.94)+.12*t);
      return [radial*Math.cos(a)-w*Math.sin(a),arc+crease-.10*scale,radial*Math.sin(a)+w*Math.cos(a)];
    };
    const widthProfile=[.06,.71,1,.79,.02],shades=leafInk[i%3];
    let previous;
    for(let j=0;j<widthProfile.length;j++){
      const t=j/4,w=width*widthProfile[j],row=[at(t,-w,0),at(t,0,w*.62),at(t,w,0)];
      if(previous){
        m.quad(previous[0],previous[1],row[1],row[0],shades[0]);
        m.quad(previous[1],previous[2],row[2],row[1],shades[1]);
      }
      previous=row;
    }
  }
}

function hibiscus(m,centre,radius,turn){
  const [cx,cy,cz]=centre;
  // Face obliquely skyward: the flower is readable from overhead and at eye level.
  const face=(x,y,h)=>[cx+x*radius,cy+(.57*y+.82*h)*radius,cz+(-.82*y+.57*h)*radius];
  const outline=[[.06,-.07,.04],[.39,-.26,.10],[.70,-.49,.17],[.95,-.41,.21],
    [1.05,-.14,.18],[1.01,.12,.21],[.85,.40,.23],[.65,.43,.18],[.28,.24,.09]];
  for(let p=0;p<5;p++){
    const a=p*tau/5+turn,ca=Math.cos(a),sa=Math.sin(a);
    const point=(u,v,h)=>face(u*ca-v*sa,u*sa+v*ca,h);
    const folded=point(.49,-.07,.21),under=outline.map(([u,v,h])=>point(u,v,h-.038));
    const rim=outline.map(k=>point(...k));
    for(let k=0;k<rim.length;k++){
      const next=(k+1)%rim.length,shade=k<3?(p%2?0xed816f:0xe47f72):(p%2?0xffac93:0xf99e8a);
      m.triangle(folded,rim[k],rim[next],shade);
      m.quad(rim[k],under[k],under[next],rim[next],0xc97664);
    }
    m.triangle(face(0,0,.10),point(.38,-.17,.143),point(.41,.10,.16),0xba4f53);
  }
  const base=face(0,0,.12),tip=face(.18,.21,.59);
  branch(m,base,tip,.047*radius,.041*radius);
  for(let i=0;i<5;i++){
    const a=tau*i/5,x=.18+.086*Math.cos(a),y=.21+.086*Math.sin(a);
    const cap=face(x,y,.68),l=face(x-.081,y-.025,.60),r=face(x+.081,y-.025,.60),back=face(x,y+.071,.62);
    m.triangle(l,r,cap,0xffcb5c);m.triangle(r,back,cap,0xf2b645);m.triangle(back,l,cap,0xffcf64);
  }
}
function gardenCutting(flowered){
  const m=new PaperModel();
  strapLeaves(m,1);
  if(flowered){
    branch(m,[.08,-.07,.10],[.46,1.96,.39],.080,.050);
    hibiscus(m,[.46,1.96,.39],1.01,.60);
    branch(m,[-.04,-.07,.15],[-1.03,1.26,.76],.065,.041);
    hibiscus(m,[-1.03,1.26,.76],.61,.14);
  }
  return m.geometry();
}

export function plantForegroundCuttings(prop,height){
  // Plant crescents on the near side of the KL ridge and the eastern lake bank.
  const clumps=[
    ['spearLeaves',-75,53,1.37,-.57],['hibiscus',-72,55,1.70,.15],['spearLeaves',-68.7,55.7,1.04,1.38],
    ['spearLeaves',-66.2,54.4,.72,-.23],['hibiscus',-62.3,54.2,.91,-.32],
    ['spearLeaves',67.5,51,1.23,-1.55],['hibiscus',65.5,53.1,1.46,-.35],
    ['spearLeaves',68.5,54.7,1.04,.52],['spearLeaves',71.1,54.2,.72,1.75]
  ];
  for(const [shape,x,z,s,angle] of clumps)prop(shape,x,height(x,z),z,s,s,s,0xffffff,angle);
}

function domeModel(){
  const m=new PaperModel(),n=14;
  const profile=[[0,.43],[.17,.50],[.42,.46],[.70,.32],[.88,.14],[1,.016]];
  const point=(i,row)=>[row[1]*Math.cos(i*tau/n),row[0],row[1]*Math.sin(i*tau/n)];
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
    const lo=profile[j-1],hi=profile[j];
    m.quad(point(i,lo),point(i,hi),point(i+1,hi),point(i+1,lo),i%2?0xfff4df:0xfffbf2);
  }
  return m.geometry();
}

function archModel(){
  const m=new PaperModel();
  const rim=[[-.50,-.50],[.50,-.50],[.50,.12],[.41,.26],[0,.50],[-.41,.26],[-.50,.12]];
  for(let i=1;i<rim.length-1;i++){
    const a=[...rim[0],0],b=[...rim[i],0],c=[...rim[i+1],0];
    m.triangle(a,b,c,0xffffff);
  }
  return m.geometry();
}

export function paperPlantShapes(){
  return {
    umbrella:treeModel('umbrella',fern),slender:treeModel('slender',jade),
    rain:treeModel('rain',jungle),flowering:treeModel('flowering',flower),
    fronds:palmModel(),spearLeaves:gardenCutting(false),hibiscus:gardenCutting(true),
    dome:domeModel(),arch:archModel()
  };
}

export function paperPlanting(prop,height,rand){
  function tree(x,z,size=1,pink=false,kind){
    const pick=pink?0:rand(),turn=rand()*tau;
    const form=kind==='rain'&&!pink?'rain':pink?'flowering':pick<.34?'slender':pick<.58?'rain':'umbrella';
    const tint=pick>.74?0xffedbd:pick>.46?0xe5f3ce:0xffffff;
    prop(form,x,height(x,z),z,size,size,size,tint,turn);
  }
  function palm(x,z,size,y=height(x,z)){
    prop('fronds',x,y,z,size,size,size,0xffffff,x*.59+z*.47);
  }
  return {tree,palm};
}
