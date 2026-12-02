import * as T from '../vendor/three-atlas-r180.js';
import {paperFinish} from './paper.js';

// Cut all the display bases from the same four sheets. A clipped corner makes the thickness visible from above.
export function buildingStands() {
  const vertices=[],colors=[];
  const outline=[[-.42,-.5],[.42,-.5],[.5,-.42],[.5,.42],[.42,.5],[-.42,.5],[-.5,.42],[-.5,-.42]];
  const sheets=[
    [0,.14,1,0xb28b5b,0xd0b180],
    [.14,.26,.992,0xe3c99b,0xd9c49e],
    [.26,.39,.981,0xaf865b,0xccb086],
    [.39,.53,.967,0xe4ca9f,0xe8d8b5]
  ];
  function tri(a,b,c,ink) {
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(ink.r,ink.g,ink.b);
  }
  for(const [low,high,width,edge,top] of sheets) {
    const side=new T.Color(edge),face=new T.Color(top);
    for(let i=0;i<outline.length;i++) {
      const [ax,az]=outline[i],[bx,bz]=outline[(i+1)%outline.length];
      const a=[ax*width,high,az*width],b=[bx*width,high,bz*width];
      const c=[a[0],low,a[2]],d=[b[0],low,b[2]];
      tri([0,high,0],b,a,face);
      tri(c,a,b,side);tri(c,b,d,side);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const material=paperFinish(new T.MeshStandardMaterial({vertexColors:true}));
  return (width,depth)=>{
    const stand=new T.Mesh(geometry,material);
    stand.scale.set(width+1.05,1,depth+1.05);
    stand.castShadow=true;stand.receiveShadow=true;
    return stand;
  };
}

export function preparePaperModel(model) {
  const materials=new Set();
  model.traverse(mesh=>{
    if(mesh.isMesh)for(const material of [].concat(mesh.material))materials.add(material);
  });
  for(const material of materials) {
    // Retain the model's original printed window and facade detail under a light coloured stock.
    const tint=/glass|window/i.test(material.name)?'vec3(.26,.42,.37), .32':'vec3(.75,.64,.43), .085';
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',
        '#include <alphamap_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, '+tint+');');
    };
    material.customProgramCacheKey=()=>tint;
    paperFinish(material);
  }
}
