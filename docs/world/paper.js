// A matte, world-space fibre finish. Filtering the finer scales keeps distant sheets steady as the camera moves.
export function paperFinish(material) {
  material.roughness = 1;
  material.metalness = 0;
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    shader.vertexShader = 'varying vec2 paperUV;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 paperPoint = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        paperPoint = instanceMatrix * paperPoint;
      #endif
      vec3 paperWorld = (modelMatrix * paperPoint).xyz;
      paperUV = paperWorld.xz + vec2(.43,.81) * paperWorld.y;
      #include <project_vertex>
    `);
    shader.fragmentShader = `
      varying vec2 paperUV;
      float pulpHash(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float pulpNoise(vec2 p) {
        vec2 cell = floor(p), t = fract(p);
        t = t*t*(3.-2.*t);
        float a = mix(pulpHash(cell),pulpHash(cell+vec2(1.,0.)),t.x);
        float b = mix(pulpHash(cell+vec2(0.,1.)),pulpHash(cell+1.),t.x);
        vec2 footprint = fwidth(p);
        return (mix(a,b,t.y) - .5) * (1.-smoothstep(.48,1.7,max(footprint.x,footprint.y)));
      }
    ` + shader.fragmentShader.replace('#include <alphamap_fragment>', `
      #include <alphamap_fragment>
      vec2 fibre = vec2(dot(paperUV,vec2(.87,.49)),dot(paperUV,vec2(-.49,.87)));
      float grain = .105*pulpNoise(paperUV*1.85) + .20*pulpNoise(fibre*vec2(4.,11.))
                  + .035*pulpNoise(paperUV*.26);
      diffuseColor.rgb *= 1.+grain;
    `);
  };
  material.customProgramCacheKey = () => key + '/card-stock-v1';
  return material;
}
