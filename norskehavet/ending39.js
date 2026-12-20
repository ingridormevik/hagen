// 30 Nov 2026. Norskehavet ending #39, the driftwood as designed in prototype_39/driftwood.html: the garden's roots go
// through the wood and hang down into the sea, tangled with old cables. Loaded only when the page is opened with
// ?ending=39 (Hagen: ?norske=39); without it nothing here runs and the playable ending is exactly the one that was.
//
// What it adds to the driftwood that index.html already builds (the 26 m trunk and its root plate stay as they are):
//   - the garden's roots: 30 thick ones from the lower half of the root plate, 26 from the underside of the trunk, 10 that leave the wood
//     at its sides and fall into the sea, with their branches and the finest hanging fibres (the same growth code and the same seed as the study)
//   - 20 old cables, wound along the roots, bridging between them with a sag, hanging free with a loop, every one ending in an RCA plug (red, yellow or white)
//   - golden threads that spiral down about a third of the roots, pulsing outward with the sound (the garden's mycelium)
//   (the study's grainy bark detail map is not used: Ingrid rejected it)
// The garden itself is not redrawn: the living garden that already stands on the wood (the playable page's own) stays, so nothing swaps while
// the visitor looks. The study's recorded garden loop is not used for that reason.
// Everything is built in small steps with a pause between them, so the page that is preparing inside the garden never holds a frame.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Time-sliced: after about 5 ms of work the builder waits for the next frame (or 120 ms at most), so the garden that shares this thread while the
// scene prepares keeps moving. (A first version ray-cast the 83,000-triangle trunk about 1,300 times in one go; that is what made the garden stutter.)
let tLast=0;
const slice=async(budget=5)=>{if(performance.now()-tLast<budget)return;await new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r()}};requestAnimationFrame(f);setTimeout(f,120)});tLast=performance.now()};

export async function build39({drift,log,plate,U,fade,water=-.25}){
  tLast=performance.now();
  let seed=39;const rng=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const R=(a,b)=>a+rng()*(b-a),V=(x,y,z)=>new THREE.Vector3(x,y,z),pick=a=>a[Math.floor(rng()*a.length)];
  const tl=new THREE.TextureLoader();
  const tex=(u,srgb)=>{const t=tl.load(u);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const BARK={c:tex('assets/realm/bark_color.jpg',true),n:tex('assets/realm/bark_normal.jpg')};
  const out=new THREE.Group();out.name='Ending 39: roots, cables and golden threads';drift.add(out);
  drift.updateMatrixWorld(true);

  // ---------- where the wood is ----------
  const LB=new THREE.Box3().setFromObject(log),PB=new THREE.Box3();plate.forEach(o=>PB.expandByObject(o));
  // the root plate stood apart from the end of the log (a gap in the water, seen from the side): it is drawn up to the log's end, overlapping it by a metre, and centred on it
  {const dx=THREE.MathUtils.clamp((LB.max.x-1)-PB.min.x,-7,7),dz=THREE.MathUtils.clamp(LB.getCenter(V(0,0,0)).z-PB.getCenter(V(0,0,0)).z,-3,3);plate.forEach(o=>{o.position.x+=dx;o.position.z+=dz});drift.updateMatrixWorld(true);PB.makeEmpty();plate.forEach(o=>PB.expandByObject(o))}
  // where the top and the underside of the trunk are: one pass over its triangles (no ray casting). Per grid cell, the highest upward-facing
  // triangle is a place for the garden's side roots; the lowest downward-facing one is a place where a root leaves the wood.
  const tops=[],unders=[];
  // the log's top as a height field (cells of .22 m) for the garden that stands on it: every upward-facing triangle is laid into the cells it covers
  const HM={x0:LB.min.x+.4,z0:LB.min.z,s:.22,nx:0,nz:0,h:null};HM.nx=Math.ceil((LB.max.x-.4-HM.x0)/HM.s);HM.nz=Math.ceil((LB.max.z-HM.z0)/HM.s);HM.h=new Float32Array(HM.nx*HM.nz).fill(NaN);
  {const pos=log.geometry.attributes.position,idx=log.geometry.index,M=log.matrixWorld,a=V(),b=V(),c=V(),e1=V(),e2=V(),nrm=V(),cen=V(),n3=idx?idx.count:pos.count;
   const topCell=new Map(),underCell=new Map();
   for(let i=0;i<n3;i+=3){
     const i0=idx?idx.getX(i):i,i1=idx?idx.getX(i+1):i+1,i2=idx?idx.getX(i+2):i+2;
     a.fromBufferAttribute(pos,i0).applyMatrix4(M);b.fromBufferAttribute(pos,i1).applyMatrix4(M);c.fromBufferAttribute(pos,i2).applyMatrix4(M);
     e1.subVectors(b,a);e2.subVectors(c,a);nrm.crossVectors(e1,e2).normalize();cen.set((a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3);
     if(nrm.y>.35){const i0=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-HM.x0)/HM.s)),i1=Math.min(HM.nx-1,Math.floor((Math.max(a.x,b.x,c.x)-HM.x0)/HM.s)),k0=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-HM.z0)/HM.s)),k1=Math.min(HM.nz-1,Math.floor((Math.max(a.z,b.z,c.z)-HM.z0)/HM.s));
       const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
       if(Math.abs(den)>1e-9)for(let ii=i0;ii<=i1;ii++)for(let kk=k0;kk<=k1;kk++){const px=HM.x0+ii*HM.s,pz=HM.z0+kk*HM.s,u=((b.z-c.z)*(px-c.x)+(c.x-b.x)*(pz-c.z))/den,v=((c.z-a.z)*(px-c.x)+(a.x-c.x)*(pz-c.z))/den,w=1-u-v;
         if(u>=-1e-4&&v>=-1e-4&&w>=-1e-4){const y=u*a.y+v*b.y+w*c.y,ix=ii*HM.nz+kk;if(!(y<=HM.h[ix]))HM.h[ix]=y}}}
     if(nrm.y>.5&&cen.y>water+.15&&cen.x>LB.min.x+1.2&&cen.x<LB.max.x-1.5){const k=Math.floor(cen.x/.42)+','+Math.floor(cen.z/.42),o=topCell.get(k);if(!o||cen.y>o.p.y)topCell.set(k,{p:cen.clone(),n:nrm.clone()})}
     else if(nrm.y<-.25&&cen.x>LB.min.x+1&&cen.x<LB.max.x){const k=Math.floor(cen.x/.55)+','+Math.floor(cen.z/.45),o=underCell.get(k);if(!o||cen.y<o.p.y)underCell.set(k,{p:cen.clone(),n:nrm.clone()})}
     if(i%6000===0)await slice(3);
   }
   topCell.forEach(v=>tops.push(v));underCell.forEach(v=>unders.push(v));}  // the root plate's lower half: its own vertices, as places where hanging roots leave it
  const plateSpots=[];plate.forEach(o=>{const p=o.geometry.attributes.position,v=V();for(let i=0;i<p.count;i+=7){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<(PB.min.y+PB.max.y)/2+.6&&v.x>PB.min.x+.4)plateSpots.push(v.clone())}});
  if(!unders.length||!plateSpots.length||!tops.length){console.warn('ending 39: wood not found',unders.length,plateSpots.length,tops.length);return null;}
  const topAt=(x,z)=>{const fi=(x-HM.x0)/HM.s,fk=(z-HM.z0)/HM.s,i=Math.floor(fi),k=Math.floor(fk);if(i<0||k<0||i>=HM.nx-1||k>=HM.nz-1)return null;
    const a=HM.h[i*HM.nz+k],b=HM.h[(i+1)*HM.nz+k],c=HM.h[i*HM.nz+k+1],d=HM.h[(i+1)*HM.nz+k+1];if([a,b,c,d].some(Number.isNaN))return null;const u=fi-i,v=fk-k;return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v};
  // where the garden stands: the flattest stretch of the top around the middle of the log, where the film's light lands
  const PC=(()=>{let best=null;for(let i=4;i<HM.nx-4;i++){const x=HM.x0+i*HM.s,fx=(x-LB.min.x)/(LB.max.x-LB.min.x);if(Math.abs(x)>3.2)continue;   // the film's light comes down onto the middle of the wood (x = 0); the garden stands there, on its flattest stretch
    for(let k=3;k<HM.nz-3;k++){const y=HM.h[i*HM.nz+k];if(Number.isNaN(y))continue;let mn=1e9,mx=-1e9,ok=true;
      for(let a=-4;a<=4&&ok;a++)for(let b=-3;b<=3;b++){const v=HM.h[(i+a)*HM.nz+k+b];if(Number.isNaN(v)){ok=false;break}mn=Math.min(mn,v);mx=Math.max(mx,v)}
      if(ok&&(!best||mx-mn<best.s))best={s:mx-mn,p:V(x,y,HM.z0+k*HM.s)}}}
    return best?best.p:(tops[0]?tops[0].p.clone():V((LB.min.x+LB.max.x)/2,LB.max.y,0))})();  // the wood's natural brown (the page's own driftwood read pinkish-bright in this ending): the diffuse colour is lowered and warmed, nothing else about the material changes
  log.material.color.setRGB(.36,.29,.22);plate.forEach(o=>o.material.color.setRGB(.34,.28,.22));
  await slice();

  // ---------- one tube builder for roots, fibres and cables: tapering, irregular, with a "free" weight for movement ----------
  function tube(pts,r0,r1,radial,opt={}){
    const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),L=curve.getLength(),steps=Math.max(4,Math.ceil(L/(opt.step||Math.max(.06,Math.min(.22,r0*1.6))))),fr=curve.computeFrenetFrames(steps,false);
    const P=[],N=[],UV=[],C=[],F=[],I=[],sd=opt.seed??R(0,99),col=opt.color||new THREE.Color(1,1,1),c=V(),tmp=new THREE.Color();
    for(let i=0;i<=steps;i++){const u=i/steps;curve.getPointAt(u,c);const n=fr.normals[i],b=fr.binormals[i];
      let r=THREE.MathUtils.lerp(r0,r1,Math.pow(u,opt.taperPow||.7));if(!opt.round)r*=1+.12*Math.sin(u*L*1.9+sd)*Math.sin(u*L*.55+sd*1.7);
      const wet=c.y<water?Math.min(1,(water-c.y)/3):0;tmp.copy(col).multiplyScalar(1-wet*(opt.round?.3:.5));if(!opt.round&&wet>0)tmp.lerp(new THREE.Color(.13,.17,.12),wet*.4);
      const patch=.5+.5*Math.sin(u*L*2.3+sd)*Math.sin(u*L*.71+sd*2.1);tmp.multiplyScalar(opt.round?1-.32*patch*patch:.82+.3*patch);
      for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,irr=opt.round?1:1+.09*Math.sin(a*2+sd+u*2.4)+.05*Math.sin(a*5+sd*2.2),ca=Math.cos(a),sa=Math.sin(a);
        const nx=ca*n.x+sa*b.x,ny=ca*n.y+sa*b.y,nz=ca*n.z+sa*b.z;P.push(c.x+nx*r*irr,c.y+ny*r*irr,c.z+nz*r*irr);N.push(nx,ny,nz);
        UV.push(j/radial*(opt.round?1:Math.max(1,Math.round(r0*9))),u*L/(opt.round?.5:.7));C.push(tmp.r,tmp.g,tmp.b);F.push(Math.pow(u,1.4)*(opt.flex??.2))}}
    // a closed end (no hollow tube showing); broken roots end blunt and splintered rather than like a sawn plank
    if(!opt.round&&r1>.004){const e=curve.getPointAt(1),t=curve.getTangentAt(1),base=P.length/3,cap=e.clone().addScaledVector(t,r1*.9);P.push(cap.x,cap.y,cap.z);N.push(t.x,t.y,t.z);UV.push(.5,L/.7);C.push(tmp.r*.8,tmp.g*.8,tmp.b*.8);F.push(opt.flex??.2);
      const s0=steps*(radial+1);for(let j=0;j<radial;j++)I.push(s0+j,s0+j+1,base)}
    for(let i=0;i<steps;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;I.push(a,b,a+1,b,b+1,a+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('free',new THREE.Float32BufferAttribute(F,1));g.setIndex(I);
    return {g,curve,L,r:u=>THREE.MathUtils.lerp(r0,r1,Math.pow(u,opt.taperPow||.7))};}
  // gentle movement: fine roots and loose cables give to the swell, thick roots hardly move
  function sway(m,amp=1){m.onBeforeCompile=s=>{s.uniforms.time=U.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float free;uniform float time;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat fw=free*${amp.toFixed(2)};transformed.x+=sin(time*.55+position.y*.6+position.z*.4)*.22*fw;transformed.z+=cos(time*.43+position.y*.5+position.x*.3)*.18*fw;`)};m.customProgramCacheKey=()=>'ending39-sway'+amp;
    m.transparent=true;m.opacity=0;fade.push(m);return m}

  // ---------- the garden's roots: through the wood, hanging into the sea ----------
  const roots=[],fibreLines=[];
  const PALE=[new THREE.Color(.78,.72,.62),new THREE.Color(.66,.6,.5),new THREE.Color(.55,.49,.41),new THREE.Color(.84,.8,.72)];
  function grow(start,dir,r0,len,depth,col){
    const seg=r0>.09?.42:.3,n=Math.max(3,Math.round(len/seg)),pts=[start.clone()],ph=[R(0,9),R(0,9),R(0,9)],wander=depth?.3:.2;let p=start.clone(),d=dir.clone().normalize();
    for(let i=1;i<=n;i++){const u=i/n;d.lerp(V(0,-1,0),depth?.2:.12);d.x+=Math.sin(i*.5+ph[0])*wander;d.z+=Math.sin(i*.41+ph[1])*wander;d.y+=Math.sin(i*.33+ph[2])*.04;d.normalize();
      p=p.clone().addScaledVector(d,seg*R(.75,1.25));pts.push(p);
      if(depth<2&&i>1&&i<n-2&&rng()<(depth?.11:.17))grow(p.clone(),d.clone().add(V(R(-1,1),R(-.25,.35),R(-1,1))).normalize(),r0*R(.32,.58)*(1-u*.45),len*R(.22,.5)*(1-u*.35),depth+1,col)}
    const broken=depth<2&&rng()<.16,t=tube(pts,r0,broken?r0*R(.35,.6):Math.max(.006,r0*.05),depth?5:8,{color:col.clone().multiplyScalar(R(.85,1.1)),flex:depth?.45:.12});
    roots.push({...t,depth,pts});
    // the finest hanging fibres, in uneven bunches
    const fn=depth===0?Math.round(R(2,9)):depth===1?Math.round(R(1,5)):Math.round(R(0,3));
    for(let k=0;k<fn;k++){const u=R(.15,.95),a=t.curve.getPointAt(u),fl=R(.5,2.8),q=[a.clone()];let dd=V(R(-.3,.3),-1,R(-.3,.3)).normalize();
      for(let m=1;m<=6;m++){dd.x+=R(-.25,.25);dd.z+=R(-.25,.25);dd.normalize();q.push(q[m-1].clone().addScaledVector(dd,fl/6))}
      fibreLines.push(tube(q,R(.006,.012),.002,3,{color:col.clone().lerp(new THREE.Color(.9,.86,.78),.4),flex:1,step:.12}).g)}}
  // from the root plate: the thickest, in clumps (as in the photographs)
  for(let i=0;i<30;i++){const s=pick(plateSpots);const o=V(R(.1,.7),-1,R(-.6,.6)).normalize();grow(s,o,R(.06,.2),R(5,16),0,pick(PALE));await slice()}
  // from the underside of the trunk: the garden's roots that went through the wood
  for(let i=0;i<26;i++){const s=pick(unders);grow(s.p,V(R(-.3,.3),-1,R(-.3,.3)),R(.04,.12),R(4,13),0,pick(PALE));await slice()}
  // (the study's ten roots that left the wood at its sides were removed: some started in the air beside the log and read as roots coming up from nothing)
  await slice();

  // ---------- old cables, tangled with the roots ----------
  const CABLE=[[0x121314,.42],[0x0d0d0e,.5],[0xd6cfbd,.38],[0xbfb6a2,.46],[0x5c6064,.44],[0x3a3129,.55],[0x8b8f92,.4],[0x1d1e20,.36]];
  const cableGeo=CABLE.map(()=>[]),parts={silver:[],gold:[],plug:[[],[],[]]};
  const primaries=roots.filter(r=>r.depth===0&&r.L>4);
  function wrapAround(host,u0,u1,cr,turns,th0){const o=[],fr=host.curve.computeFrenetFrames(80,false),c=V();const n=Math.max(8,Math.round((u1-u0)*host.L/.05));
    for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n,k=Math.round(u*80),th=th0+turns*6.2832*i/n,rr=host.r(u)*1.08+cr;host.curve.getPointAt(u,c);
      o.push(c.clone().addScaledVector(fr.normals[k],Math.cos(th)*rr).addScaledVector(fr.binormals[k],Math.sin(th)*rr))}return o}
  function sag(a,b,amount){const o=[];for(let i=1;i<=12;i++){const t=i/12;o.push(a.clone().lerp(b,t).add(V(0,-Math.sin(t*Math.PI)*amount,0)))}return o}
  function endPiece(pts,cr){const e=pts[pts.length-1],t=e.clone().sub(pts[pts.length-2]).normalize(),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),t);
    {// a recognisable plug (RCA: yellow, red, white), as in the approved reference
      const k=Math.floor(rng()*3),body=new THREE.CylinderGeometry(cr*2.2,cr*1.6,cr*8,14);body.translate(0,cr*4,0);const sleeve=new THREE.CylinderGeometry(cr*1.5,cr*1.5,cr*3.4,14);sleeve.translate(0,cr*9.6,0);const pin=new THREE.CylinderGeometry(cr*.45,cr*.45,cr*2.6,8);pin.translate(0,cr*12.4,0);
      for(const [g,list] of [[body,parts.plug[k]],[sleeve,parts.silver],[pin,parts.gold]]){g.applyQuaternion(q);g.translate(e.x,e.y,e.z);const f=new Float32Array(g.attributes.position.count).fill(.6);g.setAttribute('free',new THREE.BufferAttribute(f,1));g.deleteAttribute('uv');list.push(g)}}}
  for(let i=0;i<36;i++){
    // some come out of the wood itself, exactly where a root leaves it, and wind down along that root; the others begin further down a root
    const fromWood=i<16,col=Math.floor(rng()*CABLE.length),cr=R(.02,.042),h=pick(primaries),u0=fromWood?0:R(.05,.45),u1=Math.min(.95,u0+R(1.2,3.4)/h.L);let pts=[];
    if(fromWood){const s=h.pts[0].clone(),d=h.pts[1].clone().sub(s).normalize();pts.push(s.clone().addScaledVector(d,-.25).add(V(R(-.08,.08),.05,R(-.08,.08))))}
    pts.push(...wrapAround(h,u0,u1,cr,R(1.2,3.6)*(rng()<.5?-1:1),R(0,6.28)));
    // then either bridge to another root with a sag, or hang free (sometimes with a loop) to a plug or a broken end
    const last=pts[pts.length-1];
    if(rng()<.45){const h2=pick(primaries),u2=R(.3,.6),b=h2.curve.getPointAt(u2),dd=b.distanceTo(last);if(dd<4.5&&dd>.4){pts.push(...sag(last,b,Math.max(.35,dd*R(.3,.55))));pts.push(...wrapAround(h2,u2,Math.min(.95,u2+R(.08,.25)),cr,R(.8,2),R(0,6.28)))}}
    {const L=pts[pts.length-1];let d=V(R(-.2,.2),-1,R(-.2,.2)).normalize(),p=L.clone();const n=Math.round(R(6,18));
      for(let k=0;k<n;k++){d.x+=R(-.3,.3);d.z+=R(-.3,.3);d.normalize();p=p.clone().addScaledVector(d,.22);pts.push(p);
        if(k===4&&rng()<.35){const c=p.clone(),r=R(.12,.28);for(let m=1;m<=10;m++){const a=m/10*6.2832;pts.push(c.clone().add(V(Math.sin(a)*r,-Math.cos(a)*r+r,R(-.02,.02)).applyAxisAngle(V(0,1,0),R(0,6.28))))}p=pts[pts.length-1]}}}
    for(let k=1;k<pts.length;k++)if(pts[k].distanceTo(pts[k-1])<.004)pts[k].add(V(.004,0,0));
    const t=tube(pts,cr,cr,9,{round:true,flex:.55,color:new THREE.Color(1,1,1),step:.05});cableGeo[col].push(t.g);endPiece(pts,cr);await slice()}
  await slice();

  // ---------- materials and the merged meshes ----------
  const rootMat=sway(new THREE.MeshStandardMaterial({map:BARK.c,normalMap:BARK.n,normalScale:new THREE.Vector2(1.3,1.3),vertexColors:true,roughness:.92,color:0xffffff}),1);
  const fibreMat=sway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,color:0xffffff}),1.2);
  const cableMats=CABLE.map(([c,r])=>sway(new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.35,clearcoatRoughness:.45,vertexColors:true,sheen:.2,sheenColor:new THREE.Color(.3,.3,.3)}),1));
  const add=(geos,mat)=>{if(!geos.length)return;const m=new THREE.Mesh(mergeGeometries(geos),mat);m.castShadow=m.receiveShadow=true;out.add(m);return m};
  // merged in small groups with a pause between, so no single frame holds the merge of hundreds of geometries (measured on the real GPU: frames of 250-390 ms while the garden prepared)
  const addC=async(geos,mat,n)=>{for(let i=0;i<geos.length;i+=n){add(geos.slice(i,i+n),mat);await slice(2)}};
  await addC(roots.map(r=>r.g),rootMat,30);await addC(fibreLines,fibreMat,180);for(let i=0;i<cableGeo.length;i++){await addC(cableGeo[i],cableMats[i],6)}
  add(parts.silver,sway(new THREE.MeshStandardMaterial({color:0xb9bcbf,metalness:1,roughness:.28}),1));
  add(parts.gold,sway(new THREE.MeshStandardMaterial({color:0xd6b36a,metalness:1,roughness:.25}),1));
  [[0xd9a520,.45],[0xa3221c,.45],[0xe4e0d6,.5]].forEach(([c,r],k)=>add(parts.plug[k],sway(new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.5,clearcoatRoughness:.3}),1)));
  await slice();

  // ---------- the garden's golden threads: a pulse travels outward along each, brighter with the sound ----------
  const mycMat=new THREE.MeshStandardMaterial({color:0x6b4518,metalness:.65,roughness:.28,emissive:0xffa84e,emissiveIntensity:1.7});
  mycMat.onBeforeCompile=s=>{s.uniforms.time=U.time;s.uniforms.audio=U.audio;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vD;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=uv.y;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vD;uniform float time,audio;')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat pl=pow(.5+.5*sin(vD*2.2-time*1.6),10.);totalEmissiveRadiance*=(.22+1.5*pl*(.45+audio))*(.35+.65*exp(-vD*.02));')};mycMat.customProgramCacheKey=()=>'ending39-myc';
  mycMat.transparent=true;mycMat.opacity=0;fade.push(mycMat);
  const mycGeos=[];
  for(const r of roots.filter(r=>r.depth<2&&rng()<.33)){const pts=[],c=V(),fr=r.curve.computeFrenetFrames(60,false),turns=R(2,6);for(let i=0;i<=60;i++){const u=i/60,th=turns*6.283*u;r.curve.getPointAt(u,c);const rr=r.r(u)*1.05+.004;pts.push(c.clone().addScaledVector(fr.normals[i],Math.cos(th)*rr).addScaledVector(fr.binormals[i],Math.sin(th)*rr))}
    const t=tube(pts,.013,.009,6,{round:true,flex:r.depth?.45:.12,step:.05});const uv=t.g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,4+uv.getY(i)*.5);mycGeos.push(t.g)}
  if(mycGeos.length){const m=new THREE.Mesh(mergeGeometries(mycGeos),mycMat);m.castShadow=true;out.add(m)}
  return {group:out,roots:roots.length,cables:36,threads:mycGeos.length,PC,topAt,PB,LB};
}
