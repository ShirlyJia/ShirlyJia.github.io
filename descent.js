// Three sheets, drawn as a succession of rows. Shared coordinates with the scroll transition.
function paintPages(canvas, progress) {
 const context=canvas.getContext('2d');
 const {sin,cos,PI,min,max}=Math;
 const mix=x=>x<0?0:x>1?1:x*x*(3-2*x);
 const grain=k=>{const x=sin(k*246.7+833)*50544.01; return x-Math.floor(x)};
 const tau=PI*2, t=progress, t0=1-t;
 const ink='#152731',rubric='#ce3516',paper='#faf9f5';
 context.setTransform(canvas.width/1000,0,0,canvas.height/950,0,0);
 context.clearRect(0,0,1000,950);
 const point=(u,v,k)=>{
  let phase=t0*3.8+u*tau*.88+k*.46-v*1.36;
  const x=196+697*u+285*v+18*cos(phase+v*3)+16*k;
  const y=449-227*u+184*v+117*k
           +sin(phase+1.85)*90+cos(phase*1.6+v*1.3)*36+44*sin(4.3*v-3*u+k*.64)
           +t0*(k-1)*40;
  return [x,y];
 };
 const disk=(x,y,r)=>{context.moveTo(x+r,y);context.arc(x,y,r,0,tau)};
 for(let k=2;k>=0;k--){
  const R=40,C=89;
  // Opaque paper separates each plane at the folds.
  context.beginPath();
  for(let j=0;j<=C;j++)context.lineTo(...point(j/C,0,k));
  for(let j=0;j<=R;j++)context.lineTo(...point(1,j/R,k));
  for(let j=C;j>=0;j--)context.lineTo(...point(j/C,1,k));
  for(let j=R;j>=0;j--)context.lineTo(...point(0,j/R,k));
  context.closePath();
  context.fillStyle=paper;context.globalAlpha=.85;context.fill();
  context.globalAlpha=.24;context.lineWidth=.72;context.strokeStyle=ink;context.stroke();
  for(let i=0;i<=R;i++){
   const v=i/R;
   context.fillStyle=ink;
   context.beginPath();
   for(let j=0;j<=C;j++){
    const u=j/C,seed=k*12561+i*127+j,[x,y]=point(u,v,k);
    const drift=1-mix((t-.04-u*.21-k*.04)/.34);
    const grainX=grain(seed),grainY=grain(seed+980);
    const r=1.25+.87*(.5+.5*sin(4.8*u-3*v+t0*3+k))+.5*v;
    const a=drift*(.2+1.8*u+v)*26;
    disk(x+(grainX-.5)*a,y+(grainY-.5)*a,max(.32,r*(.4+grainY*.9)));
   }
   context.globalAlpha=.86-k*.12;
   context.fill();
  }
  // Fine alignment marks follow the folds. One row is traced in vermilion.
  for(let i=0;i<=R;i+=5){
   context.beginPath();
   for(let j=0;j<=C;j++)context.lineTo(...point(j/C,i/R,k));
   context.strokeStyle=ink;context.globalAlpha=.19;context.lineWidth=.67;context.stroke();
  }
  if(!k){
   const v=.6, u0=.06+.458*mix(min(1,t/.96));
   let [x,y]=point(u0,v,k);
   context.globalAlpha=.94;context.strokeStyle=rubric;context.lineWidth=1.9;context.beginPath();
   for(let j=0;j<=160;j++)context.lineTo(...point(j*u0/160,v,k));
   context.stroke();context.globalAlpha=1;
   context.fillStyle=paper;context.beginPath();disk(x,y,17);context.fill();
   context.strokeStyle=rubric;context.lineWidth=1;context.stroke();
   context.fillStyle=rubric;context.beginPath();disk(x,y,9);context.fill();
  }
 }
 context.globalAlpha=1;
}

// The slopes and trails share a 1000 by 950 coordinate space.
function paintRun(canvas, progress, spray = 1) {
 const ctx = canvas.getContext('2d');
 const {cos,sin,hypot,PI,abs,min,max,exp} = Math;
 const n = 196, m = n*3, t = progress*m;
 const segments = [
   [1004,-110,915,127,464,114,452,217],
   [452,217,436,341,814,292,815,410],
   [815,410,817,520,536,503,401,672],
 ];
 const locate = u => {
   const k = min(2,max(0,Math.floor(u/n))),v=u/n-k,q=1-v, a=segments[k];
   const f=i=>a[i]*q**3+3*a[i+2]*v*q*q+3*a[i+4]*v*v*q+a[i+6]*v**3;
   const x=f(0),y=f(1),dx=3*((a[2]-a[0])*q*q+2*(a[4]-a[2])*q*v+(a[6]-a[4])*v*v),dy=3*((a[3]-a[1])*q*q+2*(a[5]-a[3])*q*v+(a[7]-a[5])*v*v);
   const d=hypot(dx,dy);return [x,y,dx/d,dy/d,.31+.69*(u/m)**1.5]
 };
 const blue='#162631',ice='#faf9f5';
 ctx.setTransform(canvas.width/1000,0,0,canvas.width/1000,0,0);
 ctx.clearRect(0,0,1000,952);
 ctx.lineJoin='round';ctx.lineCap='round';
 const stroke=(a,b,width,col)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()};
 const dot=(p,r,col)=>{ctx.beginPath();ctx.arc(p[0],p[1],r,0,2*PI);ctx.fillStyle=col;ctx.fill()};
 const path=[];
 for(let k=0;k<t+1;k++)path.push(locate(min(k,t)));
 // Snow compressed under each edge. The wake widens as the camera gets closer.
 for(const off of [-6,6]){
   for(const [delta,w,color] of [[0,4,'rgba(255,255,255,.78)'],[.6,1.5,'rgba(31,59,78,.58)'],[-1.4,.6,'rgba(49,69,81,.24)']]){
     ctx.beginPath();
     path.forEach(([x,y,dx,dy,z],k)=>{
       let q=(off+delta)*z;
       ctx.lineTo(x-dy*q,y+dx*q);
       if(k%32===31||k===path.length-1){
         ctx.lineWidth=w*z+.22;ctx.strokeStyle=color;ctx.stroke();
         ctx.beginPath();ctx.moveTo(x-dy*q,y+dx*q)
       }
     })
   }
 }
 let seed=87989;
 const rnd=()=> (seed=Math.imul(16807,seed)>>>0)/4294967296;
 for(let i=0;i<2100;i++){
   const r=rnd(),s=rnd()-.5,side=rnd()>.58?-1:1,rad=rnd()**2,air=rnd(),chance=rnd();
   const k=i<1550?Math.floor(r*m):Math.floor(t-r*43);
   if(k<0||k>=t)continue;
   const [x,y,dx,dy,z]=path[k];
   const age=t-k, puff=k<30?0:Math.min(age/16,1)*exp(-age/34)*spray;
   const offset=z*side*(6+s*6+s*abs(s)*(5+puff*207)+air*4);
   ctx.globalAlpha=(.2+.62*rad)*(i<1550?.6:puff);
   dot([x-offset*dy,y+offset*dx-puff*air*17],(.25+rad*(.78+1.6*puff))*z,chance<.45?blue:'#ffffff');
 }
 ctx.globalAlpha=1;
 const [x,y,dx,dy,size]=locate(t),back=locate(max(0,t-10)),front=locate(t+10);
 const bank=Math.tanh((back[2]*front[3]-back[3]*front[2])*3.1);
 // Local coordinates are in metres along the fall line, across it and above the snow.
 const h=1-abs(bank)*.21,scale=45*size;
 for(const shade of [true,false]){
   const map=(a,b,z)=>[x+scale*(dx*a-dy*b+(shade?.94:0)*z),y+scale*((dy*a+dx*b)*.89+(shade?.48:-.63)*z)];
   const line=(a,b,w,col)=>stroke(a,b,scale*w,shade?'#2b4656':col);
   const joint=(a,r,col)=>dot(a,scale*r,shade?'#2b4656':col);
   ctx.save();ctx.globalAlpha=shade?.22:1;
   const lean=.63*bank;
   const hip=map(-.05,lean*.57,.76*h),chest=map(.19,lean,1.14*h);
   for(const s of [-1,1]) {
     const side=.146*s,step=bank*s*.12;
     const front=map(.94+step,side,.04),tail=map(-.77+step,side,0);
     line(tail,front,.061,blue);line(map(.75+step,side,.02),front,.048,'#bb3522');
     const ankle=map(step,side,.13),knee=map(.21+step,side+lean*.36,.43*h);
     line(ankle,knee,.144,'#1e2b36');line(knee,hip,.182,s===1?'#1e2833':'#303e4b');
     line(map(step-.09,side,.07),map(step+.15,side,.05),.1,'#111b25');
     if(!shade)line(map(step-.04,side,.15),map(step+.04,side,.13),.037,'#d7dcdb');
   }
   const red='#cf351b',vivid='#f1461c';
   for(const s of [-1,1]){
     const shoulder=map(.15,lean+s*.18,1.09*h),elbow=map(.085,lean+s*.36,.86*h),
     hand=map(.4-bank*s*.15,lean*.91+s*.59,(.81+bank*s*.06)*h),tip=map(-.47,lean+s*.82,.015);
     line(tip,hand,.028,blue);joint(tip,.043,blue);line(shoulder,elbow,.151,s===1?red:'#af2519');
     line(elbow,hand,.124,s===1?vivid:red);joint(hand,.078,blue)
   }
   line(hip,chest,.438,'#a62014');line(map(-.13,lean*.55,.81*h),chest,.374,red);
   line(map(.01,lean*.69+.095,.9*h),map(.1,lean+.089,1.17*h),.18,vivid);
   const neck=map(.22,lean,1.2*h);joint(neck,.154,'#932117');
   const helmet=map(.32,lean*.96,1.36*h);
   joint(helmet,.159,blue);
   if(!shade){joint([helmet[0]-.05*scale,helmet[1]-.05*scale],.095,'#354552');joint([helmet[0]-.07*scale,helmet[1]-.094*scale],.037,'#8c9a9d')}
   ctx.restore();
 }
}

(() => {
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 function animate(hero,canvas,paint,start,duration){

 const control=hero.querySelector('.player'), label=control.querySelector('span');
 let progress=reduce.matches?1:start, frame=0, last=0, playing=!reduce.matches, visible=false;
 const mode=()=>progress>=1?'end':playing?'running':'paused';
 function update(){
   const lang=document.documentElement.lang==='zh-CN'?1:0;
   const words={end:['Replay','重播'],running:['Pause','暂停'],paused:['Play','播放']};
   control.dataset.mode=mode();
   label.textContent=words[mode()][lang];
 }
 function draw(time){
   frame=0;
   if(!playing||!visible||document.hidden)return;
   if(last)progress=Math.min(1,progress+Math.min(55,time-last)/duration);
   last=time;
   const t=start+(1-start)*(1-(1-(progress-start)/(1-start))**1.38);
   paint(canvas,t);
   if(progress===1){playing=false;update();return}
   frame=requestAnimationFrame(draw);
 }
 function schedule(){
   if(frame)cancelAnimationFrame(frame);last=0;
   if(visible&&playing&&!document.hidden)frame=requestAnimationFrame(draw);
   update();
 }
 control.hidden=false;
 control.addEventListener('click',()=>{
   if(progress>=1)progress=start;
   playing=!playing;
   schedule();
 });

 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('visibilitychange',schedule);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(hero);
 paint(canvas,progress);schedule();

 reduce.addEventListener('change',()=>{
   if(reduce.matches){progress=1;playing=false;paint(canvas,1);schedule()}
 });
 }
 const hero=document.querySelector('.prologue');
 if(hero)animate(hero,document.querySelector('.leaves'),paintPages,0,6100);
 const leisure=document.querySelector('.leisure');
 if(leisure)animate(leisure,leisure.querySelector('.skier'),paintRun,.15,5200);
})();
