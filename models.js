// 캐릭터 모델. 1단위 = 원본 영상(720px 폭)의 360px, 머리 중심이 원점, 정면은 +z.
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mat=(c,o={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear();return m};
const soft=(c,o={},k=.32)=>{const m=mat(c,o);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);gl_FragColor.rgb+=diffuseColor.rgb*rim*'+k.toFixed(2)+';')};m.customProgramCacheKey=()=>'rim'+k;return m};
const noiseTex=(n,lo,hi,rx,ry)=>{const t=canvasTex(n,n,g=>{const d=g.createImageData(n,n);for(let i=0;i<d.data.length;i+=4){const v=lo+Math.random()*(hi-lo);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=THREE.LinearEncoding;return t};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(p)p.add(o);return o};
const tube=(pts,r,m,p,seg=24)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg,r,10),m,0,0,0,p);
const ball=(r,m,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,24,18),m,x,y,z,p);

const HB=.9,HD=.88,rad=Math.PI/180;
// 머리 표면: phi=방위각(0=정면), th=꼭대기에서 내려오는 각
function surf(phi,th,k=1){const c=Math.cos(th),s=Math.sin(th),p=c>0?2.05:2.5;
  const r=k/Math.pow(Math.pow(Math.abs(c),p)+Math.pow(Math.abs(s),p),1/p);
  return V(Math.sin(phi)*s*r,c*r*HB,Math.cos(phi)*s*r*HD)}
function grid(nu,nv,f,uv){const P=[],U=[],I=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=f(i/nu,j/nv);P.push(p.x,p.y,p.z);const q=uv?uv(p):[i/nu,j/nv];U.push(q[0],q[1]);
    if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;I.push(a,c,b,b,c,d)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
const headGeo=grid(96,60,(u,v)=>surf((u*2-1)*Math.PI,v*Math.PI));
const faceGeo=grid(72,60,(u,v)=>surf((u*2-1)*86*rad,(.1+v*.88)*Math.PI,1.004),p=>[(p.x+1)/2,(p.y+1)/2]);
const interp=(T,x)=>{for(let i=1;i<T.length;i++)if(x<=T[i][0]){const[a,b]=T[i-1],[c,d]=T[i];return b+(d-b)*(x-a)/(c-a)}return T[T.length-1][1]};
function thAt(y){let a=0,b=Math.PI;for(let i=0;i<24;i++){const m=(a+b)/2;surf(0,m).y>y?a=m:b=m}return a}
// 머리카락 껍질: 이마선 표 [방위각, 높이]
function hairGeo(line,thick=.05){return grid(120,40,(u,v)=>{const ph=(u*2-1)*180,te=thAt(interp(line,Math.abs(ph)));
  const e=v>.9?Math.sqrt(Math.max(0,1-((v-.9)/.1)**2)):1;return surf(ph*rad,te*(v>.9?.95+(v-.9)*.5:v/.9*.95),1.002+thick*e)})}
const BUZZ=[[0,.66],[52,.66],[58,.6],[61,.33],[75,.26],[92,.15],[112,-.08],[135,-.5],[180,-.62]];

// 얼굴 그림. level 0=다문 입, 1~3=벌린 입
const BROWN='#4a2513';
function faceTex(level,o={}){const beard=o.beard;return canvasTex(1024,1024,(g)=>{
  const X=x=>(x+1)*512,Y=y=>(1-y)*512,S=s=>s*512;g.lineCap=g.lineJoin='round';
  const line=(w,...p)=>{g.lineWidth=S(w);g.strokeStyle=BROWN;g.beginPath();g.moveTo(X(p[0]),Y(p[1]));p.length===4?g.lineTo(X(p[2]),Y(p[3])):g.quadraticCurveTo(X(p[2]),Y(p[3]),X(p[4]),Y(p[5]));g.stroke()};
  const ell=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(X(x),Y(y),S(a),S(b),0,0,7);g.fill()};
  for(const s of[-1,1]){
    const bx=s*.68,by=-.355;g.save();g.translate(X(bx),Y(by));g.scale(1,.8);const q=g.createRadialGradient(0,0,S(.1),0,0,S(.18));q.addColorStop(0,'rgba(246,160,154,.95)');q.addColorStop(.75,'rgba(246,160,154,.85)');q.addColorStop(1,'rgba(246,160,154,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,S(.18),0,7);g.fill();g.restore();
    for(let i=0;i<4;i++){const x=bx-.115+i*.077;line(.024,x-.018,by-.052,x+.018,by+.052)}
    const ex=s*.42,ey=-.11;
    if(o.shadow){g.fillStyle=o.shadow;g.beginPath();g.ellipse(X(ex),Y(ey+.035),S(.19),S(.175),0,Math.PI,0);g.fill()}
    if(o.smile){g.strokeStyle=BROWN;g.lineWidth=S(.042);g.beginPath();g.arc(X(ex),Y(ey-.07),S(.135),1.14*Math.PI,1.86*Math.PI);g.stroke()}
    else{ell(ex,ey,.152,.155,BROWN);ell(ex,ey+.045,.072,.06,'#fdf3ea');
    g.strokeStyle='#fdf3ea';g.lineWidth=S(.022);g.beginPath();g.arc(X(ex),Y(ey-.035),S(.066),.25*Math.PI,.75*Math.PI);g.stroke();}
    if(o.lid)line(.05,ex-.16,ey+.075,ex,ey+.2,ex+.16,ey+.075);
    line(o.brow||.024,ex-.1,.255,ex,.325,ex+.1,.255);
    if(o.lash)for(let i=0;i<3;i++)line(.02,ex+s*(.1+i*.022),ey+.115-i*.04,ex+s*(.165+i*.022),ey+.165-i*.055);
    if(o.mole&&s>0){ell(.3,-.6,.022,.022,BROWN)}
    if(o.wrinkle)line(.012,s*.3,-.27,s*.35,-.33,s*.33,-.42)}
  if(level){const d=[0,.09,.16,.225][level],w=.135;g.beginPath();g.moveTo(X(-w),Y(-.425));g.quadraticCurveTo(X(-.07),Y(-.475),X(0),Y(-.425));g.quadraticCurveTo(X(.07),Y(-.475),X(w),Y(-.425));
    g.bezierCurveTo(X(w),Y(-.425-d*1.25),X(-w),Y(-.425-d*1.25),X(-w),Y(-.425));g.closePath();g.lineWidth=S(.048);g.strokeStyle=o.lip||BROWN;g.stroke();g.fillStyle='#74160f';g.fill();g.save();g.clip();ell(0,-.435-d,.085,.03+d*.28,'#f0766c');g.restore()}
  else line(.022,-.045,-.525,0,-.555,.045,-.525);
  g.lineWidth=S(.027);g.beginPath();g.moveTo(X(-.19),Y(-.375));g.bezierCurveTo(X(-.17),Y(-.47),X(-.03),Y(-.47),X(0),Y(-.42));g.bezierCurveTo(X(.03),Y(-.47),X(.17),Y(-.47),X(.19),Y(-.375));g.stroke();line(.026,0,-.35,0,-.42);
  if(beard)for(let i=0;i<11;i++){const x=(i-5)*.045;line(.014,x,-.815+x*x*.15,x,-.868+x*x*.15)}
})}
const SKIN='#fbdcc3',skin=soft(SKIN,{roughness:.62}),dark=mat('#17171a',{roughness:.35}),silver=mat('#c9ccd0',{roughness:.25,metalness:.45});
const faceMats=o=>[0,1,2,3].map(l=>new THREE.MeshStandardMaterial({map:faceTex(l,o),transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));
const SHINY=[dark,silver];   // 하늘 반사를 받는 재료
function limb(r,m,p){const g=new THREE.Group(),c=mesh(new THREE.CylinderGeometry(r,r,1,16),m,0,0,0,g),a=ball(r,m,0,0,0,g),b=ball(r*1.04,m,0,0,0,g);p.add(g);
  return(A,B)=>{const d=B.clone().sub(A),l=d.length();c.position.copy(A).addScaledVector(d,.5);c.scale.y=l;c.quaternion.setFromUnitVectors(V(0,1,0),d.multiplyScalar(1/l));a.position.copy(A);b.position.copy(B)}}

const blobTex=canvasTex(128,128,g=>{const q=g.createRadialGradient(64,64,4,64,64,62);q.addColorStop(0,'rgba(20,16,30,.55)');q.addColorStop(1,'rgba(20,16,30,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
function blob(a,b){const g=new THREE.PlaneGeometry(a*2,b*2);g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}));o.position.y=.13;return o}
function makeHero(){
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),bike=new THREE.Group();root.add(body,bike);body.add(head);
  const knit=noiseTex(256,90,165,7,5),green=soft('#12a860',{side:THREE.DoubleSide,bumpMap:knit,bumpScale:.004,roughness:.85},.25),greenD=soft('#0f9a57',{bumpMap:knit,bumpScale:.004},.25),yellow=mat('#f2b10c',{roughness:.25,envMapIntensity:.5});SHINY.push(yellow);
  mesh(headGeo,skin,0,0,0,head);
  const fuzz=noiseTex(256,170,255,6,4),hairM=soft('#b1a386',{map:fuzz,bumpMap:fuzz,bumpScale:.012,roughness:1,side:THREE.DoubleSide},.2);
  mesh(hairGeo(BUZZ),hairM,0,0,0,head);
  // 짧은 털: 얇은 껍질을 겹쳐 보송하게
  const dots=noiseTex(512,0,255,5,3);for(let i=1;i<=5;i++){const f=mesh(hairGeo(BUZZ,.05+i*.006),mat(['#a39577','#a99b7d','#b1a386','#bcae91','#c7ba9e'][i-1],{alphaMap:dots,alphaTest:.45+i*.09,roughness:1}),0,0,0,head);f.castShadow=false}
  const faces=faceMats({beard:1}),face=mesh(faceGeo,faces[0],0,0,0,head);face.castShadow=false;
  // 셔츠: 살 위에 덧입힌 천. 앞쪽 목둘레가 둥글게 파임
  const Rt=[[.62,.34],[.72,.5],[.8,.62],[.92,.7],[1.1,.755],[1.35,.8],[1.6,.825],[1.75,.79],[1.86,.66],[1.93,.4],[1.955,.02]],zk=.76,N=2.4;
  const sm=y=>(interp(Rt,-y-.035)+interp(Rt,-y)*2+interp(Rt,-y+.035))/4;
  const skinPt=(ph,y,k=0)=>{const c=Math.cos(ph),s=Math.sin(ph),q=1/Math.pow(Math.pow(Math.abs(c),N)+Math.pow(Math.abs(s),N),1/N),w=sm(y)+k;return V(s*q*w,y,c*q*w*zk)};
  const neck=ph=>-.74-.25*Math.pow(Math.max(0,Math.cos(ph)),1.6);
  mesh(grid(48,16,(u,v)=>skinPt((u*2-1)*Math.PI,-.64-v*.6,-.03)),skin,0,0,0,body);
  const fold=(ph,y)=>.012*Math.sin(ph*5+y*9)*Math.max(0,1-Math.abs(y+1.72)/.3)+.008*Math.sin(ph*11)*Math.max(0,1-Math.abs(y+.95)/.2);
  mesh(grid(96,50,(u,v)=>{const ph=(u*2-1)*Math.PI,t=neck(ph),y=t+(-1.955-t)*v;return skinPt(ph,y,v>.97?0:fold(ph,y))}),green,0,0,0,body);
  const ringPts=(d,k)=>Array.from({length:49},(_,i)=>{const ph=i/48*Math.PI*2-Math.PI;return skinPt(ph,neck(ph)+d,k)});
  tube(ringPts(0,.006),.034,greenD,body,96);tube(ringPts(-.07,.004),.007,greenD,body,96);
  const tex=new THREE.TextureLoader().load(PRINT);tex.encoding=THREE.sRGBEncoding;
  const x0=-.6,x1=-.2,y0=-1.52,y1=-1.09;
  const pr=mesh(grid(12,12,(u,v)=>{const x=x0+(x1-x0)*u,y=y1+(y0-y1)*v,r=sm(y)+.012;return V(x,y,r*zk*Math.pow(1-Math.pow(Math.abs(x/r),N),1/N))},p=>[(p.x-x0)/(x1-x0),(p.y-y0)/(y1-y0)]),new THREE.MeshStandardMaterial({map:tex,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}),0,0,0,body);pr.castShadow=false;
  // 팔: 핸들을 잡은 팔 / 브이 팔
  const grip=new THREE.Group(),vee=new THREE.Group();body.add(grip,vee);vee.visible=false;
  for(const s of[-1,1]){
    const A=V(s*.5,-.86,0),B=V(s*.985,-1.17,.13),dir=B.clone().sub(A).normalize();
    const sl=mesh(grid(32,14,(u,v)=>{const a=u*Math.PI*2,r=.2+.075*Math.sin(Math.min(1,v*1.15)*Math.PI/2)+.012*v*Math.sin(a*4);return V(Math.cos(a)*r,-v*A.distanceTo(B),Math.sin(a)*r)}),green,A.x,A.y,A.z,body);sl.quaternion.setFromUnitVectors(V(0,-1,0),dir);
    const rim=mesh(new THREE.TorusGeometry(.268,.026,10,36),greenD,B.x,B.y,B.z,body);rim.quaternion.setFromUnitVectors(V(0,0,1),dir);
    ball(.205,green,A.x,A.y,A.z,body);
    tube([V(s*.6,-.93,.02),V(s*.98,-1.2,.16),V(s*1.13,-1.45,.52),V(s*.99,-1.66,.93)],.152,skin,grip,32);
    const h=ball(.17,skin,s*.98,-1.675,.95,grip);h.scale.set(1.12,.82,1);
    for(let k=0;k<4;k++)tube([V(s*.98+(k-1.5)*.085,-1.62,1.03),V(s*.98+(k-1.5)*.085,-1.7,1.1),V(s*.98+(k-1.5)*.085,-1.8,1.03)],.05,skin,grip,8),ball(.05,skin,s*.98+(k-1.5)*.085,-1.8,1.03,grip);
    tube([V(s*.84,-1.7,.86),V(s*.76,-1.78,.93)],.05,skin,grip,4);
    tube([V(s*.6,-.93,.02),V(s*.98,-1.2,.16),V(s*1.17,-1.3,.42),V(s*1.13,-1.06,.56)],.145,skin,vee,32);
    const pm=ball(.17,skin,s*1.13,-1.02,.57,vee);pm.scale.set(1,1.1,.75);
    for(const f of[-1,1])tube([V(s*1.13+f*.06,-.95,.58),V(s*1.13+f*.13,-.6,.6)],.055,skin,vee,4),ball(.055,skin,s*1.13+f*.13,-.6,.6,vee);
    for(let k=0;k<3;k++)ball(.052,skin,s*1.13+(k-1)*.075,-1.02,.69,vee)}
  const legs=[limb(.172,skin,body),limb(.172,skin,body)];
  // 자전거
  const HZ=.97,steer=new THREE.Group();bike.add(steer);
  tube([V(-1.12,-1.74,HZ-.05),V(-.72,-1.72,HZ),V(-.45,-1.74,HZ+.02),V(-.18,-1.87,HZ+.05),V(.18,-1.87,HZ+.05),V(.45,-1.74,HZ+.02),V(.72,-1.72,HZ),V(1.12,-1.74,HZ-.05)],.045,dark,steer,60);
  for(const s of[-1,1]){const gr=mesh(new THREE.CylinderGeometry(.075,.075,.34,16),mat('#1c1c1e',{roughness:.9}),s*.97,-1.735,HZ-.03,steer);gr.rotation.z=Math.PI/2;
    const rg=mesh(new THREE.CylinderGeometry(.06,.06,.07,16),silver,s*.73,-1.72,HZ,steer);rg.rotation.z=Math.PI/2;
    tube([V(s*.74,-1.76,HZ+.06),V(s*.82,-1.88,HZ+.14),V(s*1.12,-1.93,HZ+.12)],.02,silver,steer);
    tube([V(s*.7,-1.76,HZ+.05),V(s*.5,-1.92,HZ+.2),V(s*.22,-2.1,HZ+.2),V(s*.06,-2.45,HZ+.16)],.016,dark,steer)}
  const bell=mesh(new THREE.SphereGeometry(.1,20,12,0,7,0,1.7),silver,.47,-1.68,HZ+.03,steer);bell.rotation.x=.3;
  mesh(new THREE.BoxGeometry(.2,.16,.14),dark,0,-1.88,HZ+.05,steer);
  mesh(new THREE.CylinderGeometry(.075,.075,.12,16),silver,0,-2.01,HZ+.07,steer);mesh(new THREE.CylinderGeometry(.085,.085,.4,16),dark,0,-2.2,HZ+.1,steer);
  const hous=mesh(new THREE.CylinderGeometry(.13,.09,.16,20),dark,0,-2.17,HZ+.24,steer);hous.rotation.x=Math.PI/2;
  const lamp=ball(.12,mat('#f6e8b8',{emissive:'#6b5a20',emissiveIntensity:.4}),0,-2.17,HZ+.32,steer);lamp.scale.z=.45;
  const wheels=[],wheel=(z,p)=>{const w=new THREE.Group();w.position.set(0,-2.6,z);p.add(w);const t=mesh(new THREE.TorusGeometry(.55,.055,10,40),dark,0,0,0,w);t.rotation.y=Math.PI/2;const r=mesh(new THREE.TorusGeometry(.49,.02,8,40),silver,0,0,0,w);r.rotation.y=Math.PI/2;
    const hb=mesh(new THREE.CylinderGeometry(.055,.055,.16,16),silver,0,0,0,w);hb.rotation.z=Math.PI/2;for(let i=0;i<12;i++){const s=mesh(new THREE.CylinderGeometry(.006,.006,.98,4),silver,0,0,0,w);s.rotation.x=i*Math.PI/12}wheels.push(w)};
  wheel(1.28,steer);wheel(-.85,bike);
  for(const s of[-1,1]){tube([V(s*.09,-2.3,HZ+.1),V(s*.09,-2.6,1.28)],.03,dark,steer,4);tube([V(s*.07,-2.6,-.85),V(s*.05,-2.62,.1)],.03,yellow,bike,4);tube([V(s*.07,-2.6,-.85),V(s*.04,-2.02,-.18)],.025,yellow,bike,4)}
  tube([V(0,-2.25,HZ+.08),V(0,-2.45,.5),V(0,-2.62,.1)],.06,yellow,bike);tube([V(0,-2.15,HZ+.05),V(0,-2.25,.3),V(0,-2.15,-.12)],.05,yellow,bike);tube([V(0,-2.62,.1),V(0,-1.98,-.2)],.045,yellow,bike,4);
  const sad=ball(.24,dark,0,-1.95,-.2,bike);sad.scale.set(1,.35,1.3);
  const guard=mesh(new THREE.TorusGeometry(.63,.045,8,30,Math.PI*.9),yellow,0,-2.6,-.85,bike);guard.rotation.y=Math.PI/2;guard.rotation.z=0;
  const rr=mesh(new THREE.CylinderGeometry(.075,.075,.03,20),mat('#e0201c',{emissive:'#7a0c08',roughness:.2}),0,-2.02,-1.13,bike);rr.rotation.x=Math.PI/2;
  tube([V(0,-1.97,-.28),V(0,-2.02,-.7),V(0,-2.02,-1.13)],.022,silver,bike,8);
  const ring=mesh(new THREE.TorusGeometry(.13,.016,6,28),silver,.09,-2.62,.12,bike);ring.rotation.y=Math.PI/2;
  for(const y of[.13,-.13])tube([V(.09,-2.62+y,.12),V(.09,-2.6+y*.4,-.85)],.012,dark,bike,2);
  const ff=mesh(new THREE.TorusGeometry(.63,.045,8,30,Math.PI*.6),yellow,0,-2.6,1.28,steer);ff.rotation.y=Math.PI/2;ff.rotation.x=-.5;
  for(const s of[-1,1]){const c=ball(.05,silver,s*.09,-2.02,-.24,bike);c.scale.y=1.8}
  const cranks=[-1,1].map(s=>({s,arm:limb(.025,silver,bike),ped:mesh(new THREE.BoxGeometry(.28,.05,.17),dark,0,0,0,bike)}));
  let ang=0;
  root.pedal=d=>{ang+=d;wheels.forEach(w=>w.rotation.x=ang*1.6);cranks.forEach((c,i)=>{const a=ang+(i?Math.PI:0),x=c.s*.37,y=-2.62-Math.cos(a)*.21,z=.12+Math.sin(a)*.21;c.arm(V(c.s*.12,-2.62,.12),V(c.s*.14,y,z));c.ped.position.set(x,y,z);legs[i](V(c.s*.36,-1.78,.18),V(x*1,y+.2,z+.06))});
    body.position.y=Math.abs(Math.sin(ang))*.018};
  root.pedal(.7);root.head=head;root.steer=steer;root.body=body;
  root.mouth=l=>face.material=faces[l];root.vee=b=>{vee.visible=b;grip.visible=!b};
  const S=.5;root.scale.setScalar(S);const outer=new THREE.Group();root.position.y=3.2*S;outer.add(root,blob(.75,1.25));outer.m=root;return outer}

// 행인: 원점은 발바닥. 세 사람이 서로 다르게 생김
const FLOWER=()=>{const t=canvasTex(256,256,(g)=>{g.fillStyle='#ef8fa3';g.fillRect(0,0,256,256);for(let i=0;i<26;i++){const x=(i*97)%256,y=(i*61)%256;g.fillStyle=i%2?'#fff3e0':'#ffd15c';for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.257)*8,y+Math.sin(k*1.257)*8,6,0,7);g.fill()}g.fillStyle='#d8506a';g.beginPath();g.arc(x,y,5,0,7);g.fill()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,1.4);return t};
function curls(p,m,pts,r){const o=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),m,pts.length),D=new THREE.Object3D();pts.forEach((q,i)=>{D.position.copy(q);D.scale.setScalar(r*(.85+(i*37%10)/33));D.updateMatrix();o.setMatrixAt(i,D.matrix)});o.castShadow=true;o.receiveShadow=true;p.add(o)}
const LEOPARD=()=>{const t=canvasTex(256,256,g=>{g.fillStyle='#d9a55c';g.fillRect(0,0,256,256);for(let i=0;i<60;i++){const x=(i*83)%256,y=(i*47+i*i)%256;g.strokeStyle='#3a2110';g.lineWidth=5;g.beginPath();g.arc(x,y,9,i,i+4.4);g.stroke();g.fillStyle='#a86f2e';g.beginPath();g.arc(x,y,5,0,7);g.fill()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,2);return t};
const DOTS=(a,b,n,rx,ry)=>{const t=canvasTex(128,128,g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;for(const[x,y]of[[32,32],[96,96]]){g.beginPath();g.arc(x,y,n,0,7);g.fill()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t};
const STRIPE=(a,b,ry)=>{const t=canvasTex(32,128,g=>{g.fillStyle=a;g.fillRect(0,0,32,128);g.fillStyle=b;g.fillRect(0,0,32,52)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,ry);return t};
// 0 꽃무늬 파마 어머니, 1 등산 모자 어머니, 2 학생, 3 멋쟁이 어머니, 4 시장 어머니, 5 쪽머리 할머니
const LOOK=[{b:[1.04,1,1.04],h:[1,1]},{b:[1,.96,1],h:[1.05,.95]},{b:[.96,1,.96],h:[1,1]},{b:[.86,1.1,.86],h:[1.02,1.02]},{b:[1.22,.97,1.2],h:[.95,1.02]},{b:[1,.86,1],h:[.98,1]}];
function makeNpc(id){
  const o=new THREE.Group(),r=new THREE.Group();o.add(r,blob(.6,.55));r.scale.set(.52*LOOK[id].b[0],.52*LOOK[id].b[1],.52*LOOK[id].b[2]);const girl=id===2,lk=LOOK[id],DS={side:THREE.DoubleSide};
  const knit=noiseTex(256,80,170,5,4),topM=[soft('#ffffff',{map:FLOWER(),bumpMap:knit,bumpScale:.004,...DS}),soft('#8f7ad0',{bumpMap:knit,bumpScale:.004,...DS}),soft('#33447c',{bumpMap:knit,bumpScale:.003,...DS}),
    soft('#d8b98c',{bumpMap:knit,bumpScale:.003,...DS}),soft('#ffffff',{map:STRIPE('#f7f3ea','#2f4a86',7),...DS}),soft('#f3e9f4',{bumpMap:knit,bumpScale:.004,...DS})][id],slv=id===4?soft('#ffffff',{map:STRIPE('#f7f3ea','#2f4a86',4),...DS}):topM;
  const head=new THREE.Group();head.position.y=2.42;head.scale.set(.8*lk.h[0]/lk.b[0],.8*lk.h[1]/lk.b[1],.8/lk.b[2]);r.add(head);mesh(headGeo,skin,0,0,0,head);
  const faces=faceMats([{lash:1,lip:'#b3262e',brow:.034},{lip:'#a8323a',brow:.036,mole:1,lid:1},{lash:1},{lash:1,lid:1,lip:'#d0102c',shadow:'rgba(150,90,190,.55)',brow:.02},{smile:1,lip:'#8c2a1e',brow:.05},{smile:1,wrinkle:1,lip:'#9a4a40',brow:.02}][id]),face=mesh(faceGeo,faces[0],0,0,0,head);face.castShadow=false;
  for(const s of[-1,1]){const e=ball(.13,skin,s*.98,-.12,-.02,head);e.scale.set(.6,1.1,.9);if(!girl)ball(.045,mat('#f7f1e4',{roughness:.2}),s*1.02,-.29,.03,head)}
  const hc=['#3a2822','#5d5552','#2a2029','#7c2d22','#241c1a','#c9c7c6'][id],hm=soft(hc,{roughness:.8,...DS},.5);
  const flat=(line,th)=>mesh(hairGeo(line,th),hm,0,0,0,head);
  if(id===0){flat([[0,.56],[45,.48],[70,.25],[95,-.1],[120,-.35],[180,-.5]],.06);const L=[[0,.56],[45,.48],[70,.25],[95,-.1],[120,-.35],[180,-.5]],P=[];
    for(let i=0;i<230;i++){const t=(i+.5)/230,y=1-2*t,ph=i*2.39996,a=((ph*180/Math.PI+180)%360+360)%360-180,q=surf(ph,Math.acos(y),1.075);if(q.y>interp(L,Math.abs(a))-.02)P.push(q)}curls(head,hm,P,.125)}
  if(id===1){const L=[[0,.6],[45,.5],[65,.15],[85,-.3],[180,-.55]];flat(L,.07);const P=[];for(let i=0;i<70;i++){const a=62+(i%14)*18.2,q=surf(a*rad,thAt(-.34-(i/14|0)*.06+(i%3)*.05),1.08);P.push(q)}curls(head,hm,P,.12);
    // 챙 모자
    const cap=soft('#f4c542',{...DS});mesh(hairGeo([[0,.47],[60,.42],[180,.2]],.1),cap,0,0,0,head);const b=mesh(grid(40,8,(u,v)=>{const a=(u*2-1)*80*rad,q=surf(a,thAt(.44),1.1),k=v*.55*Math.cos(a*.95);return V(q.x*(1+k*.35),q.y-.3*k*k,q.z+k)}),cap,0,0,0,head);b.castShadow=true;ball(.06,cap,0,.98,0,head)}
  if(id===3){// 와인색 단발, 머리에 얹은 선글라스, 금귀걸이
    const ln=[[0,.6],[14,.62],[34,.44],[50,.2],[60,-.35],[90,-.6],[180,-.66]];flat(ln,.1);
    for(const s of[-1,1])tube([surf(s*8*rad,thAt(.74),1.09),surf(s*34*rad,thAt(.52),1.12),surf(s*56*rad,thAt(.12),1.12),surf(s*62*rad,thAt(-.36),1.12),surf(s*52*rad,thAt(-.5),1.1)],.1,hm,head,24);
    const gl=mat('#1b1420',{roughness:.08}),fr=mat('#c79a3c',{roughness:.2,metalness:.4});SHINY.push(gl,fr);
    for(const s of[-1,1]){const q=surf(s*24*rad,thAt(.66),1.15),l=ball(.2,gl,q.x,q.y,q.z,head);l.scale.set(1.1,.85,.35);l.rotation.set(-.75,s*.35,0);const e=mesh(new THREE.TorusGeometry(.085,.018,8,24),fr,s*1.03,-.36,.05,head);e.rotation.y=.5*s}
    tube([surf(-9*rad,thAt(.67),1.19),surf(0,thAt(.69),1.2),surf(9*rad,thAt(.67),1.19)],.022,fr,head,6)}
  if(id===4){// 물방울 두건
    flat([[0,.52],[40,.44],[64,.15],[85,-.2],[180,-.4]],.03);const sc=soft('#ffffff',{map:DOTS('#d93a3a','#fff4e0',12,16,6),...DS});mesh(hairGeo([[0,.62],[40,.55],[66,.24],[88,-.12],[125,-.42],[180,-.52]],.085),sc,0,0,0,head);
    ball(.12,sc,0,-.42,-.98,head);for(const s of[-1,1]){const k=mesh(new THREE.ConeGeometry(.15,.42,16),sc,s*.17,-.58,-1.02,head);k.rotation.z=s*.5;k.scale.z=.4}
    for(let i=-2;i<=2;i++){const a=i*11*rad;ball(.085,hm,...surf(a,thAt(.57),1.03).toArray(),head)}}
  if(id===5){// 은발 쪽머리, 비녀, 동그란 안경
    flat([[0,.62],[6,.68],[30,.5],[55,.3],[75,-.02],[95,-.3],[180,-.52]],.045);const bun=ball(.27,hm,0,-.12,-1.02,head);bun.scale.set(1.15,.95,.8);const pin=mesh(new THREE.CylinderGeometry(.03,.03,.95,12),mat('#4fae8c',{roughness:.2}),0,-.1,-1.08,head);pin.rotation.z=1.45;ball(.065,mat('#e2574c',{roughness:.2}),.48,-.05,-1.08,head);
    const fr=mat('#caa04a',{roughness:.2,metalness:.4});SHINY.push(fr);for(const s of[-1,1]){const g=mesh(new THREE.TorusGeometry(.215,.018,10,40),fr,s*.42,-.1,surf(27*rad,thAt(-.1)).z+.075,head);g.rotation.y=s*.42;tube([V(s*.61,-.06,surf(42*rad,thAt(-.1)).z+.06),V(s*.9,-.04,.38),V(s*1.02,-.08,0)],.014,fr,head,10)}
    const z=surf(0,thAt(-.1)).z+.055;tube([V(-.21,-.08,z+.01),V(0,-.03,z+.04),V(.21,-.08,z+.01)],.016,fr,head,8)}
  if(girl){flat([[0,.46],[18,.4],[36,.44],[50,.36],[58,-.1],[74,-.42],[88,-.2],[105,-.3],[180,-.62]],.065);
    for(let i=-3;i<=3;i++){const a=i*13*rad,A=surf(a*.6,thAt(.84),1.06),B=surf(a,thAt(.62),1.09),C=surf(a*1.12,thAt(.36+Math.abs(i)*.012),1.035);tube([A,B,C],.085,hm,head,10);ball(.083,hm,C.x,C.y,C.z,head)}
    for(let i=0;i<5;i++)tube([V((i-2)*.05,.3,-.93),V((i-2)*.09,.22,-1.3),V((i-2)*.11,-.3,-1.42),V((i-2)*.05,-.95+Math.abs(i-2)*.09,-1.24)],.1,hm,head,16);
    const sc=mesh(new THREE.TorusGeometry(.13,.06,10,20),soft('#e8434f'),0,.3,-1,head);sc.rotation.x=.3}
  const lathe=(P,m,n=48)=>{const g=new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(p[0],p[1])),n);g.scale(1,1,.8);g.computeVertexNormals();return mesh(g,m,0,0,0,r)};
  const zf=y=>interp([[.55,.56],[.8,.565],[1.2,.53],[1.5,.45],[1.72,.3]],y)*.8;
  lathe([[.5,.56],[.555,.58],[.575,.68],[.565,.85],[.53,1.2],[.5,1.38],[.44,1.52],[.34,1.66],[.25,1.72]],topM);lathe([[.24,1.6],[.22,1.8]],skin);
  if(id<2){
    lathe([[.01,.46],[.5,.47],[.55,.52],[.54,.75]],soft(id?'#4c5870':'#4d3f72'));
    const col=mesh(new THREE.TorusGeometry(.3,.055,10,32),soft(id?'#7a66bb':'#d96f86'),0,1.68,0,r);col.rotation.x=Math.PI/2;col.scale.y=.85;
    tube([V(0,1.6,zf(1.6)+.02),V(0,1.2,zf(1.2)+.012),V(0,.6,zf(.6)+.012)],.018,soft(id?'#7a66bb':'#d96f86'),r,12);
    for(let i=0;i<4;i++)ball(.036,mat('#fff6d8',{roughness:.25}),.06,.76+i*.22,zf(.76+i*.22)+.012,r).scale.z=.5;
    for(const s of[-1,1]){const pk=mesh(new THREE.BoxGeometry(.25,.2,.05),topM,s*.29,.82,.385,r);pk.rotation.y=s*.5}
    if(id===1){const v=soft('#e2607c',{...DS});mesh(grid(80,56,(u,q)=>{const a=(.09+u*.82)*Math.PI*2,y=1.56-q*.98,b=interp([[.55,.6],[.8,.605],[1.2,.57],[1.42,.52],[1.6,.4]],y)+.05*Math.pow(Math.abs(Math.sin(q*Math.PI*5)),.6)*Math.min(1,u*14,(1-u)*14);return V(Math.sin(a)*b,y,Math.cos(a)*b*.8)}),v,0,0,0,r);
      }
  }else if(id===3){// 베이지 코트, 표범 무늬 스카프, 허리띠
    lathe([[.6,.36],[.6,.5],[.56,.7],[.53,.92]],topM);lathe([[.01,.5],[.5,.5]],soft('#3a2a3a'));const sc=soft('#ffffff',{map:LEOPARD(),...DS}),t=mesh(new THREE.TorusGeometry(.3,.11,14,40),sc,0,1.66,.02,r);t.rotation.x=Math.PI/2-.15;t.scale.y=.95;
    const k=mesh(grid(8,16,(u,v)=>V((u-.5)*(.2+v*.1)-.12,1.58-v*.55,interp([[0,.44],[.4,.47],[1,.5]],v)+.02*Math.sin(u*9))),sc,0,0,0,r);k.rotation.z=.06;
    const be=mesh(new THREE.TorusGeometry(.545,.04,10,48),soft('#5b3422'),0,1.02,0,r);be.rotation.x=Math.PI/2;be.scale.set(1,.8,1.6);mesh(new THREE.TorusGeometry(.065,.018,8,20),mat('#d9aa45',{roughness:.2}),0,1.02,.47,r);
    for(const s of[-1,1]){const c=mesh(new THREE.ConeGeometry(.17,.42,3),soft('#c9a877',DS),s*.21,1.42,.36,r);c.rotation.set(-.2,0,s*2.75);c.scale.z=.25}for(let i=0;i<2;i++)for(const s of[-1,1])ball(.035,mat('#4a2c1c',{roughness:.2}),s*.12,.86-i*.2,.455+i*.02,r)
  }else if(id===4){// 노란 앞치마
    lathe([[.01,.42],[.52,.44],[.565,.52],[.55,.8]],soft('#4a5566'));const ap=soft('#f6c733',DS),E=(y)=>interp([[.35,.62],[.55,.615],[.8,.615],[1.2,.58],[1.5,.5]],y);
    mesh(grid(40,24,(u,v)=>{const y=1.42-v*1.02,w=y>1.05?.62:1.25,a=(u*2-1)*w*(y>1.05?1:.95),b=E(y)+.012+.01*Math.sin(a*12)*v;return V(Math.sin(a)*b,y,Math.cos(a)*b*.8)}),ap,0,0,0,r);
    mesh(grid(20,8,(u,v)=>{const y=.86-v*.24,a=(u*2-1)*.42,b=E(y)+.035;return V(Math.sin(a)*b,y,Math.cos(a)*b*.8)}),soft('#e3a91e',DS),0,0,0,r);
    for(const s of[-1,1])tube([V(s*.26,1.4,.36),V(s*.28,1.6,.22),V(s*.22,1.72,0)],.032,ap,r,12);const be=mesh(new THREE.TorusGeometry(.585,.03,8,44),ap,0,1.04,0,r);be.rotation.x=Math.PI/2;be.scale.y=.8
  }else if(id===5){// 누빔 조끼와 꽃무늬 몸뻬
    const v=soft('#a65f9e',DS);mesh(grid(90,60,(u,q)=>{const a=(.06+u*.88)*Math.PI*2,y=1.6-q*.98,b=interp([[.55,.625],[.8,.625],[1.2,.585],[1.42,.53],[1.6,.4]],y)+.03*Math.sqrt(Math.abs(Math.sin(q*Math.PI*6)*Math.sin(u*Math.PI*14)));return V(Math.sin(a)*b,y,Math.cos(a)*b*.8)}),v,0,0,0,r);
    for(const s of[-1,1])tube([V(s*.11,1.58,.36),V(s*.19,1.2,.475),V(s*.21,.65,.5)],.035,soft('#f2d7a0'),r,16);const fl=soft('#ffffff',{map:FLOWER(),color:'#ffffff',...DS});fl.color.set('#b9a4ff');lathe([[.01,.4],[.5,.42],[.6,.54],[.57,.75]],fl);o.fl=fl
  }else{
    // 교복: 흰 깃, 리본, 주름치마, 가방
    const wh=soft('#fbfaf5',DS);for(const s of[-1,1]){const c=mesh(new THREE.ConeGeometry(.17,.3,3),wh,s*.13,1.6,.33,r);c.rotation.set(-.35,0,s*2.5);c.scale.z=.35}
    const rb=soft('#d8323f');for(const s of[-1,1]){const c=mesh(new THREE.ConeGeometry(.09,.2,16),rb,s*.1,1.47,.42,r);c.rotation.z=s*Math.PI/2;c.scale.z=.6}ball(.05,rb,0,1.47,.44,r);
    for(let i=0;i<3;i++)ball(.03,mat('#e8c25a',{roughness:.25}),.07,.75+i*.2,zf(.75+i*.2)+.01,r);
    mesh(new THREE.BoxGeometry(.13,.15,.02),mat('#e8c25a'),-.24,1.28,.385,r).rotation.y=-.45;
    mesh(grid(120,8,(u,v)=>{const a=u*Math.PI*2,q=.5+v*.17+.022*v*Math.sin(a*20);return V(Math.sin(a)*q,.86-v*.46,Math.cos(a)*q*.84)}),soft('#5b6791',DS),0,0,0,r);
    const bg=soft('#f0a92c'),bag=mesh(headGeo,bg,0,1.12,-.55,r);bag.scale.set(.37,.46,.25);const bp=mesh(headGeo,soft('#dc9420'),0,.98,-.72,r);bp.scale.set(.27,.23,.14);
    for(const s of[-1,1])tube([V(s*.27,1.62,-.25),V(s*.3,1.62,.12),V(s*.32,1.35,.38),V(s*.36,.95,.36),V(s*.4,.85,0)],.04,bg,r,20);
  }
  const shoe=[soft('#c8465f'),soft('#6d5a92'),soft('#f6f6f4'),soft('#c01f2e',{roughness:.3}),soft('#2f8f5b',{roughness:.35}),soft('#fdfdf8',{roughness:.4})][id],sole=mat('#e9e2d6');
  const legs=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*.22,.55,0);r.add(g);mesh(new THREE.CylinderGeometry(.125,.115,.46,18),girl?skin:id===5?o.fl:soft(['#4d3f72','#4c5870',0,'#4a3340','#2f8f5b'][id],{roughness:.5}),0,-.18,0,g);if(id===5)ball(.19,o.fl,0,-.1,0,g).scale.y=1.2;if(id===4)mesh(new THREE.CylinderGeometry(.15,.13,.3,18),shoe,0,-.3,0,g);
    if(girl)mesh(new THREE.CylinderGeometry(.128,.128,.16,18),soft('#ffffff'),0,-.34,0,g);const f=ball(.16,shoe,0,-.43,.07,g);f.scale.set(.92,.68,1.45);const so=mesh(new THREE.CylinderGeometry(.155,.155,.05,20),sole,0,-.52,.07,g);so.scale.z=1.45;return g});
  const arms=[-1,1].map(s=>{const g=new THREE.Group();g.rotation.order='YXZ';g.position.set(s*.45,1.45,.02);r.add(g);mesh(new THREE.CylinderGeometry(.135,.165,.5,20),slv,0,-.23,0,g);ball(.14,slv,0,.01,0,g);const cf=mesh(new THREE.TorusGeometry(.15,.028,8,24),girl?soft('#fbfaf5'):id===4?soft('#f27d9b'):slv,0,-.48,0,g);const hand=id===4?soft('#f27d9b',{roughness:.35}):skin;cf.rotation.x=Math.PI/2;
    mesh(new THREE.CylinderGeometry(.095,.09,.3,16),hand,0,-.58,0,g);const h=ball(.115,hand,0,-.77,0,g);h.scale.set(.85,1.05,1);
    for(let k=0;k<3;k++)tube([V(-.02,-.82,(k-1)*.062),V(.0,-.9,(k-1)*.062),V(s*-.05,-.92,(k-1)*.062)],.034,hand,g,5);tube([V(0,-.72,.09),V(0,-.8,.14)],.034,hand,g,3);
    const fi=mesh(new THREE.CylinderGeometry(.036,.04,.24,10),hand,0,-.96,.03,g);ball(.036,hand,0,-.12,0,fi);fi.visible=false;g.fi=fi;g.rest=s*.2;g.rotation.z=g.rest;return g});
  if(id===0){// 장바구니와 대파
    const b=new THREE.Group();b.position.set(0,-1.2,0);arms[0].add(b);const w=mesh(new THREE.CylinderGeometry(.27,.21,.42,20,1,true),soft('#3f9a63',DS),0,-.12,0,b);mesh(new THREE.CylinderGeometry(.21,.21,.02,20),soft('#3f9a63'),0,-.32,0,b);tube([V(0,.08,-.24),V(0,.38,-.08),V(0,.38,.08),V(0,.08,.24)],.02,dark,b);
    for(let i=0;i<4;i++){tube([V(-.05+i*.04,-.1,.05),V(-.08+i*.05,.25,.12),V(-.12+i*.07,.5,.2)],.025,soft(i%2?'#4da341':'#78bf4d'),b,6)}for(let i=0;i<3;i++)ball(.09,soft('#f08a2a'),(i-1)*.1,.08,-.09,b)}
  if(id===1){const b=mesh(headGeo,soft('#b5533d'),0,-1.18,0,arms[0]);b.scale.set(.13,.2,.25);tube([V(0,-1.05,-.17),V(0,-.85,0),V(0,-1.05,.17)],.018,dark,arms[0])}
  if(id===3){const b=new THREE.Group();b.position.set(0,-1.16,0);arms[0].add(b);const m=soft('#b3202c',{roughness:.35});const g=mesh(headGeo,m,0,-.1,0,b);g.scale.set(.14,.22,.3);mesh(headGeo,mat('#e0b04c',{roughness:.2}),-.12,-.02,0,b).scale.set(.04,.05,.05);tube([V(0,.02,-.17),V(0,.3,-.1),V(0,.3,.1),V(0,.02,.17)],.022,m,b,14)}
  if(id===4){const b=new THREE.Group();b.position.set(0,-.84,.05);arms[0].add(b);for(let i=0;i<7;i++){const a=i*.9,x=Math.cos(a)*.06,z=Math.sin(a)*.06;tube([V(x*.6,.18,z*.6),V(x,-.1,z)],.028,soft('#f4f3e6'),b,4);tube([V(x,-.1,z),V(x*2,-.4,z*2),V(x*3.6,-.66,z*3.4)],.03,soft(i%2?'#3f9a3d':'#6cb84a'),b,8)}const t=mesh(new THREE.TorusGeometry(.085,.02,8,18),soft('#e23b3b'),0,-.08,0,b);t.rotation.x=1.57}
  if(id===5){const w=soft('#8a5a34',{roughness:.45});tube([V(0,-.68,.0),V(0,-.64,.14),V(0,-.78,.2),V(0,-1.0,.2),V(0,-1.6,.2)],.035,w,arms[0],20)}
  const q=canvasTex(128,128,g=>{g.fillStyle='#fff';g.beginPath();g.arc(64,56,54,0,7);g.fill();g.fillStyle='#ffc91f';g.beginPath();g.arc(64,56,46,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(44,102);g.lineTo(84,102);g.lineTo(64,126);g.fill();g.fillStyle='#3a2410';g.font='900 76px sans-serif';g.textAlign='center';g.fillText('?',64,83)});
  const mark=new THREE.Sprite(new THREE.SpriteMaterial({map:q}));mark.position.y=2.45*Math.max(1,lk.b[1]);mark.scale.setScalar(.75);o.add(mark);o.mark=mark;o.head=head;
  o.mouth=l=>face.material=faces[l];
  o.walk=t=>{const s=Math.sin(t*6)*.42;legs[0].rotation.x=s;legs[1].rotation.x=-s;arms[0].rotation.x=-s*.5;arms[1].rotation.x=s;r.position.y=Math.abs(Math.cos(t*6))*.025;head.rotation.z=Math.sin(t*6)*.03};
  o.stand=()=>{r.position.y=0;legs.forEach(l=>l.rotation.x=0);arms.forEach(a=>{a.rotation.set(0,0,a.rest);a.fi.visible=false})};
  // 월드 방향 (dx,dz)을 가리킨다. 짐 없는 오른팔을 우선 사용
  o.point=(dx,dz,k)=>{const rel=Math.atan2(dx,dz)-o.rotation.y,a=arms[girl&&Math.sin(rel)<0?0:1];a.fi.visible=true;a.rotation.set(-Math.PI/2*k*1.03,Math.atan2(Math.sin(rel),Math.cos(rel)),a.rest*(1-k))};
  return o}
