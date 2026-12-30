{
const $=i=>document.getElementById(i),PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k;
// --- 원본 영상의 자막: [시작 초, 글, 말하는 이] h=비감, n=행인, x=???
const CUES=[[0,'어머니','h'],[.4,'상동호수공원 어디로 가요?','h'],[1.75,'이쪽 방향에','n'],[2.5,'이쪽 방향이라고?','h'],[3.35,'오케이','h'],[3.75,'감사드리고','h'],[4.42,'자 출발','h'],[5,'달','h'],[5.2,'달달','h'],[5.4,'달달달','h'],[5.6,'달달달달','h'],[5.8,'달달달달달','h'],[6,'달달달달달달달','h'],[6.2,'달달달달달달달달','h'],
[7.2,'어머니 안녕하세요','h'],[8,'비감입니다','h'],[8.5,'혹시 그','h'],[9.15,'상동호수공원','h'],[9.95,'어디로 가는지 아세요?','h'],[10.8,'이로 쭉 가시다','n'],[11.55,'또 여쭤봐야 돼요','n'],[12.35,'왜 그러냐면','n'],[12.75,'지금 여기서\n가리켜드려도','n'],[13.9,'쫌 멀어서','n'],[14.5,'쫌 멀어요?','h'],[15.15,'많이 멀어요?','h'],[15.7,'계속 직진하시다가','n'],[16.95,'한번 더 여쭤보세요','n'],[18.1,'하 알겠습니다','h'],[18.85,'고맙습니다\n비감이었습니다','h'],[19.95,'??? : 넌 망한거야','x'],
[21.32,'저 안녕하세요','h'],[22,'길 좀','h'],[22.5,'물을게요','h'],[23.1,'상동호수공원','h'],[23.9,'어디로 가는지 아세요?','h'],[24.6,'어','n'],[24.95,'일단 쭉 가시고','n'],[26.6,'네','h'],[26.95,'다음에 또\n물어보시는게 나아요','n'],[27.95,'아 그래요?','h'],[28.5,'왤케 미인이세요?','h'],[29.35,'예?','n'],[29.55,'예','h'],[29.9,'몇학년이에요?','h'],[30.55,'고3이에요?','h'],[30.95,'공부 열심히 하세요','h'],
[31.87,'와 누구 닮았냐면','h'],[33.1,'이연희랑\n똑같이 생겼어','h'],[34.35,'와 미쳤네','h'],[34.97,'바람을 느끼고\n가본다','h'],[37.35,'어젯밤을 위해서','h'],[39.27,'달','h'],[39.5,'달달달','h'],[39.75,'달달달달','h'],[40,'달달달달달','h'],[40.2,'달달달달달달','h'],[40.4,'달달달달달달달달','h'],[41.52,'인직이 재밌떠요','h'],[42.5,'인직이 이거\n너무 재미떠요','h']];
const CLIP={ask0:[0,4.42],go:[4.42,7.18],ask1:[7.2,19.93],doom:[19.95,21.3],ask2:[21.32,31.87],wow:[31.87,34.95],sing:[34.95,39.25],dal:[39.27,41.52],fin:[41.52,43.93],re1:[7.2,11.5],re2:[21.32,26.3]};
// --- 음성
let ac,buf,gain,muted=false,cur=null,gestured=false;
const bytes=Uint8Array.from(atob(VOICE.split(',')[1]),c=>c.charCodeAt(0));
function audioOn(){if(!ac){try{ac=new(window.AudioContext||webkitAudioContext)();gain=ac.createGain();gain.connect(ac.destination);ac.decodeAudioData(bytes.buffer.slice(0),b=>{buf=b;startLoops()},()=>{})}catch(e){}}if(ac&&ac.state!=='running')ac.resume().catch(()=>{})}
// --- 배경음: 달리는 내내 이어지는 '달달달'(원본 음성)과 직접 만든 음악
const DAL=[[5.44,6.87],[39.57,41.24]],DALT=DAL.reduce((t,d)=>t+d[1]-d[0],0);let dalG,bgmG,dal0=0,dalOn=0;
function dalBuffer(){const sr=buf.sampleRate,src=buf.getChannelData(0),n=Math.round(DALT*sr),o=ac.createBuffer(1,n,sr),d=o.getChannelData(0),x=Math.round(.02*sr);let w=0;
  for(const[a,b]of DAL){const A=Math.round(a*sr),L=Math.round((b-a)*sr);for(let i=-x;i<L+x;i++){const g=i<x?(i+x)/(2*x):i>L-x?(L+x-i)/(2*x):1;d[(w+i+n)%n]+=(src[A+i]||0)*Math.min(1,Math.max(0,g))}w+=L}return o}
function bgmBuffer(){const sr=22050,beat=60/118,bars=16,n=Math.round(bars*4*beat*sr),o=ac.createBuffer(1,n,sr),d=o.getChannelData(0),hz=m=>440*Math.pow(2,(m-69)/12);
  const note=(t,m,len,v,k)=>{const s=Math.round(t*beat*sr),L=Math.round(len*sr),w=2*Math.PI*hz(m)/sr;for(let i=0;i<L;i++){const e=Math.min(1,i/90)*Math.pow(1-i/L,1.2),p=w*i;let y;if(k==='uke')y=(Math.sin(p)+.5*Math.sin(2*p)*Math.exp(-i/2500)+.28*Math.sin(3*p)*Math.exp(-i/1200))*Math.exp(-i/4200);else if(k==='bell')y=(Math.sin(p)+.35*Math.sin(4*p)*Math.exp(-i/1500))*Math.exp(-i/6000);else if(k==='bass')y=Math.sin(p)+.25*Math.sin(2*p);else y=(Math.sin(p+.12*Math.sin(2*Math.PI*5.5*i/sr))+.12*Math.sin(2*p));d[(s+i)%n]+=y*e*v}};
  const hit=(t,len,v,lp)=>{const s=Math.round(t*beat*sr),L=Math.round(len*sr);let q=0;for(let i=0;i<L;i++){const r=Math.random()*2-1;q+=lp*(r-q);d[(s+i)%n]+=(lp<1?q*2:r)*Math.pow(1-i/L,3)*v}};
  const CH={C:[60,64,67,72],Am:[57,64,69,72],F:[57,60,65,69],G:[59,62,67,71],Em:[59,64,67,71],Dm:[57,62,65,69]},BS={C:36,Am:45,F:41,G:43,Em:40,Dm:38},PR=['C','Am','F','G','C','Em','F','G','F','G','Em','Am','Dm','G','C','G'];
  PR.forEach((c,b)=>{const t=b*4;[0,2].forEach(k=>note(t+k,BS[c]+(k&&b%2?7:0),.42,.2,'bass'));[.5,1,1.5,2.5,3,3.5].forEach((k,i)=>CH[c].forEach((m,j)=>note(t+k+j*.018,m,.5,i%3===1?.075:.05,'uke')));for(let k=0;k<8;k++)hit(t+k/2,.05,k%2?.035:.018,1);hit(t+1,.12,.09,.5);hit(t+3,.12,.09,.5)});
  const ML=[[0,76],[.5,79],[1,84],[2,83],[2.5,81],[3,79],[4,76],[5,81],[6,79],[7,76],[8,77],[8.5,81],[9,84],[10,81],[11,77],[12,79],[13,83],[14,86],[16,88],[16.5,86],[17,84],[18,79],[19,84],[20,83],[21,79],[22,76],[24,77],[25,81],[26,84],[27,81],[28,83],[28.5,84],[29,86],[30,79],[32,81],[33,84],[34,89],[35,84],[36,83],[37,86],[38,91],[39,86],[40,88],[41,83],[42,79],[43,83],[44,84],[45,81],[46,76],[48,77],[48.5,81],[49,86],[50,84],[51,81],[52,83],[53,79],[54,86],[56,84],[57,79],[58,76],[59,79],[60,84],[62,79],[63,83]];
  ML.forEach(([t,m])=>{note(t,m,.7,.085,'bell');note(t,m-12,.34,.05,'whi')});return o}
function startLoops(){const go=(b,g)=>{const q=ac.createBufferSource();q.buffer=b;q.loop=true;q.connect(g);g.gain.value=0;g.connect(gain);q.start();return ac.currentTime};dalG=ac.createGain();bgmG=ac.createGain();dal0=go(dalBuffer(),dalG);go(bgmBuffer(),bgmG)}
function mixTick(){const moving=G.mode==='ride'&&Math.abs(G.v)>.8;dalOn=moving&&!cur?1:0;if(!dalG)return;const t=ac.currentTime;dalG.gain.setTargetAtTime(dalOn?.62:0,t,cur?.015:.07);bgmG.gain.setTargetAtTime(G.mode==='title'?0:cur&&cur.name!=='dal'?.22:.5,t,.15)}
// 지금 들리는 '달' 위치의 음량으로 입을 움직임
function dalMouth(){let p=((dalG?ac.currentTime-dal0:G.t)%DALT+DALT)%DALT;for(const[a,b]of DAL){if(p<b-a){const e=ENV[Math.floor((a+p)*30)]||0;return e<22?1:e<55?2:3}p-=b-a}return 1}
function stopVoice(){if(cur){try{cur.src&&cur.src.stop()}catch(e){}cur=null;$('cap').textContent=''}}
function say(name,end){stopVoice();const[a,b]=CLIP[name],c={a,b,t:0,end,name};
  if(ac&&buf&&ac.state==='running'){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;s.connect(g);g.connect(gain);const t=ac.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.015);g.gain.setValueAtTime(1,t+b-a-.03);g.gain.linearRampToValueAtTime(0,t+b-a);s.start(t,a,b-a);c.src=s;c.t0=t}
  cur=c}
function voiceTick(dt){if(!cur)return{who:'',lv:0};const c=cur;c.t=c.src?ac.currentTime-c.t0:c.t+dt;const T=c.a+c.t;
  if(c.t>=c.b-c.a){stopVoice();c.end&&c.end();return{who:'',lv:0}}
  let q=null;for(const k of CUES)if(k[0]<=T+.02&&k[0]<c.b-.03)q=k;$('cap').textContent=q[1];$('cap').className=q[2];const e=ENV[Math.floor(T*30)]||0;
  return{who:q[2],lv:e<14?0:e<34?1:e<62?2:3}}
function beep(f,d,type='sine',v=.12){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(type!=='sine')o.frequency.exponentialRampToValueAtTime(f*.4,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(gain);o.start(t);o.stop(t+d)}
const ring=()=>{[0,130].forEach(d=>setTimeout(()=>{beep(2093,.5);beep(2790,.4,'sine',.06)},d))};
// --- 화면
let R;try{R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true})}catch(e){$('start').textContent='이 기기에서는 3D를 열 수 없어요';throw e}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=false;
const scene=new THREE.Scene();scene.background=new THREE.Color('#cbe7f6').convertSRGBToLinear();scene.fog=new THREE.Fog('#cbe7f6',70,250);scene.fog.color.convertSRGBToLinear();
// 하늘: 미리 그린 그림을 둥근 천장에 입히고 천천히 돌림
const sky=(()=>{const t=new THREE.TextureLoader().load(SKY);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const o=new THREE.Mesh(grid(64,28,(u,v)=>{const a=u*PI*2,e=(90-98*v)*PI/180;return V(Math.sin(a)*Math.cos(e)*300,Math.sin(e)*300,Math.cos(a)*Math.cos(e)*300)}),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,fog:false,depthWrite:false,toneMapped:false}));const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));o.renderOrder=-10;o.frustumCulled=false;scene.add(o);
  // 멀리 나는 새들
  const m=new THREE.MeshBasicMaterial({color:'#3b4656',side:THREE.DoubleSide,fog:false}),birds=[];for(let i=0;i<9;i++){const b=new THREE.Group(),w=[-1,1].map(s=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.35,0,0,.35,s*1.7,0,.25],3));const q=new THREE.Mesh(g,m);b.add(q);return q});b.w=w;scene.add(b);birds.push(b)}
  o.tick=()=>{o.position.set(G.x,0,G.z);o.rotation.y=2.2+G.t*.0035;birds.forEach((b,i)=>{const t=G.t*.055+(i<6?0:2.4),a=t+(i%6)*.028,r=62+(i%3)*4;b.position.set(G.x+Math.sin(a)*r,33+(i%4)*1.6+Math.sin(G.t*.6+i)*1.2,G.z-20+Math.cos(a)*r);b.rotation.y=a+PI/2+PI;const f=Math.sin(G.t*7+i*1.7)*.55;b.w[0].rotation.z=-f;b.w[1].rotation.z=f})};return o})();
scene.add(new THREE.HemisphereLight('#ffffff','#dcc6b2',.7));const sun=new THREE.DirectionalLight('#fff3df',.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:110});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
// 햇빛 방향은 고정. 그림자 중심을 그림자 픽셀 단위로만 옮겨 벽 그림자가 떨리지 않게 함
const SUN=(()=>{const z=V(-9,26,7).normalize(),x=V(0,1,0).cross(z).normalize();return{x,y:z.clone().cross(x),z}})(),TEX=52/2048;let tick=0;
const cam=new THREE.PerspectiveCamera(55,1,.35,480),pcam=new THREE.PerspectiveCamera(43,9/14,.8,400),look=V(0,1,0);
const hero=makeHero(),M=hero.m;scene.add(hero);
// 하늘빛 반사용 환경
const env=(()=>{const p=new THREE.PMREMGenerator(R),s=new THREE.Scene(),b=new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:canvasTex(8,256,g=>{const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#3f93d8');q.addColorStop(.44,'#e6f4fb');q.addColorStop(.5,'#fff6e2');q.addColorStop(.54,'#8b8272');q.addColorStop(1,'#5f584e');g.fillStyle=q;g.fillRect(0,0,8,256)})}));s.add(b);for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(7,12,8),new THREE.MeshBasicMaterial({color:'#ffffff'}));c.position.set(Math.cos(i)*36,14+i%3*7,Math.sin(i)*36);c.scale.y=.35;s.add(c)}return p.fromScene(s,.02).texture})();
const pipRT=new (R.capabilities.isWebGL2?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget)(300,466,{encoding:THREE.sRGBEncoding}),pipScene=new THREE.Scene(),pipCam=new THREE.OrthographicCamera(-1,1,1,-1,0,2);pipCam.position.z=1;pipScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:pipRT.texture,toneMapped:false})));let pipReady=false;
let world,npcs=[],arrow;
arrow=(()=>{const s=new THREE.Shape();[[-.5,0],[-.5,2],[-1.2,2],[0,3.6],[1.2,2],[.5,2],[.5,0]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:.4,bevelSize:.08,bevelThickness:.08,bevelSegments:2});g.rotateX(-PI/2);const m=mesh(g,mat('#ffc91f',{emissive:'#a86d00',emissiveIntensity:.5}));const o=new THREE.Group();o.add(m);o.visible=false;o.scale.setScalar(.8);scene.add(o);return o})();
let W=1,H=1,pip=[0,0,1,1];
function size(){W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;const w=clamp(W*.2,104,170),h=w*14/9;pip=[W-w-12,12,w,h];const s=$('pip').style;s.left=pip[0]-4+'px';s.top='8px';s.width=w+8+'px';s.height=h+8+'px';$('tip').style.top=W>860?'14px':h+28+'px'}
addEventListener('resize',size);size();
// --- 상태
const G={mode:'title',x:0,z:0,yaw:0,v:0,seg:0,asked:false,time:0,wrong:0,asks:0,bumps:0,boost:0,fuel:1,t:0,lock:0};
const NAMES={'-1':'왼쪽',0:'직진',1:'오른쪽'},fwd=y=>[-Math.sin(y),-Math.cos(y)];
let tipT=0;const tip=(s,d=4)=>{$('tip').textContent=s;$('tip').hidden=false;tipT=d};
const people={};let lastMoms=[];
function build(){
  if(world){scene.remove(world.group);world.group.traverse(o=>{if(o.geometry&&o.geometry!==headGeo)o.geometry.dispose();const m=o.material;if(m&&m!==dark&&m!==silver){['map','bumpMap'].forEach(k=>m[k]&&m[k].dispose());m.dispose()}if(o.isInstancedMesh)o.dispose()})}
  world=makeWorld();scene.add(world.group);world.group.userData.shiny.concat(SHINY).forEach(m=>{m.envMap=env;m.needsUpdate=true});
  // 어머니 다섯 명 중 두 명이 판마다 새로 나옴
  const keep=lastMoms,pool=[0,1,3,4,5].filter(i=>!keep.includes(i)),m1=pool.splice(Math.random()*pool.length|0,1)[0],m2=pool.splice(Math.random()*pool.length|0,1)[0];lastMoms=[m1,m2];
  Object.values(people).forEach(n=>scene.remove(n));npcs=[m1,m2,2].map(i=>{const n=people[i]||(people[i]=makeNpc(i));scene.add(n);return n});SHINY.forEach(m=>{m.envMap=env;m.needsUpdate=true});
  npcs.forEach((n,i)=>{n.seg=world.segs[i];n.a0=NPC_AT;n.lat=(i%2?-1:1)*2.55;n.ph=i*2;n.busy=false;n.stand();n.mark.visible=true});place()}
function place(){npcs.forEach(n=>{if(n.busy)return;const w=.22,c=Math.sin(G.t*w+n.ph)*.6,s=Math.cos(G.t*w+n.ph)>0?1:-1,[x,z]=n.seg.at(n.a0+c*6,n.lat);n.position.set(x,0,z);const d=DIR[n.seg.h];n.rotation.y=Math.atan2(d[0]*s,d[1]*s);n.walk(G.t+n.ph)})}
function setWay(){const s=world.segs[G.seg];$('sec').textContent=SECS[G.seg];$('way').hidden=!(G.asked||G.seg===3);$('way').textContent=G.seg===3?'쭉 가면 호수공원!':'갈림길에서 '+NAMES[s.turn];
  arrow.visible=G.asked&&G.seg<3;if(arrow.visible){arrow.position.set(s.end[0],3.4,s.end[1]);arrow.rotation.y=-(s.h+s.turn)*PI/2}}
function begin(){audioOn();build();Object.assign(G,{mode:'ride',x:0,z:0,yaw:0,v:0,seg:0,asked:false,time:0,wrong:0,asks:0,bumps:0,boost:0,fuel:1});M.vee(false);$('title').hidden=$('end').hidden=true;$('hud').hidden=$('info').hidden=false;$('stick').hidden=$('btns').hidden=false;pipShow(true);setWay();ring();tip('길에 서 있는 사람에게 다가가 길을 물어보세요',6)}
function pipShow(b){$('pip').hidden=!b}
// --- 길 묻기
let near=null,talk=null;
function ask(){if(G.mode!=='ride'||!near)return;const n=near,s=world.segs[G.seg],first=!G.asked;snap=true;G.mode='talk';G.v=0;G.boost=0;stopVoice();ring();
  const f=fwd(G.yaw),L=[f[1],-f[0]];let side=1,p;for(const q of[1,-1]){p=[G.x+L[0]*1.45*q+f[0]*.75,G.z+L[1]*1.45*q+f[1]*.75];if(world.inside(...p,.2)){side=q;break}}
  n.busy=true;n.stand();n.position.set(p[0],0,p[1]);n.rotation.y=Math.atan2(f[0],f[1])-side*.6;n.mark.visible=false;
  world.obst.forEach(o=>{if(o.g)o.g.visible=Math.hypot(o.x-G.x-f[0]*2,o.z-G.z-f[1]*2)>3.5});
  talk={n,s,f,L,side,d:DIR[s.h+s.turn],k:0,first};G.asks++;$('tip').hidden=true;$('skip').hidden=false;$('stick').hidden=$('btns').hidden=true;$('way').hidden=true;pipShow(false);
  setTimeout(()=>{if(talk&&talk.n===n)say(first?'ask'+s.i:['ask0','re1','re2'][s.i],endTalk)},350)}
function endTalk(){if(!talk)return;const{n,s,first}=talk;talk=null;snap=true;stopVoice();n.stand();n.busy=false;n.mark.visible=true;n.mouth(0);world.obst.forEach(o=>{if(o.g)o.g.visible=true});G.asked=true;G.mode='ride';$('skip').hidden=true;$('stick').hidden=$('btns').hidden=false;pipShow(true);setWay();
  tip(`갈림길에서 ${NAMES[s.turn]}! 노란 화살표를 따라가세요`,4);if(first)say(['go','doom','wow'][s.i],s.i===2?()=>say('sing'):null)}
function lost(msg){if(G.mode!=='ride')return;G.mode='lost';G.wrong++;G.boost=0;$('fade').textContent=msg;setTimeout(()=>say('doom'),200);setTimeout(()=>$('fade').classList.add('on'),900);
  setTimeout(()=>{const s=world.segs[G.seg];[G.x,G.z]=s.at(G.asked?LEN-20:NPC_AT-12,0);G.yaw=-s.h*PI/2;G.v=0;snap=true},1500);
  setTimeout(()=>{$('fade').classList.remove('on');G.mode='ride';tip(G.asked?'노란 화살표 쪽으로 가세요':'물음표가 뜬 사람에게 먼저 길을 물어보세요',5)},2000)}
function finish(){G.mode='end';G.yaw+=PI;snap=true;$('info').hidden=true;G.v=0;M.vee(true);pipShow(false);$('stick').hidden=$('btns').hidden=true;$('way').hidden=$('tip').hidden=true;arrow.visible=false;
  let best=null;try{best=+localStorage.getItem('sangdong-best')||null;if(!best||G.time<best)localStorage.setItem('sangdong-best',G.time.toFixed(1))}catch(e){}
  $('res').textContent=`달린 시간 ${fmt(G.time)}. 길을 ${G.asks}번 묻고, ${G.wrong}번 길을 잃고, ${G.bumps}번 부딪혔어요. `+(best&&best<=G.time?`최고 기록은 ${fmt(best)}입니다.`:'새 최고 기록입니다!');
  say('fin',()=>$('end').hidden=false)}
const fmt=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
function doBoost(){if(G.mode!=='ride'||G.fuel<1||G.boost>0)return;G.boost=2.3;G.fuel=0;if(!cur)say('dal')}
// --- 입력
const K={},key={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(key[e.code]){K[key[e.code]]=1;e.preventDefault()}if(e.repeat)return;if(e.code==='Space'){if(G.mode==='ride'){e.preventDefault();ask()}}if(e.key==='Shift')doBoost()});
addEventListener('keyup',e=>{if(key[e.code])K[key[e.code]]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
let jx=0,jy=0,jid=null;const st=$('stick'),nub=st.firstElementChild;
const jmove=e=>{const b=st.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/48,y=(e.clientY-b.top-b.height/2)/48;const l=Math.max(1,Math.hypot(x,y));jx=x/l;jy=y/l;nub.style.transform=`translate(${jx*40}px,${jy*40}px)`},jend=()=>{jid=null;jx=jy=0;nub.style.transform=''};
st.addEventListener('pointerdown',e=>{jid=e.pointerId;st.setPointerCapture(jid);jmove(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===jid)jmove(e)});st.addEventListener('pointerup',jend);st.addEventListener('pointercancel',jend);
$('ask').onclick=ask;$('boost').onclick=doBoost;$('skip').onclick=()=>endTalk();$('start').onclick=begin;$('again').onclick=begin;
$('mute').onclick=()=>{muted=!muted;if(gain)gain.gain.value=muted?0:1;$('mute').textContent=muted?'소리 켜기':'소리 끄기';$('mute').setAttribute('aria-pressed',muted);$('mute').blur()};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
// --- 주행
let snap=true,headY=0,headZ=0,sway=0;
function ride(dt){
  G.time+=dt;const steer=clamp((K.r||0)-(K.l||0)+jx,-1,1),gas=clamp((K.u||0)-(K.d||0)-(Math.abs(jy)>.15||Math.abs(jx)>.3?jy-Math.abs(jx)*.5:0),-1,1);
  G.boost=Math.max(0,G.boost-dt);if(!G.boost)G.fuel=Math.min(1,G.fuel+dt/6);$('boost').lastElementChild.style.width=G.fuel*100+'%';
  const max=G.boost?14.5:9,tv=G.boost?max:gas>0?gas*max:gas*7;G.v=lerp(G.v,tv,1-Math.exp(-dt*(gas<0&&!G.boost?3.2:gas||G.boost?1.9:1.3)));
  const tr=clamp(Math.abs(G.v)/3,.35,1)*(G.v<-.2?-1:1);G.yaw-=steer*dt*1.75*tr;sway=lerp(sway,steer,1-Math.exp(-dt*7));
  // 길 방향으로 살짝 바로잡기
  if(!steer&&G.v>2){const t=Math.round(G.yaw/(PI/2))*PI/2,d=t-G.yaw;if(Math.abs(d)<.45)G.yaw+=d*(1-Math.exp(-dt*1.6))}
  const f=fwd(G.yaw),nx=G.x+f[0]*G.v*dt,nz=G.z+f[1]*G.v*dt,m=-.5,q=world.clampIn(nx,nz,m);
  G.x=q[0];G.z=q[1];
  // 벽에 닿으면 부드럽게 미끄러지며 길 방향으로 돌아옴
  if(q[2]>1e-4){const push=clamp(q[2]/(Math.abs(G.v)*dt+1e-4),0,1);G.v*=1-dt*2.2*push;const t=Math.round(G.yaw/(PI/2))*PI/2,d=t-G.yaw;if(push<.75)G.yaw+=d*(1-Math.exp(-dt*3))}
  for(const o of world.obst){const d=Math.hypot(o.x-G.x,o.z-G.z);if(d<o.r&&!o.hit){o.hit=1;G.bumps++;G.lock=.5;if(o.wet){G.v*=.55;beep(500,.25,'triangle',.2)}else{G.v*=.25;beep(170,.2,'square',.12);o.fly=[f[0]*5*Math.sign(G.v),4,f[1]*5*Math.sign(G.v)]}}else if(d>3&&o.wet)o.hit=0;
    if(o.fly){const g=o.g;g.position.x+=o.fly[0]*dt;g.position.z+=o.fly[2]*dt;g.position.y=Math.max(0,g.position.y+o.fly[1]*dt);o.fly[1]-=14*dt;g.rotation.x+=dt*7;if(g.position.y<=0&&o.fly[1]<0){g.rotation.set(1.35,g.rotation.y,0);g.position.y=.25;o.fly=null}}}
  for(const n of npcs){const dx=G.x-n.position.x,dz=G.z-n.position.z,d=Math.hypot(dx,dz);if(d<1.05&&d>0){const X=n.position.x+dx/d*1.05,Z=n.position.z+dz/d*1.05;if(world.inside(X,Z,m)){G.x=X;G.z=Z}G.v*=1-dt*3}}
  // 가까운 사람
  near=null;let bd=5.5;if(G.seg<3)for(const n of npcs)if(n.seg.i===G.seg){const d=Math.hypot(n.position.x-G.x,n.position.z-G.z);if(d<bd){bd=d;near=n}}
  $('ask').hidden=!near;
  // 갈림길 판정
  const s=world.segs[G.seg];
  if(G.seg<3){for(const t of[-1,0,1]){const d=DIR[s.h+t],rx=G.x-s.end[0],rz=G.z-s.end[1],al=rx*d[0]+rz*d[1],la=Math.abs(rx*d[1]-rz*d[0]);
      if(al>11&&la<HALF){if(!G.asked)return lost('묻지도 않고 갔다가 길을 잃었어요');if(t!==s.turn)return lost('이 길이 아니었어요');
        G.seg++;G.asked=false;setWay();if(G.seg===3)tip('시장길만 지나면 호수공원이에요',4);else tip('여기서도 길을 한 번 더 물어보세요',4);break}}}
  else{const d=DIR[s.h];if((G.x-s.p[0])*d[0]+(G.z-s.p[1])*d[1]>LEN-5)finish()}}
function frame(dt,draw=true){
  G.t+=dt;G.lock=Math.max(0,G.lock-dt);if(tipT>0&&(tipT-=dt)<=0)$('tip').hidden=true;
  const sp=voiceTick(dt);if(G.mode==='ride')ride(dt);mixTick();
  if(G.mode==='title'){G.v=5;G.z-=dt*5;if(G.z<-40||G.z>-10){G.z=-10;snap=true}}
  if(G.mode==='lost')G.v*=.93;
  world.groups.forEach((g,i)=>g.visible=Math.abs(i-G.seg)<3);$('time').textContent=fmt(G.time);place();
  hero.position.set(G.x,0,G.z);hero.rotation.y=G.yaw+PI;M.pedal(G.v*dt*1.15);M.steer.rotation.y=-sway*.35;hero.rotation.z=sway*.1*clamp(G.v/7,0,1)+(G.lock?Math.sin(G.t*40)*.1*G.lock:0);
  M.mouth(sp.who==='h'?sp.lv:G.mode==='title'?(Math.sin(G.t*5)>.2?3:1):dalOn?dalMouth():0);
  let ty=-sway*.35,tz=0;if(talk){ty=talk.side*(sp.who==='n'?.62:.5);if(sp.who==='h')tz=Math.sin(G.t*9)*.035;talk.n.mouth(sp.who==='n'?Math.max(sp.lv,0):0);
    if(sp.who==='n'||talk.k>0)talk.k=Math.min(1,talk.k+dt*2.5);if(talk.k)talk.n.point(talk.d[0],talk.d[1],talk.k);talk.n.head.rotation.y=-talk.side*.12;talk.n.head.rotation.z=sp.who==='n'?Math.sin(G.t*10)*.05:0}
  else if(cur&&(cur.name==='sing'||cur.name==='fin'||cur.name==='dal')||dalOn||G.mode==='title'||G.mode==='end')tz=Math.sin(G.t*4.4)*.12;
  headY=lerp(headY,ty,1-Math.exp(-dt*8));headZ=lerp(headZ,tz,1-Math.exp(-dt*12));M.head.rotation.set(0,headY,headZ);
  if(arrow.visible)arrow.position.y=3.4+Math.sin(G.t*4)*.25;
  // 카메라
  const f=fwd(G.yaw),A=W/H;let p,l,fov=58,k=1-Math.exp(-dt*5);
  if(talk){const D=A<1?2.85/Math.max(A,.46)+.35:3.9,ox=.72*talk.side;p=V(G.x+talk.L[0]*ox+f[0]*D,1.55,G.z+talk.L[1]*ox+f[1]*D);l=V(G.x+talk.L[0]*ox,A<1?.95:1.12,G.z+talk.L[1]*ox);fov=50}
  else if(G.mode==='title'||G.mode==='end'){const D=G.mode==='end'?3.4:A<.8?3.1:3.3;p=V(G.x+f[0]*D,1.4,G.z+f[1]*D);l=V(G.x,G.mode==='end'?(A<.8?.75:.95):(A<.8?1.16:1.2),G.z);fov=G.mode==='end'?54:52;if(G.mode==='title')k=1}
  else{const c=world.clampIn(G.x-f[0]*4.3,G.z-f[1]*4.3,.5);p=V(c[0],2.75+Math.min(1,c[2]*.3),c[1]);l=V(G.x+f[0]*4,1.35,G.z+f[1]*4);fov=(A<1?68:58)+(G.boost?9:0);k=1-Math.exp(-dt*7)}
  if(snap){k=1;snap=false}cam.position.lerp(p,k);if(G.mode==='ride'){const c=world.clampIn(cam.position.x,cam.position.z,.6);cam.position.x=c[0];cam.position.z=c[1]}look.lerp(l,k);cam.fov=lerp(cam.fov,fov,k);cam.updateProjectionMatrix();cam.lookAt(look);
  const even=(tick++&1)===0;
  if(even){const X=SUN.x.dot(V(G.x+f[0]*9,0,G.z+f[1]*9)),Y=SUN.y.dot(V(G.x+f[0]*9,0,G.z+f[1]*9)),c=SUN.x.clone().multiplyScalar(Math.round(X/TEX)*TEX).addScaledVector(SUN.y,Math.round(Y/TEX)*TEX);sun.target.position.copy(c);sun.position.copy(c).addScaledVector(SUN.z,45)}
  if(!draw)return;sky.tick();
  R.setScissorTest(false);R.setViewport(0,0,W,H);R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=even;R.clear();R.render(scene,cam);
  if(G.mode==='ride'||G.mode==='lost'){
    if(!even||!pipReady){pipReady=true;pcam.position.set(G.x+f[0]*2.55,1.42,G.z+f[1]*2.55);pcam.lookAt(G.x,1.3,G.z);const av=arrow.visible;arrow.visible=false;R.setRenderTarget(pipRT);R.clear();R.render(scene,pcam);R.setRenderTarget(null);arrow.visible=av}
    const y=H-pip[1]-pip[3];R.setScissorTest(true);R.setScissor(pip[0],y,pip[2],pip[3]);R.setViewport(pip[0],y,pip[2],pip[3]);R.clear();R.render(pipScene,pipCam)}else pipReady=false}
build();$('start').textContent='출발하기';$('start').disabled=false;
// 느린 기기에서는 해상도를 낮춰 부드럽게
let lt=0,manual=false,slow=0,pr=Math.min(devicePixelRatio,2);const loop=t=>{requestAnimationFrame(loop);if(manual)return;const el=t-lt;if(el<200){slow=slow*.97+el*.03;if(slow>27&&pr>.8&&G.t>2){pr=Math.max(.8,pr*.8);slow=17;R.setPixelRatio(pr);size()}}const dt=Math.min(.05,(t-lt)/1000||0);lt=t;frame(dt)};requestAnimationFrame(loop);
window.game={G,K,ask,get world(){return world},get cur(){return cur},get dalOn(){return dalOn},get loops(){return dalG&&[dalG.gain.value,bgmG.gain.value]},info:R.info,people,makeNpc,scene,cam,hold:b=>manual=b,step:(n,dt=1/60,draw=true)=>{for(let i=0;i<n;i++)frame(dt,draw)},say};
}
