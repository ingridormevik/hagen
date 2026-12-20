// 30 Nov 2026. The garden on the driftwood (#39), Ingrid's approved reference: "the actual garden standing on the driftwood in miniature, with
// genuine spatial depth, perspective, occlusion and parallax as the camera moves" (28 Nov; working scale 12 %, live_garden_scales_6-9-12_view7.png).
// Her garden is not copied or redrawn. While the shell is open the garden is held (HAGEN.gardenPause: no update, no drawing, no sound), and this module asks
// the garden's own renderer to draw its own scene from a camera matched to this page's camera, as if seen from far away, once for depth and once for colour. The
// composite pass then decides per pixel whether the driftwood or the garden is in front. Cost: two draws of the part of the garden that stands on the wood
// (everything outside the piece on the wood is skipped), only while the camera is above the water and near the log. Opened without the garden (this page on its own)
// nothing happens and the function returns null.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

export function setupLive({renderer,camera,scene,composer,drift,wood,params={}}){
  let parentDoc;try{parentDoc=parent.document}catch(e){return {status:'no parent'}}
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const S=params.s??.12,HW=7,HL=45,EDGE=5,SINK=.012,EXPO=params.expo??1.5;
  const GL={on:false,k:0,lastAt:performance.now(),M:new THREE.Matrix4(),Minv:new THREE.Matrix4(),local:new THREE.Matrix4(),tmp:new THREE.Matrix4(),p:V(0,0,0),q:new THREE.Quaternion(),sc:V(1,1,1),cull:[],trans:[],place:[],tried:0,error:null};
  const dbs=renderer.getDrawingBufferSize(new THREE.Vector2());
  const gCol=new THREE.Texture(),gDep=new THREE.Texture();for(const t of [gCol,gDep]){t.colorSpace=THREE.NoColorSpace;t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.flipY=true}
  const depthRT=new THREE.WebGLRenderTarget(dbs.x,dbs.y),depthMat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  const CU={tDiffuse:{value:null},sceneDepth:{value:depthRT.texture},gCol:{value:gCol},gDep:{value:gDep},gOn:{value:0},k:{value:0},invProj:{value:camera.projectionMatrixInverse},camWorld:{value:camera.matrixWorld},gInvM:{value:GL.Minv},box:{value:new THREE.Vector4()},edge:{value:EDGE},hgt:{value:new THREE.Vector2(6,16)}};
  const composite=new ShaderPass(new THREE.ShaderMaterial({uniforms:CU,depthTest:false,depthWrite:false,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`#include <packing>
uniform sampler2D tDiffuse,sceneDepth,gCol,gDep;uniform float gOn,edge,k;uniform vec2 hgt;uniform mat4 invProj,camWorld,gInvM;uniform vec4 box;varying vec2 vUv;
void main(){vec4 base=texture2D(tDiffuse,vUv);if(gOn<.5){gl_FragColor=base;return;}
 float sd=unpackRGBAToDepth(texture2D(sceneDepth,vUv)),gd=dot(texture2D(gDep,vUv).rgb,vec3(1.,1./255.,1./65025.));vec3 gc=texture2D(gCol,vUv).rgb;bool solid=gd<.99999&&max(gc.r,max(gc.g,gc.b))>.004;   /* 9 Dec (black squares at the end): alpha-cut leaves fill their whole card in the depth pass but not in colour; where the colour pass drew nothing it is not the garden */
 float d=solid?min(gd,sd):sd;vec4 v=invProj*vec4(vUv*2.-1.,d*2.-1.,1.);v/=v.w;vec4 gp=gInvM*(camWorld*v);
 float f=clamp(min(min(gp.x-box.x,box.y-gp.x),min(gp.z-box.z,box.w-gp.z))/edge,0.,1.);f=f*f*(3.-2.*f);f*=1.-smoothstep(hgt.x,hgt.y,gp.y);f*=k;
 vec3 o=base.rgb;if(solid&&gd<sd)o=mix(base.rgb,gc,f);else if(!solid)o=base.rgb+gc*f*.7;gl_FragColor=vec4(o,1.);}`}));
  composer.addPass(composite);

  function link(){
    const f=[...parentDoc.querySelectorAll('iframe')].find(x=>/_ENGINE\.html/.test(x.src)),w=f&&f.contentWindow,g=w&&w.HAGEN&&w.HAGEN.garden;
    if(!g||!g.scene||!g.renderer)return false;
    let SM=null;g.scene.traverse(o=>{const m=o.material;if(!SM&&m&&!Array.isArray(m)&&m.type==='ShaderMaterial')SM=m.constructor});if(!SM)return false;
    GL.w=w;GL.g=g;GL.cam=g.camera.clone();
    GL.depth=new SM({vertexShader:'#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}',
      fragmentShader:'void main(){vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,1.);}'});
    // the part of the garden that stands on the wood: around where the visitor was, its long path along the log
    // which part of the garden stands on the wood: the richest stretch (most forms: pearls, mushrooms, roots, plants) within reach of the visitor's place, not just wherever the visitor stood
    g.scene.updateMatrixWorld(true);const cs=[],cv=V(0,0,0);
    g.scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine)||!o.geometry)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere?.();const bs=o.geometry.boundingSphere;if(!bs)return;const r=bs.radius*o.matrixWorld.getMaxScaleOnAxis();if(r>25)return;cv.copy(bs.center).applyMatrix4(o.matrixWorld);cs.push(cv.x,cv.z,o.isInstancedMesh?1+Math.min(o.count||1,60)/10:1)});
    let bestZ=g.player.z-15,bestN=-1;for(let zz=g.player.z-240;zz<=g.player.z+240;zz+=12){let n=0;for(let i=0;i<cs.length;i+=3)if(Math.abs(cs[i]-g.player.x)<HW+2&&Math.abs(cs[i+1]-zz)<HL)n+=cs[i+2];if(n>bestN){bestN=n;bestZ=zz}}
    GL.density=bestN;
    const x0=g.player.x,z0=bestZ,y0=(typeof w.gardenWorldHeight==='function'?+w.gardenWorldHeight(x0,z0):0)||0;GL.G0=V(x0,y0,z0);
    CU.box.value.set(x0-HW,x0+HW,z0-HL,z0+HL);CU.hgt.value.set(y0+5,y0+15);
    GL.baseY=wood.PC.y+.01;GL.local.compose(V(wood.PC.x,GL.baseY,wood.PC.z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),V(S,S,S)).multiply(new THREE.Matrix4().makeTranslation(-x0,-y0,-z0));
    // the garden is held, so what stands where is worked out once: what is outside the piece (skipped), what is light only (left out of the depth), what stands on the wood
    const b={x0:x0-HW-EDGE,x1:x0+HW+EDGE,z0:z0-HL-EDGE,z1:z0+HL+EDGE};g.scene.updateMatrixWorld(true);
    g.scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;let c=null,r=0;
      for(let p=o;p;p=p.parent)if(p.name==='05_WATER_MIRROR'){GL.cull.push(o);return}   // the pool's mirror belongs to the pool
      if(o.isSprite){c=o.getWorldPosition(V(0,0,0));r=Math.max(o.scale.x,o.scale.y)}else if(o.geometry){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere?.();const bs=o.geometry.boundingSphere;if(!bs)return;c=V(bs.center.x,bs.center.y,bs.center.z).applyMatrix4(o.matrixWorld);r=bs.radius*o.matrixWorld.getMaxScaleOnAxis()}
      if(c&&(c.x+r<b.x0||c.x-r>b.x1||c.z+r<b.z0||c.z-r>b.z1)){GL.cull.push(o);return}
      if(o.isMesh&&!o.isInstancedMesh&&r>25&&o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox?.();const bb=o.geometry.boundingBox,sy=bb?(bb.max.y-bb.min.y)*o.matrixWorld.getMaxScaleOnAxis():99;if(sy<4){GL.cull.push(o);return}}   // the flat ground is left out: the wood is the ground here
      else{const m=o.material;if(m&&!Array.isArray(m)&&(m.transparent||m.blending!==1))GL.trans.push(o)}
      GL.place.push([o,r>25]);});
    // each element's height on the wood, once: its base goes to the wood's own height where it lands, slightly rooted in
    const wc=wood.topAt(wood.PC.x,wood.PC.z)??GL.baseY,tv=V(0,0,0);GL.dy=[];
    for(const [o,big] of GL.place){const e=o.matrixWorld.elements;let wy=wc;if(!big){tv.set(e[12],GL.G0.y,e[14]).applyMatrix4(GL.local);wy=wood.topAt(tv.x,tv.z);if(wy==null){GL.cull.push(o);wy=wc}}   // what would stand beside the log, over the water, is left out
      GL.dy.push((wy-SINK-GL.baseY)/S)}
    // the garden's dots (spores, the inner light of the mushrooms) are sized for the garden itself; seen from this distance at 12 % they shrink below a pixel, so they are drawn larger here
    GL.pts=[];for(const [o] of GL.place)if(o.isPoints&&o.material&&o.material.isPointsMaterial)GL.pts.push(o.material);GL.pts=[...new Set(GL.pts)];
    GL.on=true;return true;
  }

  function render(){
    const g=GL.g,r=g.renderer,sc=g.scene;
    camera.updateMatrixWorld();GL.M.copy(drift.matrixWorld).multiply(GL.local);GL.Minv.copy(GL.M).invert();
    GL.tmp.copy(GL.Minv).multiply(camera.matrixWorld);GL.tmp.decompose(GL.p,GL.q,GL.sc);const gc=GL.cam;
    gc.position.copy(GL.p);gc.quaternion.copy(GL.q);gc.fov=camera.fov;gc.aspect=camera.aspect;gc.near=camera.near/S;gc.far=camera.far/S;gc.updateProjectionMatrix();gc.updateMatrixWorld();
    const sv={bg:sc.background,fog:sc.fog,ovr:sc.overrideMaterial,clip:r.clippingPlanes,rt:r.getRenderTarget()},hidden=[];
    for(const o of GL.cull)if(o.visible){o.visible=false;hidden.push(o)}
    sc.background=null;sc.fog=null;r.clippingPlanes=[];r.setRenderTarget(null);const ex=r.toneMappingExposure;r.toneMappingExposure=ex*EXPO;
    sc.updateMatrixWorld();   // the living garden moves and its own draw is skipped, so its transforms are brought up to date here
    const mwa=sc.matrixWorldAutoUpdate;sc.matrixWorldAutoUpdate=false;const pl=GL.place;
    for(let i=0;i<pl.length;i++)pl[i][0].matrixWorld.elements[13]+=GL.dy[i];
    const psz=GL.pts.map(m=>m.size);for(const m of GL.pts)m.size*=4;
    try{
      const ht=[];for(const o of GL.trans)if(o.visible){o.visible=false;ht.push(o)}
      sc.overrideMaterial=GL.depth;r.setClearColor(0xffffff,1);r.render(sc,gc);gDep.image=r.domElement;gDep.needsUpdate=true;renderer.initTexture(gDep);
      for(const o of ht)o.visible=true;sc.overrideMaterial=null;
      r.setClearColor(0x000000,1);r.render(sc,gc);gCol.image=r.domElement;gCol.needsUpdate=true;renderer.initTexture(gCol);
    }finally{GL.pts.forEach((m,i)=>m.size=psz[i]);for(let i=0;i<pl.length;i++)pl[i][0].matrixWorld.elements[13]-=GL.dy[i];sc.matrixWorldAutoUpdate=mwa;r.toneMappingExposure=ex;for(const o of hidden)o.visible=true;sc.background=sv.bg;sc.fog=sv.fog;sc.overrideMaterial=sv.ovr;r.clippingPlanes=sv.clip||[];r.setRenderTarget(sv.rt)}
  }
  // this page's own depth, opaque things only (rain, fog, spray and light cards must not hide the garden); the driftwood and everything on it count
  const skipDepth=[];
  function pagedepth(){
    skipDepth.length=0;scene.traverse(o=>{if(!o.visible)return;if(o.isPoints||o.isLine||o.isSprite){skipDepth.push(o);return}const m=o.material;if(m&&!Array.isArray(m)&&m.transparent&&!isDriftChild(o)){skipDepth.push(o)}});
    for(const o of skipDepth)o.visible=false;
    const bg=scene.background,fg=scene.fog,ov=scene.overrideMaterial,cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();
    scene.overrideMaterial=depthMat;scene.background=null;scene.fog=null;renderer.setRenderTarget(depthRT);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(null);
    renderer.setClearColor(cc,ca);scene.overrideMaterial=ov;scene.background=bg;scene.fog=fg;for(const o of skipDepth)o.visible=true;
  }
  const isDriftChild=o=>{for(let p=o;p;p=p.parent)if(p===drift)return true;return false};
  const api={status:'waiting',stats:GL,
    // one full draw while the page is still under its cover, so the first time the wood is seen the garden is already prepared (shaders compiled, textures uploaded)
    warm(){if(!GL.on)return false;try{render();pagedepth();return true}catch(e){GL.error=String(e);return false}},
    // k: 0..1 how much of the garden shows (the story's time); the garden is drawn only while the camera is above the water, near the log
    step(k,waterY,prep){
      if(prep&&!GL.on&&k<=.001){if(GL.tried++%30===0){try{if(link())api.status='live';else api.status='waiting for the garden'}catch(e){GL.error=String(e);api.status='error: '+GL.error}}CU.gOn.value=0;return}   // linked early, while the film is still far from the wood, so the first draw does not hitch
      CU.k.value=k;const above=camera.position.y>waterY+.2&&camera.position.distanceTo(wood.PC.clone().applyMatrix4(drift.matrixWorld))<45;
      if(k<=.001||!above){CU.gOn.value=0;return}
      if(!GL.on){if(GL.tried++%20===0){try{if(!link())api.status='waiting for the garden'}catch(e){GL.error=String(e);api.status='error: '+GL.error}}if(!GL.on){CU.gOn.value=0;return}api.status='live'}
      try{const now=performance.now();GL.ema=GL.ema?GL.ema*.9+Math.min(120,now-GL.lastAt)*.1:16.7;GL.lastAt=now;   // the garden is redrawn as often as the page can afford: every frame at 60 fps, every 2nd-5th when frames get long
      const every=GL.ema>27?5:GL.ema>21?3:GL.ema>17.5?2:1;api.every=every;GL.n=(GL.n||0)+1;if(!GL.drawn||GL.n%every===0){render();pagedepth();GL.drawn=true}CU.gOn.value=1}catch(e){GL.error=String(e);GL.on=false;CU.gOn.value=0;api.status='error: '+GL.error}
    }};
  return api;
}
