(() => {
  // Coordinates are in local drawing units. Only the carpet gets a new frame.
  const strip=document.getElementById('kitties');
  const random=rng(Date.now());
  const mix=(a,b,q)=>a+(b-a)*q;
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const hold=(t,d,fade)=>ease(t/fade)*ease((d-t)/fade);
  const pi=Math.PI,tau=2*pi,{sin,cos}=Math, paths=new Map();
  const ink='#100e1c',cream='#fff6de';
  let ctx,w,h,scale,ratio,frame,span,scene,lastTime;
  function fill(color,stroke,width){
    if(color){ctx.fillStyle=color;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  function oval(x,y,a,b,col,line,lw=1,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,tau);fill(col,line,lw)
  }
  function shape(d,c,line,lw=1){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(c){ctx.fillStyle=c;ctx.fill(p)}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.stroke(p)}
  }
  function grad(y1,y2,...colors){
    const stops=ctx.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>stops.addColorStop(i/(colors.length-1),color));return stops;
  }
  function face(white,t,look,sleep){
    const fur=grad(-18,12,'#635169','#272237','#181321','#0c0a19');
    const milk=grad(-6,15,'#ffffff','#fff9e8','#e7d4c4');
    const silhouette=white?'M-14 -5 Q-17 -14 -16 -20 Q-12 -20 -5 -14 Q1 -16 7 -13 Q12 -18 17 -19 L15 -6 L18 0 L16 0 L19 5 L16 5 L17 8 L13 8 Q10 13 5 12 L3 14 Q-6 15 -12 10 L-16 11 L-15 8 L-20 7 L-17 5 L-20 2 L-17 1 L-18 -2Z':'M-16 -6 Q-16 -9 -19 -16 Q-13 -17 -8 -13 Q-1 -17 4 -15 L3 -16 L7 -14 Q12 -16 16 -20 Q19 -14 16 -7 L19 -2 L17 -2 Q20 0 20 5 L18 4 L18 8 L15 8 Q15 11 10 13 L10 11 Q7 16 0 16 L2 14 Q-3 17 -7 15 L-10 16 L-10 13 Q-16 13 -16 9 L-19 9 L-18 6 L-20 4 L-18 2 L-20 2 Q-20 -2 -16 -6 Z';
    shape(silhouette,fur,'#ffd69abe',1.25);
    shape((white?'M-15 -18Q-11 -17 -8 -12L-14 -9Z':'M-17 -15Q-12 -15 -10 -12L-14 -9Z')+' M9 -12Q12 -16 16 -17L14 -9Z','#a56678');
    shape('M-14 -9L-15 -14L-10 -9L-12 -12L-8 -10 M11 -10L14 -14L13 -10L15 -12L14 -8','#e8adc188');
    shape('M-15 -6Q-8 -14 0 -13L-4 -11L0 -11L-8 -9L-5 -11Z','#91809a55');
    shape('M-18 2L-12 1L-16 4L-12 4L-15 6L-18 6L-16 4Z','#80687f66');
    if(white)shape('M3 -13 C6 -9 3 -3 8 1 Q13 4 16 2 L15 4 L18 5 L14 6 L16 8 L12 8 Q8 13 4 12 L2 14 Q-6 15 -12 10 L-16 11 L-14 8 L-18 7 L-14 6 L-16 4 Q-11 5 -7 3 Q0 2 2 -4Z',milk);
    const blink=Math.max(sleep,Math.pow(Math.max(0,cos(t*1.79+(white?1.9:.23))),350));
    ctx.save();
    ctx.translate(-2.7*look,0);
    for(const right of [false,true]){
      const x=right?10:-4.5,y=white?-1.9:-1.7,r=white?4.25:5.7;
      ctx.save();ctx.translate(x,y);
      if(blink>.88){
        shape('M-4 0 Q0 4 4 0',null,white?'#ffcc94':'#ffe88e',1.35);
        ctx.restore();continue;
      }
      ctx.scale(right?mix(.91,1,look):1,(1-.91*blink)*(white ? 0.93:1)*(1+.08*look));
      oval(0,0,r+.75,r+.75,ink);
      oval(0,0,r,r,grad(-r,r,white?'#95733c':'#989039',white?'#ffe37d':'#fff690',white?'#e8993e':'#c2e045'));
      oval(.86*(1-look),-.25,r*.72,r*.82,'#0e0b18');
      oval(.3,-r*.5,r*.275,r*.275,'#fff');
      oval(2.8,r*.31,.65,.65,'#fffcf4');
      ctx.restore();
    }
    ctx.restore();
    ctx.save();ctx.translate(-2.7*look,0);
    if(!white){
      oval(-.6,6.4,4.8,3.2,'#2a2134');oval(6.9,6.4,4.7,3.2,'#2a2134');
    }
    shape('M3 6 Q2 9 0 8 M3 6Q4 9 6 8',null,white?'#774453':'#cea4a7',.9);
    shape('M.2 4 Q3 2.8 6 4 Q5.5 6 3.2 6.5 Q1.1 5.8 .2 4',white?'#ec8887':'#ad7380',ink,.6);
    if(white)oval(1.4,4,.95,.8,'#352134');
    else if(sleep<.3)shape('M1 10Q3 14 5 10Z','#f39997');
    ctx.restore();
    shape('M-6 6 Q-14 4 -22 6 M-5 7 Q-15 7 -21 11 M10 6Q17 3 23 4 M10 7Q17 6 23 8',null,'#fff4d9b0',.62);
  }
  function leg(white,front,far,x,y,cycle,speed,motion,curl){
    // Stance speed matches ground speed. In flight the toes fold and swing forward.
    const p=(cycle+(front ? 0.48:0)+(far ? 0.13:0)+1)%1;
    const down=.335, v=(p-down)/(1-down);
    const step=p<down?speed*(down*.5-p):(-speed*down*.5*cos(pi*v)-speed*.156*sin(tau*v));
    const lift=p<down?0:Math.pow(sin(pi*v),1.42)*motion;
    const footX=(front?15:-11)+step*motion+(far?4:-2)*(1-motion)+curl*(front?5:8),footY=-3.2-lift*(front?7.7:6.6);
    const wristX=footX-(front ? 0.9:4.1)-lift*2.5,wristY=footY-4.6;
    const elbowX=(x+wristX)*.5+(front?-3:5.4)*(1+.64*lift), elbowY=y*.42+wristY*.58;
    const outer=white?(far?'#a28a95':'#e5ccba'):ink, inner=white?(far?'#cbbecc':cream):(far?'#17111f':'#2c2236');
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(elbowX,elbowY,wristX,wristY);ctx.lineTo(footX,footY);
    fill(null,outer,8.5);fill(null,inner,6.2);
    oval(footX+1.35,footY,5.15,3.12,inner,outer,.6,-lift*.28);
    if(!far)oval(footX+2,footY-1,2.9,.7,white?'#fff':'#b388806e');
  }
  function runner(white,x,t,travel,{rest=0,curl=0,look=0,creep=0,jump=0}={}){
    ctx.save();ctx.translate(x,h/scale-3);
    const stride=white?68:62;
    const cycle=(travel/stride+(white ? 0.57:.03))%1,a=tau*cycle;
    const motion=1-rest;
    const bounce=sin(2*a-2.21)*motion, hop=cos(a-.15)*motion, stretch=sin(a-.82)*motion;
    const rearX=-10-2.9*stretch+4*curl,chest=13+2.65*stretch;
    const rearY=-19.5-bounce*2.25+2.5*hop+5*curl+.7*rest*sin(t*3.1);
    const shoulder=-22-bounce*2.3-2.5*hop+6*curl+6*creep-2*look;
    oval(0,1,27-bounce*1.4-3*curl,2.5,'#220c1968');
    ctx.translate(0,-jump);
    // A continuous plumose tail with a delayed wave at its tip.
    const wiggle=sin(t*3.4);
    const tip=mix(-38+7.4*wiggle+3*sin(a-1),-5,curl);
    ctx.beginPath();ctx.moveTo(rearX,rearY);
    ctx.bezierCurveTo(-30,rearY+5,-33,mix(-41+8*wiggle,-6,curl),-48+24*curl,tip);
    for(const [col,sw] of [['#ffda9680',13.8],[ink,12.2],['#231b2f',9.7],['#43344a',5]])fill(null,col,sw);
    ctx.beginPath();ctx.moveTo(-48+24*curl,tip-4.4);ctx.quadraticCurveTo(-40+20*curl,tip-7,-32+13*curl,tip+5);fill(null,'#a18284',1.3);
    leg(white,false,true,rearX,rearY,cycle,stride,motion,curl);
    leg(white,true,true,chest,shoulder,cycle,stride,motion,curl);
    ctx.beginPath();ctx.moveTo(rearX-10,rearY-4);
    ctx.bezierCurveTo(rearX-3,rearY-20,1,shoulder-8-stretch*3,chest+6,shoulder-12);
    ctx.bezierCurveTo(chest+21,shoulder-5,chest+13,shoulder+15,chest,shoulder+12);
    ctx.bezierCurveTo(1,shoulder+12,rearX+8,rearY+14,rearX-5,rearY+9);
    ctx.quadraticCurveTo(rearX-15,rearY+6,rearX-10,rearY-4);
    fill(grad(-36,-7,'#604e66','#2c2437','#171021','#0b0c1a'),'#ffdaa575',1.2);
    if(white){
      ctx.beginPath();ctx.moveTo(rearX-9,rearY+2);
      ctx.quadraticCurveTo(1,-10,chest+8,shoulder-5);
      ctx.quadraticCurveTo(chest+9,shoulder+13,chest,shoulder+12);
      ctx.quadraticCurveTo(rearX+2,rearY+16,rearX-9,rearY+5);
      fill('#e6d6ce');
    }
    leg(white,false,false,rearX,rearY+1,cycle,stride,motion,curl);
    oval(rearX,rearY+1,9,9.55,grad(rearY-9,rearY+9,'#3b3148','#251c30',white?'#d6bda8':'#251c30'));
    leg(white,true,false,chest,shoulder,cycle,stride,motion,curl);
    if(curl>0){
      // The plume wraps around the tucked paws as the cat settles.
      ctx.beginPath();ctx.moveTo(-24,-6);
      ctx.quadraticCurveTo(-23+15*curl,-2,-24+35*curl,-5+sin(t*2));
      fill(null,ink,11*curl);fill(null,'#392943',7*curl);fill(null,'#83607c',1.5*curl);
    }
    ctx.save();ctx.translate(chest,shoulder);
    shape('M-8 -8 L0 -16 L14 -15 L17 -1 L14 0 L16 5 L11 4 L12 8 L8 7 L5 13 L2 10 L0 12 L-4 6 L-6 7 L-6 2 L-10 4 L-8 -2 L-13 1Z',white?grad(-10,11,'#ebcebf','#fffdf0','#f1ddbe'):grad(-9,10,'#130e1c','#362838','#1a1324'));
    ctx.translate(9.2-8*look-6*curl,-11.4+.85*motion*cos(2*a)+11*curl+2*creep);
    const tilt=white ? 0.032*sin(a):-.12+.13*sin(t*2.32)+.047*sin(a);
    ctx.rotate(mix(tilt,.22*sin(t*2.1),look)+curl*.2);
    face(white,t,look,curl);ctx.restore();ctx.restore();
  }
  function ball(x,t){
    ctx.save();ctx.translate(x,h/scale-3);
    oval(0,.5,10,2.1,'#40102189');
    ctx.translate(0,-8.3-1.6*Math.abs(sin(t*4.5)));
    shape('M-4 5 Q-8 11 -15 7 Q-19 4 -23 6',null,'#e44747',1.9);
    ctx.rotate(t*7.9);oval(0,0,8.3,8.3,'#d81e41','#ffbc86',1.15);
    shape('M-7 2 Q-5 -4 3 -7 M-6 5 Q-3 -1 6 -5 M-2 7 Q0 1 7 -2 M-6 -4 L-1 -6 M2 3 L6 4 M0 5 L3 6',null,'#ff8680',1.4);
    ctx.restore();
  }
  // Draw in two passes so the cat can duck behind the front of the box.
  function parcel(x,amount,front,paws){
    if(amount<=0)return;
    ctx.save();ctx.translate(x,h/scale-3+amount*-24);
    if(!front){
      shape('M-27 0L-19 -7H29L23 0Z','#677811','#f1ff67',1.4);
      shape('M-27 0L-34 -7L-24 -13L-19 -7Z M23 0L29 -7L36 -3L29 3Z','#d4ef18','#fff894',1);
    }else{
      shape('M-27 0H23V24H-27Z',grad(0,25,'#f4ff31','#c5e508','#96bc04'),'#dffe18');
      shape('M23 0L29 -7V17L23 24Z','#92b900','#e1fb13');
      shape('M-7 6H3Q5 6 5 8V18Q5 20 3 20H-7Q-9 20 -9 18V8Q-9 6 -7 6','#16272c');
      shape('M-6 12L1 9L-3 12L2 12L-6 15L0 14L-2 17M-2 9V17',null,'#e2ff1e',.95);
      if(paws>0){
        for(const side of [-1,1]){
          ctx.save();ctx.translate(-2+side*13,-1-3*(1-paws));
          ctx.scale(paws,paws);
          oval(0,0,6,5.6,grad(-4,6,'#fff','#fff7df','#d8bab3'),'#b49197',.65);
          shape('M-2 2L-2 4M1 2L1 4',null,'#a99189',.8);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
  function dreaming(x,t,amount){
    for(let i=0;i<2;i++){
      const q=(t*.55+i*.5)%1;
      ctx.save();ctx.translate(x+4*sin(q*pi),h/scale-39-q*17);
      ctx.globalAlpha=amount*sin(q*pi);
      ctx.scale(.7+q,.7+q);
      shape('M0 0H6L0 6H6',null,'#ffe7a0',1.6);
      ctx.restore();
    }
  }

  // Each pass starts and ends off screen. Shuffle the little stories without
  // repeating any until all four have played. Their clock never touches the board.
  const stories=[];
  const pauses={run:0,look:3.6,box:5.3,nap:6.8,chase:0};
  const speed=64;
  function nextPass(first){
    let kind='run';
    if(!first&&scene.kind==='run'){
      if(!stories.length)stories.push(...shuffle(['look','nap','box','chase'],random));
      kind=stories.pop();
    }
    const dir=first?1:-scene.dir;
    const stop=pauses[kind];
    const half=(span/2+139)/speed+(stop ? 0.35:0);
    const duration=kind==='chase'?half+(span/2+305)/118:half*2+stop;
    const whiteFirst=!first&&(kind==='run'?!scene.whiteFirst:scene.whiteFirst);
    scene={kind,dir,whiteFirst,half,stop,duration,time:first?half-.46:0};
  }
  // Integrate acceleration in the first 0.7s of a departure. Reversing it
  // eases the paws to a stop without sliding during the standing pose.
  function advance(s){
    if(s<=0)return 0;
    return speed*(s<.7?s*s/1.4:s-.35);
  }
  function paint(){
    const {dir,kind,half,stop,time:t}=scene;
    const s=t-half,center=span/2;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    ctx.translate(dir<0?w:0,0);ctx.scale(scale*dir,scale);
    ctx.lineJoin=ctx.lineCap='round';
    if(kind==='run'){
      const mid=center+speed*s;
      const lead=mid+57+3*sin(2*t);
      runner(scene.whiteFirst,lead,t,lead);
      runner(!scene.whiteFirst,mid-59-6*sin(1.4*t),t,mid);
      ball(lead+59+3*sin(3*t),t);
      return;
    }
    if(kind==='chase'){
      // A black cat crouches, closes the gap and pounces. Both dash off.
      const stalk=ease((s+1.55)/.7)*(1-ease((s-.8)/.46));
      const leap=sin(pi*ease((s-.76)/.72));
      const creepTime=Math.max(0,Math.min(s+1.55,2.6));
      const lead=center+59+speed*s-48*creepTime+54*Math.max(s-1.05,0);
      const rear=lead-118+27*ease((s+1.55)/2.6)-25*ease((s-1.2)/.95);
      runner(true,lead,t,lead);
      runner(false,rear,t,rear,{creep:stalk,jump:leap*6});
      return;
    }
    const mid=center+advance(s-stop)-advance(-s);
    const rest=hold(s+.7,stop+1.4,.7);
    if(kind==='look'){
      const lead=center+97+speed*s;
      runner(true,lead,t,lead);
      ball(lead+59,t);
      runner(false,mid-10,t,mid,{rest,look:hold(s+.32,stop+.64,.66)});
    }else if(kind==='nap'){
      for(const white of [false,true]){
        const x=mid+(white?45:-45);
        const curl=hold(s-(white ? 0.58:0),stop-.58,1.12);
        runner(white,x,t,x,{rest,curl});
        if(curl>.5)dreaming(x+21,t+(white ? 0.67:0),2*curl-1);
      }
    }else{
      const box=center+53,amount=hold(s+2.4,stop+4.8,.72);
      parcel(box,amount,false,0);
      const tuck=hold(s+.53,stop+1.06,.78);
      const peek=hold(s-.38,stop-.8,.64);
      const paws=hold(s-1,stop-2,.27);
      const hop=sin(pi*hold(s+.84,stop+1.68,.57))*6;
      ctx.save();
      ctx.translate(0,tuck*64);
      runner(true,mid+43,t,mid,{rest,look:tuck,jump:hop});
      ctx.restore();
      if(peek>0){
        ctx.save();
        ctx.translate(box-2,h/scale-3-peek*(38+sin(t*3)));
        ctx.rotate(.12*sin(t*2.4));
        oval(0,16,17,11,cream);
        face(true,t,.93,0);
        ctx.restore();
      }
      parcel(box,amount,true,paws);
      runner(false,mid-55,t,mid,{rest,look:hold(s-1.6,2.7,.48)});
    }
  }
  function animate(now){
    if(lastTime!=null)scene.time+=(now-lastTime)/1000;
    lastTime=now;
    if(scene.time>=scene.duration)nextPass(false);
    paint();
    frame=requestAnimationFrame(animate);
  }
  function resize(){
    const box=strip.getBoundingClientRect();
    cancelAnimationFrame(frame);
    lastTime=null;
    if(!box.width||!box.height){
      scene=null;
      if(ctx)strip.width=strip.height=0;
      return;
    }
    ctx=ctx||strip.getContext('2d');
    if(!ctx)return;
    w=box.width;h=box.height;ratio=Math.min(3,devicePixelRatio||1);
    strip.width=Math.round(w*ratio);strip.height=Math.round(h*ratio);
    scale=Math.min(h/64,document.getElementById('board').clientWidth/352);
    if(!scale)return;
    const width=w/scale;
    if(!scene||Math.abs(span-width)>1){
      span=width;
      nextPass(true);
    }
    frame=requestAnimationFrame(animate);
  }
  new ResizeObserver(resize).observe(strip);
  resize();
})();
