const $=id=>document.getElementById(id),cv=$('c'),x=cv.getContext('2d');
const COLORS=['#ff6bb5','#35e08a','#ff7a2f','#3d5afe'],SHIP=550;
let px=480,shots=[],foes=[],score=0,lives=5,t=0,on=false,keys={},acc=0,last=0,best=0;
try{best=+localStorage.getItem('shooterBest')||0}catch(e){}
$('h').textContent=best;

function start(){
  px=480;shots=[];foes=[];keys={};score=t=0;lives=5;on=true;
  $('s').textContent=0;$('l').textContent=5;$('menu').hidden=true;$('go').blur();
}
function over(){
  on=false;
  if(score>best){best=score;try{localStorage.setItem('shooterBest',best)}catch(e){}}
  $('h').textContent=best;$('title').textContent='Game over';
  $('msg').textContent=`Your score: ${score}`;
  $('go').textContent='Play again';$('menu').hidden=false;
}
function update(){
  const m=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);
  px=Math.max(30,Math.min(930,px+m*9));
  if(t%12===0)shots.push({x:px,y:SHIP-30});
  if(t%55===0)foes.push({x:40+Math.random()*880,y:-30,c:COLORS[Math.random()*4|0]});
  t++;
  shots.forEach(s=>s.y-=12);
  const speed=1.2+Math.min(score,150)*.012;
  for(const f of foes){
    f.y+=speed;
    const hit=shots.find(s=>!s.dead&&Math.abs(s.x-f.x)<34&&Math.abs(s.y-f.y)<30);
    if(hit){hit.dead=f.dead=true;score++}
    else if(f.y>575||(Math.abs(f.x-px)<52&&Math.abs(f.y-SHIP)<45)){f.dead=true;lives--}
  }
  shots=shots.filter(s=>!s.dead&&s.y>-20);
  foes=foes.filter(f=>!f.dead);
  $('s').textContent=score;$('l').textContent=Math.max(lives,0);
  if(lives<=0)over();
}
function shape(fill){x.fillStyle=fill;x.fill();x.lineWidth=4;x.strokeStyle='#161032';x.stroke()}
function draw(){
  x.fillStyle='#fff4bf';x.fillRect(0,0,960,600);
  for(const s of shots){x.beginPath();x.rect(s.x-5,s.y-12,10,22);shape('#ffd60a')}
  for(const f of foes){
    x.beginPath();x.rect(f.x-25,f.y-25,50,50);shape(f.c);
    x.fillStyle='#161032';x.fillRect(f.x-12,f.y-7,7,11);x.fillRect(f.x+5,f.y-7,7,11);
  }
  x.beginPath();x.moveTo(px,SHIP-32);x.lineTo(px+32,SHIP+28);x.lineTo(px-32,SHIP+28);x.closePath();shape('#3d5afe');
}
function frame(now){
  acc+=Math.min(now-last,100);last=now;
  while(acc>=1000/60){if(on)update();acc-=1000/60}
  draw();requestAnimationFrame(frame);
}
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(on&&k.startsWith('arrow'))e.preventDefault();
  keys[k]=true;
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
addEventListener('blur',()=>keys={});
cv.onpointermove=cv.onpointerdown=e=>{
  const r=cv.getBoundingClientRect();
  if(on)px=Math.max(30,Math.min(930,(e.clientX-r.left)*960/r.width));
};
$('go').onclick=start;
requestAnimationFrame(n=>{last=n;frame(n)});