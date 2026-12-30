// 동네 만들기: 좁은 길 4구간, 갈림길 3개. 방향은 매번 무작위.
const DIR={'-2':[0,1],'-1':[-1,0],0:[0,-1],1:[1,0],2:[0,1]},LEN=50,HALF=3.8,STUB=24,NPC_AT=20;
const SECS=['아파트 단지 앞길','부동산 골목','공원 옆길','시장길'];
function makeWorld(){
  const W=new THREE.Group(),segs=[],rects=[],obst=[];let H=0,P=[0,0];
  const at=(p,h,along,lat)=>{const d=DIR[h];return[p[0]+d[0]*along-d[1]*lat,p[1]+d[1]*along+d[0]*lat]};   // lat>0 = 진행방향 오른쪽
  const rect=(p,h,a,b,w)=>{const u=at(p,h,a,-w),v=at(p,h,b,w);return[Math.min(u[0],v[0]),Math.min(u[1],v[1]),Math.max(u[0],v[0]),Math.max(u[1],v[1])]};
  for(let i=0;i<4;i++){const s={i,p:P,h:H,end:at(P,H,LEN,0),at:(a,l)=>at(s.p,s.h,a,l)};
    rects.push(rect(P,H,-HALF,LEN+HALF,HALF));
    if(i<3){const opt=[-1,0,1].filter(t=>Math.abs(H+t)<=1);s.turn=opt[Math.random()*opt.length|0];s.stubs=[-1,0,1].filter(t=>t!==s.turn);s.stubs.forEach(t=>rects.push(rect(s.end,H+t,0,STUB,HALF)));P=s.end;H+=s.turn}
    segs.push(s)}
  const last=segs[3];rects.push(rect(last.p,last.h,LEN-13,LEN+14,12));
  const inside=(x,z,m=0)=>rects.some(r=>x>r[0]-m&&x<r[2]+m&&z>r[1]-m&&z<r[3]+m);
  const lakeC=last.at(LEN+46,0),inLake=(x,z,m)=>Math.hypot(x-lakeC[0],z-lakeC[1])<31+m;
  // 길 밖이면 가장 가까운 길 안쪽 점을 [x,z,벗어난 거리]로 돌려줌
  const clampIn=(x,z,m=0)=>{let b=null;for(const r of rects){const X=Math.min(r[2]+m,Math.max(r[0]-m,x)),Z=Math.min(r[3]+m,Math.max(r[1]-m,z)),d=Math.hypot(X-x,Z-z);if(!b||d<b[2])b=[X,Z,d]}return b};
  // 건물 자리: 길이나 다른 건물과 겹치면 false
  const used=[],claim=(p,h,a,w,l0,l1,m=.9)=>{const u=at(p,h,a-w/2,l0),v=at(p,h,a+w/2,l1),r=[Math.min(u[0],v[0]),Math.min(u[1],v[1]),Math.max(u[0],v[0]),Math.max(u[1],v[1])],hit=(q,k)=>r[0]<q[2]+k&&r[2]>q[0]-k&&r[1]<q[3]+k&&r[3]>q[1]-k;
    if(rects.some(q=>hit(q,m))||used.some(q=>hit(q,-.02))||inLake((r[0]+r[2])/2,(r[1]+r[3])/2,8))return false;used.push(r);return true};

  // --- 텍스처
  const rep=t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t},rnd=Math.random,pick=a=>a[rnd()*a.length|0];
  const pair=(n,draw,o={})=>{const A=rep(canvasTex(n,n,g=>draw(g,false))),B=rep(canvasTex(n,n,g=>draw(g,true)));B.encoding=THREE.LinearEncoding;return new THREE.MeshStandardMaterial({map:A,bumpMap:B,bumpScale:.03,roughness:.92,...o})};
  const shade=(hex,k)=>{const c=new THREE.Color(hex);c.offsetHSL(0,0,k);return'#'+c.getHexString()};
  const bricks=(base,mortar,cols,rows,gap,vary=.05)=>pair(512,(g,b)=>{g.fillStyle=b?'#444':mortar;g.fillRect(0,0,512,512);const w=512/cols,h=512/rows;for(let r=0;r<rows;r++)for(let k=-1;k<cols;k++){const v=((r*31+k*17+(k<0?cols*17:0))%11)/11-.5;g.fillStyle=b?`rgb(${200+v*50|0},${200+v*50|0},${200+v*50|0})`:shade(base,v*vary*2);const x=k*w+(r%2)*w/2+gap;g.fillRect(x,r*h+gap,w-gap*2,h-gap*2);if(!b){g.fillStyle='#ffffff14';g.fillRect(x,r*h+gap,w-gap*2,h*.18);g.fillStyle='#00000014';g.fillRect(x,r*h+h*.78,w-gap*2,h*.22-gap)}}});
  const speck=(base,n,k)=>pair(512,(g,b)=>{g.fillStyle=b?'#888':base;g.fillRect(0,0,512,512);for(let i=0;i<n;i++){const v=rnd()-.5;g.fillStyle=b?`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},.4)`:shade(base,v*k);g.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*3)}});
  const WALL=[bricks('#a9553b','#d3bda4',6,18,2),bricks('#c79f74','#e6d6bd',6,18,2),bricks('#8a4938','#c4ab94',6,18,2),speck('#ddd0b8',5000,.09)];
  const APT=speck('#ddd0b6',5000,.06),stucco=speck('#cf7a3c',4000,.08);
  const pave=[bricks('#c08468','#9a6b55',4,8,3),bricks('#a07a66','#75584b',4,8,3),bricks('#a19482','#7a7063',4,8,3),bricks('#957060','#6b5145',4,8,3)],asph=speck('#75767a',9000,.16);asph.bumpScale=.015;
  const glassM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.08,metalness:.25});glassM.envMapIntensity=.9;
  // --- 인스턴스 수집기: 작은 부품 수천 개를 한 번에 그림
  let cs=0;const parts={box:[],glass:[],cyl:[]};const C3=new THREE.Color();
  const put=(k,x,y,z,sx,sy,sz,ry,c)=>parts[k].push([x,y,z,sx,sy,sz,ry,c,cs]);
  const wallBox=(w,h,d,m,x,y,z,ry,s=2.4)=>{const g=new THREE.BoxGeometry(w,h,d),a=g.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=S[i>>2];a.setXY(i,a.getX(i)*q[0]/s,a.getY(i)*q[1]/s)}const o=mesh(g,m,x,y,z,W);o.rotation.y=ry;return o};
  const signM={},sign=(txt,bg,vert,fg='#fff')=>signM[txt+vert+bg]||(signM[txt+vert+bg]=new THREE.MeshStandardMaterial({roughness:.45,map:canvasTex(vert?160:512,vert?480:128,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,shade(bg,.06));q.addColorStop(1,shade(bg,-.04));g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.globalAlpha=.7;g.lineWidth=5;g.strokeRect(9,9,w-18,h-18);g.globalAlpha=1;g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    if(vert)[...txt].forEach((c,i)=>{const n=txt.length;g.font=`800 ${Math.min(112,400/n)}px "Noto Sans KR",sans-serif`;g.fillText(c,w/2,20+(h-40)*(i+.5)/n)});else{g.font='800 78px "Noto Sans KR",sans-serif';g.fillText(txt,w/2,h/2+5,w-40)}})}));
  const signBox=(w,h,d,txt,bg,c,y,ry,vert,fg)=>{const o=mesh(new THREE.BoxGeometry(w,h,d),sign(txt,bg,vert,fg),c[0],y,c[1],W);o.rotation.y=ry;return o};
  // --- 바닥
  const plane=(w,h,m,x,z,y,ry=0)=>{const g=new THREE.PlaneGeometry(w,h);g.rotateX(-Math.PI/2);const o=mesh(g,m,x,y,z,W);o.castShadow=false;o.rotation.y=ry;return o};
  plane(1200,1200,mat('#7fae52',{roughness:1}),0,-100,-.03);
  const Y={stub:.01,plaza:.058,road:.068,paint:.082,spot:.095},strip=(p,h,a,b,w,m,uv,y=Y.paint)=>{const c=at(p,h,(a+b)/2,0),l=b-a,o=plane(w,l,m,c[0],c[1],y,h%2?Math.PI/2:0);if(uv){const q=o.geometry.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*w/uv,q.getY(i)*l/uv)}return o};
  const yel=mat('#e6b422'),wht=mat('#e9e6dd'),PW=HALF*2+2.4,E=HALF+1.2;
  segs.forEach(s=>{const m=pave[s.i],w=s.i===0?PW+10:PW;strip(s.p,s.h,-E,LEN+E,w,m,1.6,.02+s.i*.01);(s.stubs||[]).forEach(t=>strip(s.end,s.h+t,E,STUB+2,PW,m,1.6,Y.stub))});
  segs.forEach(s=>{if(s.i===0){strip(s.p,s.h,-E,LEN-E,4.6,asph,4,Y.road);for(let a=0;a<LEN-10;a+=5)strip(s.p,s.h,a,a+2.4,.14,yel)}
    if(s.i<3)for(let k=-3;k<=3;k++)strip(s.at(LEN-6.4,k*.8),s.h,-1,1,.42,wht)});
  const local=(p,h,a,side)=>{const ry=-h*Math.PI/2;return(k,da,y,lat,la,hh,dp,c)=>{const q=at(p,h,a+da,side*lat);put(k,q[0],y,q[1],dp,hh,la,ry,c)}};
  // 경계석, 배수구
  {const s=segs[0];for(const sd of[-1,1])for(let a=-E+1;a<LEN-E;a+=2)local(s.p,s.h,a,sd)('box',0,.06,2.4,1.94,.13,.2,a%4<2?'#c9c4ba':'#b9b4aa')}
  const manhole=new THREE.MeshStandardMaterial({roughness:.7,map:canvasTex(128,128,g=>{g.fillStyle='#6b6a68';g.fillRect(0,0,128,128);g.strokeStyle='#4d4c4b';g.lineWidth=5;for(const q of[58,44])g.beginPath(),g.arc(64,64,q,0,7),g.stroke();for(let x=30;x<100;x+=14)for(let y=30;y<100;y+=14)g.strokeRect(x,y,6,6)})});
  segs.forEach(s=>{for(let a=14;a<LEN-10;a+=23){const c=s.at(a,.9);const o=mesh(new THREE.CircleGeometry(.38,28),manhole,c[0],Y.spot,c[1],W);o.rotation.x=-Math.PI/2;o.castShadow=false}});
  // --- 나무
  const trees=[],bush=[];const tree=(x,z,k=1)=>{if(!inside(x,z,.7)&&!inLake(x,z,1.5))trees.push([x,z,k*(.85+rnd()*.35),cs])};
  const COL=['#d8322f','#1f5fb5','#118a4c','#e27d12','#6f3b97','#127f8f'],N1=['부동산','세탁소','행복부동산','미용실','철물점','약국','동네부동산','문구점'],N3=['분식','치킨','과일가게','정육점','떡집','만두','반찬','꽃집'];
  const goods=['#ef4b3a','#f7a52b','#ffd84a','#7cc142','#b04a9c','#f4efe2'];
  const shopTex={},shopM=(k)=>shopTex[k]||(shopTex[k]=(()=>{const t=canvasTex(512,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#fff0c4');q.addColorStop(1,'#c8a878');g.fillStyle=q;g.fillRect(0,0,w,h);
      if(k===0){for(let i=0;i<21;i++){const x=12+(i%7)*71,y=12+(i/7|0)*80;g.fillStyle=['#fffdf2','#ffe36b','#e8f3ff'][i%3];g.fillRect(x,y,60,70);g.fillStyle='#1f4f9e';g.fillRect(x+5,y+6,50,12);g.fillStyle='#555';for(let j=0;j<3;j++)g.fillRect(x+6,y+26+j*13,36+(i*j%3)*5,5);g.fillStyle='#d8322f';g.fillRect(x+34,y+52,20,11)}}
      else for(let r=0;r<4;r++){g.fillStyle='#8a5f3c';g.fillRect(0,56+r*60,w,8);for(let i=0;i<20;i++){g.fillStyle=goods[(i*(k+2)+r)%6];const b=20+((i*7+r*3)%4)*5;k===1?(g.beginPath(),g.arc(13+i*26,44+r*60,12,0,7),g.fill()):g.fillRect(3+i*26,56+r*60-b,21,b)}}});
    return new THREE.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18})})());
  const stripes=COL.map(c=>new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,map:canvasTex(256,64,g=>{for(let i=0;i<12;i++){g.fillStyle=i%2?'#f6f0e2':c;g.fillRect(i*256/12,0,22,64)}})}));

  // 상가 건물
  function shopHouse(th,p,h,a,sd,i,w){
    const F=HALF+1.25,d=7.5;if(!claim(p,h,a,w,sd*F,sd*(F+d)))return;const ry=-h*Math.PI/2,L=local(p,h,a,sd),fl=2+((i*7+3)%3),Ht=3.5+fl*2.9,cc=at(p,h,a,sd*(F+d/2)),face=ry-sd*Math.PI/2,wm=WALL[(i*3+th)%4],trim=pick(['#efe4cf','#e2d3b8','#d9d6cf']),nm=(th===3?N3:N1)[i%8],bg=nm.includes('부동산')?'#1c4c9f':COL[i%6];
    wallBox(d,Ht-3.4,w,wm,cc[0],3.4+(Ht-3.4)/2,cc[1],ry);wallBox(d-.5,3.4,w,WALL[3],at(p,h,a,sd*(F+d/2+.25))[0],1.7,at(p,h,a,sd*(F+d/2+.25))[1],ry);
    // 1층 점포
    const g0=at(p,h,a,sd*(F+.42)),sh=mesh(new THREE.PlaneGeometry(w-.9,2.5),shopM(nm.includes('부동산')?0:i%2+1),g0[0],1.62,g0[1],W);sh.rotation.y=face;
    L('box',0,.2,F+.25,w-.3,.4,.5,'#6d6a66');for(const x of[-1,1])L('box',x*(w/2-.22),1.7,F+.22,.44,3.4,.5,trim);
    const n=3;for(let k=0;k<=n;k++)L('box',-(w-.9)/2+k*(w-.9)/n,1.62,F+.3,.09,2.5,.12,'#4a4f55');L('box',0,2.9,F+.3,w-.9,.1,.14,'#4a4f55');L('box',0,1.05,F+.32,(w-.9)*.33,.08,.1,'#4a4f55');
    L('box',(w-.9)/3+.35,1.45,F+.24,.05,.5,.08,'#d9dde0');L('glass',(w-.9)/3,1.6,F+.36,(w-.9)/3-.1,2.4,.02,'#9cc3cf');
    // 간판과 차양
    signBox(w-.7,1.05,.22,nm,bg,at(p,h,a,sd*(F-.06)),3.72,face,false);L('box',0,4.29,F-.06,w-.6,.08,.3,'#3c3f44');for(let k=-1;k<=1;k++){L('box',k*w*.28,4.42,F-.25,.06,.06,.5,'#3c3f44');L('box',k*w*.28,4.38,F-.5,.22,.1,.14,'#fff1b8')}
    if(i%4!==3){const A=at(p,h,a,0),g=grid(1,4,(u,v)=>{const l=sd*(F-.05-v*1.05),q=at([0,0],h,(u-.5)*(w-1),l);return V(q[0],3.1-v*.55-v*v*.08,q[1])});mesh(g,stripes[(i+2)%6],A[0],0,A[1],W);const g2=grid(48,1,(u,v)=>{const q=at([0,0],h,(u-.5)*(w-1),sd*(F-1.1));return V(q[0],2.47-v*(.2+.07*Math.abs(Math.sin(u*Math.PI*12))),q[1])});mesh(g2,stripes[(i+2)%6],A[0],0,A[1],W)}
    // 세로 간판
    if(i%2===0){const q=at(p,h,a-w/2+.35,sd*(F-.5));signBox(.85,2.9,.22,nm,COL[(i+1)%6]===bg?COL[(i+2)%6]:COL[(i+1)%6],q,6.3,ry,true);for(const y of[5.2,7.4])L('box',-w/2+.35,y,F-.05,.07,.07,.3,'#3c3f44')}
    // 위층 창문
    const nw=w>8?3:2,sp=w/nw;for(let f=0;f<fl;f++){const y=4.95+f*2.9+.35;L('box',0,4.62+f*2.9-.12,F-.04,w+.06,.16,.18,trim);
      for(let k=0;k<nw;k++){const x=(k-(nw-1)/2)*sp,ww=sp*.62;L('box',x,y+.2,F+.02,ww+.24,1.7,.12,'#f3ede0');L('glass',x-ww/4,y+.2,F-.03,ww/2-.07,1.48,.08,['#6e9fb8','#83b3c6','#5d8ca6'][(k+f+i)%3]);L('glass',x+ww/4,y+.2,F-.05,ww/2-.07,1.48,.08,['#83b3c6','#6e9fb8','#a9c8cf'][(k*2+f+i)%3]);
        if((k+f*2+i)%4===0)L('box',x+ww/4,y+.5,F-.12,ww/2-.12,.85,.04,'#f4e7cf');
        L('box',x,y-.7,F-.12,ww+.36,.1,.3,trim);L('box',x,y+1.12,F-.05,ww+.36,.14,.18,trim);
        if((k*3+f+i)%5===1){for(let q=0;q<7;q++)L('box',x-ww/2+q*ww/6,y-.28,F-.24,.035,.75,.035,'#e8e8e4');L('box',x,y+.1,F-.24,ww,.05,.05,'#e8e8e4')}
        else if((k*2+f+i)%5===2){L('box',x,y-1.12,F-.3,.85,.6,.42,'#eceae3');const c=at(p,h,a+x-.14,sd*(F-.52));const o=mesh(new THREE.CircleGeometry(.2,18),dark,c[0],y-1.12,c[1],W);o.rotation.y=face;L('box',x,y-1.45,F-.25,.95,.05,.5,'#77797c')}}}
    // 배관, 옥상
    L('box',w/2-.14,3.4+(Ht-3.4)/2,F-.09,.12,Ht-3.4,.12,i%2?'#e9b93a':'#b8b4aa');
    L('box',0,Ht+.05,F+d/2,w+.24,.22,d+.24,trim);L('box',0,Ht+.18,F+d/2,w-.3,.06,d-.3,'#5c9a6a');for(const x of[-1,1])L('box',x*(w/2-.08),Ht+.45,F+d/2,.16,.62,d,trim);L('box',0,Ht+.45,F+.08,w,.62,.16,trim);
    if(i%3){const q=at(p,h,a+(i%2?1.6:-1.6),sd*(F+2.6));put('cyl',q[0],Ht+1.35,q[1],.85,1.5,.85,0,i%2?'#2f6fc4':'#e9b628');put('cyl',q[0],Ht+2.15,q[1],.5,.16,.5,0,'#dcdcd6');L('box',i%2?1.6:-1.6,Ht+.4,F+2.6,1.5,.5,1.5,'#8f8a80')}
    else{L('box',1.4,Ht+1.2,F+4.6,2.8,2.1,2.6,'#d6c7ae');L('box',1.4,Ht+2.3,F+4.6,3.1,.12,2.9,'#8a4938')}
    // 가게 앞 물건
    if(th===3){for(let k=0;k<3;k++){const x=(k-1)*1.5+.2;L('box',x,.42,F-.42,1.3,.3,.7,'#9a6a3e');L('box',x,.16,F-.42,1.2,.32,.6,'#6f4a2b');for(let q=0;q<10;q++){const c=at(p,h,a+x-.48+(q%5)*.24,sd*(F-.6+(q/5|0)*.32));put('cyl',c[0],.64,c[1],.11,.18,.11,0,goods[(i+k)%5])}}}
    else if(i%3===0){for(const x of[-w/2+.7,w/2-.9]){const c=at(p,h,a+x,sd*(F-.35));put('cyl',c[0],.25,c[1],.26,.5,.26,0,'#a4563a');bush.push([c[0],c[1],.42,.75,cs])}}
    else if(i%3===1){const c=at(p,h,a-w/2+1.1,sd*(F-.45));signBox(.75,1.15,.3,nm.slice(0,4),bg,c,.62,ry+.0,true)}}
  // 아파트
  let dong=101;
  function apartment(p,h,a,sd,near){
    const F=HALF+7.2,w=15,d=9;if(!claim(p,h,a,w,sd*F,sd*(F+d),2.2))return;const ry=-h*Math.PI/2,L=local(p,h,a,sd),n=11+(rnd()*6|0),fh=2.75,Ht=n*fh+.8,cc=at(p,h,a,sd*(F+d/2+.6)),no=dong++;
    wallBox(d-1.2,Ht,w,APT,cc[0],Ht/2,cc[1],ry,4);
    const bays=4,bw=(w-2.6)/bays,x0=-w/2;for(let f=0;f<n;f++){const y=.8+f*fh;L('box',-1.3,y,F+.35,w-2.6,.2,1.5,'#efe6d3');L('box',-1.3,y+.98,F-.33,w-2.6,.07,.07,'#8b8f94');
      for(let b=0;b<bays;b++){const x=x0+bw*(b+.5);L('glass',x,y+.55,F-.32,bw-.35,.78,.05,'#a8cbd6');L('glass',x-bw*.22,y+1.4,F+.5,bw*.42,2.1,.08,['#5f8fae','#7daabf','#4f7f9e'][(f*3+b*5+no)%3]);L('glass',x+bw*.22,y+1.4,F+.46,bw*.42,2.1,.08,['#7daabf','#4f7f9e','#6f9fb8'][(f+b*2+no)%3]);
        if((f*5+b*3+no)%4===0)L('box',x+bw*.2,y+1.5,F+.38,bw*.36,1.8,.04,pick(['#f2e4c8','#e9d3c0','#dfe6e4']));if((f*7+b+no)%6===0)L('box',x-bw*.25,y+.42,F,.7,.55,.4,'#eceae3')}}
    for(let b=0;b<=bays;b++)L('box',x0+bw*b,Ht/2,F+.3,.26,Ht,1.5,'#e6dac2');
    const t=at(p,h,a+w/2-1.2,sd*(F+d/2+.1));wallBox(d+.4,Ht+3,2.8,stucco,t[0],(Ht+3)/2,t[1],ry,4);for(let f=1;f<n;f++)L('glass',w/2-1.3,f*fh+1.6,F-.12,.8,1.2,.06,'#6f9fb8');
    L('box',-1.3,Ht+.15,F+d/2+.5,w-2.2,.5,d-.6,'#efe6d3');L('box',-3,Ht+1.4,F+d/2,3.4,2.2,3.4,'#ddd0b6');L('box',-3,Ht+2.6,F+d/2,3.9,.2,3.9,'#8d8478');
    // 현관, 화단
    L('box',w/2-1.3,2.85,F-.9,3,.22,1.9,'#efe6d3');for(const x of[-1.2,1.2])L('box',w/2-1.3+x,1.4,F-1.6,.2,2.8,.2,'#b9b4aa');L('glass',w/2-1.3,1.3,F-.12,1.8,2.4,.08,'#7daabf');
    for(let k=0;k<7;k++){const c=at(p,h,a-w/2+1+k*1.7,sd*(F-1));bush.push([c[0],c[1],.7,.35,cs])}
    // 동 번호
    const e=at(p,h,a-w/2-.1,sd*(F+d/2+.6)),q=new THREE.Mesh(new THREE.PlaneGeometry(5,3),new THREE.MeshStandardMaterial({transparent:true,roughness:.9,map:canvasTex(320,192,g=>{g.fillStyle='#b5622b';g.font='800 118px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(no+'동',160,100,310)})}));q.position.set(e[0],Ht-3.4,e[1]);q.rotation.y=ry;W.add(q);
    if(near)car(p,h,a-4+rnd()*3,sd*(HALF+4.1),['#f4f4f0','#2b2d33','#b7bcc2','#a8272a','#27508f'][no%5])}
  // 주차된 차
  function car(p,h,a,lat,c){const g=new THREE.Group(),q=at(p,h,a,lat);if(inside(q[0],q[1],1.6))return;g.position.set(q[0],0,q[1]);g.rotation.y=-h*Math.PI/2;W.add(g);const m=mat(c,{roughness:.22,metalness:.15}),gl=mat('#2c3b47',{roughness:.1});m.envMapIntensity=.6;W.userData.shiny.push(m,gl);
    const prof=(pts,w,mm)=>{const s=new THREE.Shape();s.moveTo(...pts[0]);s.splineThru(pts.slice(1).map(x=>new THREE.Vector2(...x)));const e=new THREE.ExtrudeGeometry(s,{depth:w,bevelSize:.09,bevelThickness:.09,bevelSegments:3,curveSegments:24});e.translate(0,0,-w/2);const o=mesh(e,mm,0,0,0,g);o.rotation.y=Math.PI/2;return o};
    prof([[-2,.42],[-2.02,.8],[-1.7,1],[-.6,1.05],[1,1.05],[1.85,.92],[2.05,.65],[1.95,.4],[0,.36],[-2,.42]],1.5,m);prof([[-1.35,1.02],[-.95,1.42],[-.3,1.56],[.5,1.5],[1.15,1.03],[0,1],[-1.35,1.02]],1.3,gl);const rf=mesh(headGeo,m,0,1.53,.1,g);rf.scale.set(.66,.09,.75);
    for(const x of[-.78,.78])for(const z of[-1.25,1.25]){const w=mesh(new THREE.CylinderGeometry(.34,.34,.2,24),dark,x,.34,z,g);w.rotation.z=Math.PI/2;const k=mesh(new THREE.CylinderGeometry(.19,.19,.22,16),silver,x,.34,z,g);k.rotation.z=Math.PI/2}
    for(const x of[-.55,.55]){ball(.13,mat('#fff6d8',{emissive:'#6b6240'}),x,.72,-2.06,g).scale.z=.4;ball(.12,mat('#d8322f'),x,.76,2.06,g).scale.z=.4}}
  W.userData.shiny=[glassM];
  // 먼 배경 아파트
  const far=new THREE.MeshStandardMaterial({roughness:.9,map:rep(canvasTex(256,256,g=>{g.fillStyle='#d9ccb4';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle='#efe6d3';g.fillRect(x*64,y*64+52,64,8);g.fillStyle='#6d9ab2';g.fillRect(x*64+6,y*64+10,24,38);g.fillStyle='#82adc2';g.fillRect(x*64+34,y*64+10,24,38)}}))});
  const line=(p,h,a,b,th)=>{let i=th*3+(rnd()*8|0);
    if(th===0){for(const sd of[-1,1])for(let x=a+7.5+(sd>0?0:4);x<b;x+=17.5)apartment(p,h,x,sd,b-a>40);for(let x=a+3;x<b;x+=8.5)for(const sd of[-1,1]){const c=at(p,h,x,sd*(HALF+1.7));tree(c[0],c[1],.85)}}
    else if(th===2){for(let x=a;x<b;x+=1.6)for(const sd of[-1,1]){const c=at(p,h,x,sd*(HALF+1.05));if(inside(c[0],c[1],.5)||inLake(c[0],c[1],1))continue;const L=local(p,h,x,sd);L('box',0,.7,HALF+1.05,.09,1.4,.09,'#2f9e57');for(const y of[.3,.75,1.2])L('box',0,y,HALF+1.05,1.6,.06,.05,'#3bb067');for(let k=1;k<4;k++)L('box',-.8+k*.4,.75,HALF+1.05,.035,.95,.035,'#3bb067');if(rnd()<.6){const q=at(p,h,x,sd*(HALF+1.9));bush.push([q[0],q[1],.6+rnd()*.35,.35,cs])}}
      for(let x=a+1;x<b;x+=4.4)for(const sd of[-1,1])for(let k=0;k<3;k++){const c=at(p,h,x+k*1.5,sd*(HALF+3.4+k*4.2+rnd()*2));tree(c[0],c[1],1.05+k*.2)}}
    else for(const sd of[-1,1]){let x=a;while(x<b){const w=7+(i*5%4)*.7;shopHouse(th,p,h,x+w/2,sd,i++,w);x+=w+.15}}
    if(th===1||th===3)for(const sd of[-1,1])for(let x=a+10;x<b;x+=26){const c=at(p,h,x,sd*34);if(claim(p,h,x,16,sd*29,sd*39,6)){const Ht=26+rnd()*20;wallBox(10,Ht,16,far,c[0],Ht/2,c[1],-h*Math.PI/2,11)}}};
  segs.forEach(s=>{cs=s.i;line(s.p,s.h,s.i?E+.2:-16,s.i===3?LEN-15:LEN-E-.2,s.i)});segs.forEach(s=>{cs=s.i;(s.stubs||[]).forEach(t=>line(s.end,s.h+t,E+.2,STUB+8,s.i))});
  // 전봇대, 전선, 가로등
  [1,3].forEach(k=>{cs=k;const s=segs[k],X=HALF+.55;for(let a=12;a<LEN-14;a+=19){const c=s.at(a,-X),L=local(s.p,s.h,a,-1),n=s.at(a+19,-X);put('cyl',c[0],4.7,c[1],.15,9.4,.15,0,'#a19d95');for(let j=0;j<4;j++)put('cyl',c[0],.35+j*.42,c[1],.165,.2,.165,0,j%2?'#1d1d1f':'#f2c21a');L('box',0,8.9,X,.1,.1,1.9,'#77736b');L('box',0,8.2,X,.1,.1,1.5,'#77736b');put('cyl',s.at(a+.35,-X)[0],7.3,s.at(a+.35,-X)[1],.26,.85,.26,0,'#8d9196');L('box',.25,1.75,X,.3,.6,.3,'#c9c4ba');
      if(a+19<LEN-14)for(let j=0;j<5;j++){const o=(j%3-1)*.7,y=j<3?9:8.3,u=s.at(a,-X+o),v=s.at(a+19,-X+o);tube([V(u[0],y,u[1]),V((u[0]+v[0])/2,y-.7-j*.08,(u[1]+v[1])/2),V(v[0],y,v[1])],.018,dark,W,10)}}});
  [0,2].forEach(k=>{cs=k;const s=segs[k];for(let a=10;a<LEN-8;a+=20)for(const sd of[-1,1]){const X=HALF+.75,al=a+(sd>0?10:0),c=s.at(al,sd*X);if(al>LEN-8)continue;const L=local(s.p,s.h,al,sd);put('cyl',c[0],2.7,c[1],.075,5.4,.075,0,'#26282c');put('cyl',c[0],.2,c[1],.15,.4,.15,0,'#26282c');L('box',0,5.4,X-.6,.09,.09,1.3,'#26282c');L('box',0,5.33,X-1.15,.22,.08,.5,'#fff1c4')}
    if(k===2)for(let a=18;a<LEN-12;a+=24){const L=local(s.p,s.h,a,1),X=HALF+.45;for(let j=0;j<4;j++)L('box',0,.48,X-.2+j*.14,1.9,.05,.1,'#a8713f');for(let j=0;j<3;j++)L('box',0,.72+j*.16,X+.32,1.9,.11,.05,'#a8713f');for(const x of[-.75,.75])L('box',x,.24,X,.08,.48,.55,'#3a3c40')}});
  // 막다른 길
  segs.forEach(s=>(s.stubs||[]).forEach(t=>{cs=s.i;const h=s.h+t,ry=-h*Math.PI/2;for(let i=0;i<7;i++){const q=at(s.end,h,STUB,(i-3)*1.25);put('box',q[0],1.05,q[1],1.25,.42,.14,ry,i%2?'#f3efe6':'#e0402f');put('box',q[0],.55,q[1],1.25,.2,.1,ry,i%2?'#e0402f':'#f3efe6');if(i%2===0)put('box',q[0],.6,q[1],.1,1.2,.3,ry,'#5a5b5e')}signBox(3.6,1.05,.18,'막다른 길','#d23a2c',at(s.end,h,STUB,0),2.2,ry,false)}));
  // 장애물: 콘, 물웅덩이
  const cone=new THREE.ConeGeometry(.24,.75,24),cm=mat('#f2641e',{roughness:.5}),pud=mat('#7fb4d2',{roughness:.05});pud.envMapIntensity=.45;W.userData.shiny.push(pud);
  segs.forEach(s=>{let sd=rnd()<.5?-1:1;for(let a=11;a<LEN-13;a+=9){sd=-sd;if(s.i<3&&Math.abs(a+2-NPC_AT)<6)continue;const l=sd*(.6+rnd()*1.7),c=s.at(a+rnd()*4,l);if(rnd()<.6){const g=new THREE.Group();g.position.set(c[0],0,c[1]);W.add(g);mesh(cone,cm,0,.42,0,g);mesh(new THREE.CylinderGeometry(.115,.165,.16,24),wht,0,.42,0,g);mesh(new THREE.BoxGeometry(.56,.07,.56),cm,0,.05,0,g);obst.push({x:c[0],z:c[1],r:.62,g})}
      else{const o=mesh(new THREE.CircleGeometry(.75,32),pud,c[0],Y.spot+.008,c[1],W);o.rotation.x=-Math.PI/2;o.scale.y=.65;o.castShadow=false;obst.push({x:c[0],z:c[1],r:.65,wet:1})}}});
  // --- 호수공원
  cs=3;{const s=last,ry=-s.h*Math.PI/2,[x,z]=lakeC,disc=(r,c,y,o)=>{const g=new THREE.CircleGeometry(r,72);g.rotateX(-Math.PI/2);const m=mat(c,o);if(o){m.envMapIntensity=.22;W.userData.shiny.push(m)}mesh(g,m,x,y,z,W).castShadow=false};
    disc(31,'#d9c9a4',.1);disc(28.5,'#3d9fd0',.13,{roughness:.25});disc(20,'#58b3dc',.15,{roughness:.25});
    strip(s.p,s.h,LEN-14,LEN+16,25,pave[2],1.6,Y.plaza);
    for(let i=0;i<72;i++){const a=i/72*Math.PI*2;put('box',x+Math.cos(a)*29.4,.3,z+Math.sin(a)*29.4,.5,.6,2.2,-a,i%2?'#c9c2b4':'#b6afa2');put('cyl',x+Math.cos(a)*29.4,.95,z+Math.sin(a)*29.4,.05,.9,.05,0,'#8a5f3c')}
    for(const sd of[-1,1]){const q=s.at(LEN+2,sd*4.9);put('cyl',q[0],2.8,q[1],.34,5.6,.34,0,'#0f8f52');put('cyl',q[0],.25,q[1],.55,.5,.55,0,'#c9c2b4');put('cyl',q[0],5.7,q[1],.45,.2,.45,0,'#f2c21a');for(let k=0;k<5;k++){const c=s.at(LEN+2+(k-2)*.5,sd*6.2);bush.push([c[0],c[1],.5,.3,cs])}}
    signBox(10.8,1.7,.4,'상동호수공원','#0f8f52',s.at(LEN+2,0),6,ry,false);{const q=s.at(LEN+2,0);put('box',q[0],6.95,q[1],11.2,.16,.6,ry,'#f2c21a');put('box',q[0],5.05,q[1],11.2,.16,.6,ry,'#f2c21a')}
    for(let i=0;i<34;i++){const a=i/34*7,r=35+rnd()*7;tree(x+Math.cos(a)*r,z+Math.sin(a)*r,1.4)}
    // 분수와 오리
    put('cyl',x,.4,z,1.6,.8,1.6,0,'#d5cdbf');const wt=mat('#e9f7ff',{transparent:true,opacity:.75,roughness:.1});for(let i=0;i<10;i++){const a=i*.628;tube([V(x,.8,z),V(x+Math.cos(a)*1.3,5,z+Math.sin(a)*1.3),V(x+Math.cos(a)*3.2,.2,z+Math.sin(a)*3.2)],.09,wt,W,14)}
    for(let i=0;i<5;i++){const g=new THREE.Group(),a=i*1.3+1,r=9+i*3;g.position.set(x+Math.cos(a)*r,.3,z+Math.sin(a)*r);g.rotation.y=i;g.scale.setScalar(1.6);W.add(g);const y=soft('#ffd23e');ball(.5,y,0,.1,0,g).scale.set(.8,.6,1.2);ball(.3,y,0,.6,.45,g);const tl=ball(.18,y,0,.28,-.6,g);tl.scale.set(.8,.7,1.2);for(const s of[-1,1]){ball(.04,dark,s*.13,.68,.7,g);const w=ball(.3,soft('#f3bd22'),s*.36,.16,-.05,g);w.scale.set(.3,.6,1.1)}const b=ball(.12,mat('#ef7d1a'),0,.56,.76,g);b.scale.set(1.1,.45,1.2)}}
  // --- 인스턴스 만들기
  const D=new THREE.Object3D(),inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;W.add(o);return o},set=(o,i,x,y,z,sx,sy,sz,ry=0)=>{D.position.set(x,y,z);D.scale.set(sx,sy,sz);D.rotation.set(0,ry,0);D.updateMatrix();o.setMatrixAt(i,D.matrix)};
  const cells=L=>{const m={};L.forEach(q=>(m[Math.floor(q[0]/26)+','+Math.floor(q.zz/26)]||(m[Math.floor(q[0]/26)+','+Math.floor(q.zz/26)]=[])).push(q));return Object.values(m)};
  const cull=(o,L,top,pad)=>{const g=new THREE.BufferGeometry(),b=new THREE.Box3();for(const k in o.geometry.attributes)g.setAttribute(k,o.geometry.attributes[k]);g.setIndex(o.geometry.index);L.forEach(q=>{b.expandByPoint(V(q[0]-pad(q),0,q.zz-pad(q)));b.expandByPoint(V(q[0]+pad(q),top(q),q.zz+pad(q)))});g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());o.geometry=g;o.frustumCulled=true;return o};
  for(const k in parts)parts[k].forEach(q=>q.zz=q[2]);trees.forEach(q=>q.zz=q[1]);bush.forEach(q=>q.zz=q[1]);
  const G={box:new THREE.BoxGeometry(1,1,1),glass:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,18)},MM={box:new THREE.MeshStandardMaterial({roughness:.75}),glass:glassM,cyl:new THREE.MeshStandardMaterial({roughness:.6})};
  const groups=[0,1,2,3].map(()=>{const g=new THREE.Group();W.add(g);return g});for(const k in parts)for(let z=0;z<4;z++){for(const L of cells(parts[k].filter(q=>q[8]===z))){const o=cull(inst(G[k],MM[k],L.length),L,q=>q[1]+q[4],q=>Math.max(q[3],q[5]));groups[z].add(o);if(k==='glass')o.castShadow=false;L.forEach((q,i)=>{set(o,i,...q.slice(0,7));o.setColorAt(i,C3.set(q[7]).convertSRGBToLinear())})}}
  const leafT=rep(canvasTex(256,256,g=>{g.fillStyle='#dfe8cf';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){g.fillStyle=pick(['#ffffff','#b9cc98','#9fb87a','#f2f8dc','#c9d9a8']);g.beginPath();g.ellipse(rnd()*256,rnd()*256,8,3.6,rnd()*7,0,7);g.fill()}})),leafB=leafT.clone();leafT.repeat.set(3,2);leafB.repeat.set(3,2);leafB.encoding=THREE.LinearEncoding;leafB.needsUpdate=true;
  const lump=new THREE.SphereGeometry(1,13,9),lp=lump.attributes.position;for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),k=1+.1*Math.sin(x*7+y*3)*Math.sin(y*6+z*5);lp.setXYZ(i,x*k,y*k,z*k)}lump.computeVertexNormals();
  const leafM=soft('#ffffff',{roughness:1,map:leafT,bumpMap:leafB,bumpScale:.05},.3),LU=[[0,3.9,0,1.45],[.95,3.2,.35,1.05],[-.85,3.3,-.45,1.1],[.1,3.1,-.95,1],[-.25,3,.95,.95]],trunk=new THREE.CylinderGeometry(.13,.24,2.8,8),bark=mat('#7a4a2c',{roughness:1});
  for(let z0=0;z0<4;z0++){for(const T of cells(trees.filter(q=>q[3]===z0))){const tk=cull(inst(trunk,bark,T.length),T,()=>9,()=>3),lf=cull(inst(lump,leafM,T.length*5),T,()=>9,()=>3);groups[z0].add(tk,lf);T.forEach(([x,z,k],i)=>{set(tk,i,x,1.4*k,z,k,k,k);LU.forEach((b,j)=>{const n=i*5+j;set(lf,n,x+b[0]*k,b[1]*k,z+b[2]*k,b[3]*k,b[3]*k*1.02,b[3]*k,i+j);lf.setColorAt(n,C3.set(['#6fae35','#5a9b2b','#7fbe42','#4f8f29','#89c44a'][(i*3+j)%5]).convertSRGBToLinear())})})}
    for(const B of cells(bush.filter(q=>q[4]===z0))){const b=cull(inst(lump,leafM,B.length),B,()=>2,()=>1);groups[z0].add(b);B.forEach(([x,z,k,y],i)=>{set(b,i,x,y,z,k,k*.8,k,i);b.setColorAt(i,C3.set(['#6cab35','#5a9b2b','#7ab53c'][i%3]).convertSRGBToLinear())})}}
  // 구름
  const cl=new THREE.MeshBasicMaterial({color:'#f9faf8',fog:false}),cg=new THREE.SphereGeometry(1,24,16);for(let i=0;i<20;i++){const a=i/20*Math.PI*2,r=300+rnd()*60,x=Math.cos(a)*r,z=-150+Math.sin(a)*r,y=85+rnd()*90;for(let k=0;k<4;k++){const o=new THREE.Mesh(cg,cl);o.position.set(x-Math.sin(a)*(k-1.5)*15,y+(k%3?4:0),z+Math.cos(a)*(k-1.5)*15);o.scale.set(17,k%3?11:7,17);W.add(o)}}
  return{group:W,groups,segs,inside,clampIn,obst,rects,at,parts:Object.keys(parts).map(k=>k+':'+parts[k].length)}}
