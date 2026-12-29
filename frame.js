// Vector geometry in units of 1/100 of a cell. A single outline drives the
// metalwork, the animated board clip and the effects clip at every screen size.
function frameGeometry(mask){
  const active=new Set(mask),edges=new Map(),stride=N+1;
  // Trace only exposed edges, keeping the playable cells on the right.
  for(const i of mask){
    const a=row(i)*stride+col(i), b=a+1, c=b+stride, d=a+stride;
    if(!active.has(i-N))edges.set(a,b);
    if(col(i)===N-1||!active.has(i+1))edges.set(b,c);
    if(!active.has(i+N))edges.set(c,d);
    if(!col(i)||!active.has(i-1))edges.set(d,a);
  }
  const vertices=[];
  for(let p=edges.keys().next().value;edges.has(p);){
    vertices.push([p%stride,Math.floor(p/stride)]);
    const next=edges.get(p);
    edges.delete(p);
    p=next;
  }
  const path=[],lights=['',''];
  vertices.forEach(([x,y],i)=>{
    const [px,py]=vertices[(i+vertices.length-1)%vertices.length];
    const [nx,ny]=vertices[(i+1)%vertices.length];
    // Each festive bulb sits halfway along a cell edge, in the enamel band.
    const cx=50*(x+nx)+7*(ny-y),cy=50*(y+ny)-7*(nx-x);
    lights[i%2]+='M'+cx+' '+cy+'h.01';
    const turn=(x-px)*(ny-y)-(y-py)*(nx-x);
    if(!turn)return;
    // Leave room on the inside of each notch for the full width of the rim.
    const r=turn>0?19:34;
    const point=(u,v)=>[100*x+r*(u-x),100*y+r*(v-y)].join(' ');
    path.push((path.length?'L':'M')+point(px,py),
      'A'+r+' '+r+' 0 0 '+(turn>0?1:0)+' '+point(nx,ny));
  });
  const corners=[],pulses=[];
  const middle=mask.filter(i=>col(i)===N/2).map(row);
  for(const lower of [false,true]){
    const outer=mask.filter(i=>row(i)===(lower?N-1:0)).map(col);
    const y=lower?N:0;
    corners.push([Math.min(...outer),y,1,lower?-1:1],[Math.max(...outer)+1,y,-1,lower?-1:1]);
    // On a divided top or bottom (heart, butterfly), use the central ledge.
    const ledge=lower?Math.max(...middle)+1:Math.min(...middle);
    pulses.push({y:100*ledge+(lower?7:-7),width:ledge===y&&outer.length===2?112:158});
  }
  return {d:path.join(' ')+' Z',corners,pulses,lights};
}
const frameShapes=new Map();
function fitFrame(shape){
  const frame=document.querySelector('.frame');
  if(frame.dataset.shape===shape)return;
  if(!frameShapes.has(shape))frameShapes.set(shape,frameGeometry(masks[shape]));
  const {d,corners,pulses,lights}=frameShapes.get(shape);
  frame.dataset.shape=shape;
  document.getElementById('rimGuide').setAttribute('d',d);
  document.querySelector('#playable path').setAttribute('d',d);
  frame.querySelectorAll('.fairyLights path').forEach((el,i)=>el.setAttribute('d',lights[i]));
  frame.querySelectorAll('.corner').forEach((el,i)=>{
    const [x,y,sx,sy]=corners[i];
    el.setAttribute('transform','translate('+x*100+' '+y*100+') scale('+sx+' '+sy+')');
  });
  frame.querySelectorAll('.pulseLine').forEach((el,i)=>{
    const {y,width}=pulses[i];
    el.setAttribute('transform','translate(400 '+y+') scale('+width/180+' .84) translate(-90 -12)');
  });
}
