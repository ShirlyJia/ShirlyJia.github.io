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
 const canvas=document.querySelector('.skier'), hero=document.querySelector('.prologue');
 const control=hero.querySelector('.player'), label=control.querySelector('span');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let progress=reduce.matches?1:.15, frame=0, last=0, playing=!reduce.matches, visible=true;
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
   if(last)progress=Math.min(1,progress+Math.min(55,time-last)/5200);
   last=time;
   const t=.15+.85*(1-(1-(progress-.15)/.85)**1.38);
   paintRun(canvas,t);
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
   if(progress>=1)progress=.15;
   playing=!playing;
   schedule();
 });

 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('visibilitychange',schedule);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(hero);
 paintRun(canvas,progress);schedule();

 const field=document.querySelector('.register .matrix-field');
 const cells=Array.from(field.querySelectorAll('i'));
 const stream=document.createElement('canvas');
 stream.className='drift';
 stream.setAttribute('aria-hidden','true');
 document.body.append(stream);
 const ctx=stream.getContext('2d');
 const clamp=x=>Math.max(0,Math.min(1,x));
 let width=0,height=0,coords,grid,buffer,replay,bufferPosition;
 const rand=n=>{const v=Math.sin(n*482.1+17)*43818.617;return v-Math.floor(v)};
 function measure(){
   width=innerWidth;height=innerHeight;
   let d=Math.min(devicePixelRatio,1.65);
   stream.width=width*d;stream.height=height*d;
   ctx.setTransform(d,0,0,d,0,0);
   const player=control.getBoundingClientRect();
   replay={x:player.left,y:player.top+scrollY+player.height/2};
   const sky=canvas.getBoundingClientRect();grid=field.getBoundingClientRect();
   bufferPosition=scrollY;
   buffer=grid.top+scrollY+grid.height*.5-height*.52;
   coords=cells.map((cell,i)=>{
     const r=cell.getBoundingClientRect();
     const u=rand(i+14),v=rand(i+119),q=rand(i+803);
     const sx=sky.x+(.35+u*.65)*sky.width;
     const sy=sky.y+scrollY+sky.height*(.80-.28*u+.065*Math.sin(u*5)+(v-.48)*.19);
     return {sx,sy,dx:r.left+r.width/2,dy:r.top+r.height/2+scrollY,r:r.width/2,u,v,q};
   });
   flow();
 }
 function flow(){
   const y=scrollY,p=clamp((y-10)/(buffer-10));
   const active=!reduce.matches&&width>760&&p>0&&p<1;
   stream.hidden=!active;
   const alpha=reduce.matches||width<=760?1:clamp((p-.91)/.09);
   const val=String(alpha);
   if(field.style.opacity!==val)field.style.opacity=val;
   if(!active)return;
   ctx.clearRect(0,0,width,height);
   const opacity=clamp(10*p)*(1-alpha);
   ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink');
   for(const {sx,sy,dx,dy,r,u,v,q} of coords){
     let f=clamp((p-.18*q)/.69);
     const smooth=f*f*(3-2*f),curl=Math.sin(f*Math.PI);
     const x=sx+(dx-sx)*smooth+curl*width*((q-.45)*.09+.053*Math.sin(v*6+f*3));
     const yy=sy+(dy-sy)*smooth+curl*height*(u-.42)*.26-y;
     const clear = x < replay.x-25 ? 1 : clamp((Math.abs(yy+y-replay.y)-22)/33);
     const labelClearance = clamp((grid.bottom+bufferPosition+30-y-yy)/15);
     ctx.globalAlpha=opacity*(.33+.67*smooth)*clear*labelClearance;
     ctx.beginPath();ctx.arc(x,yy,.65+smooth*(r-.65),0,2*Math.PI);ctx.fill()
   }
   ctx.globalAlpha=1;
 }
 function changed(){if(!frameScroll)frameScroll=requestAnimationFrame(()=>{frameScroll=0;flow()})}
 let frameScroll=0;
 addEventListener('scroll',changed,{passive:true});
 addEventListener('resize',measure,{passive:true});
 new ResizeObserver(measure).observe(field);
 new ResizeObserver(measure).observe(hero);
 document.fonts.ready.then(measure);
 reduce.addEventListener('change',()=>{
   if(reduce.matches){progress=1;playing=false;paintRun(canvas,1);schedule()}
   measure();
 });
 measure();
})();
