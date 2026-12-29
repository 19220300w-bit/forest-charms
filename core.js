const N=8, size=N*N, ids=Array.from({length:size},(_,i)=>i);
const row=i=>i>>3, col=i=>i&7, near=i=>[i-8,i+8,col(i)?i-1:-1,col(i)<7?i+1:-1].filter(k=>k>=0&&k<size);
const pairs=ids.flatMap(i=>near(i).filter(j=>j>i).map(j=>[i,j]));
const lines=[...ids.slice(0,N).map(y=>ids.slice(y*N,y*N+N)),...ids.slice(0,N).map(x=>ids.filter(i=>col(i)===x))];
const squares=ids.filter(i=>row(i)<7&&col(i)<7).map(i=>[i,i+1,i+8,i+9]);
const patterns=ids.map(()=>[]);
for(const l of lines) for(let n=0;n<6;n++){let a=l.slice(n,n+3);for(const i of a) patterns[i].push(a.filter(j=>j!==i))}
for(const a of squares)for(const i of a)patterns[i].push(a.filter(j=>j!==i));
const previous=patterns.map((a,i)=>a.filter(p=>p.every(j=>j<i)));
function rng(seed){
 return ()=>{seed=seed+0x6D2B79F5|0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
function shuffle(a,r=Math.random){for(let i=a.length-1;i>0;i--){let k=Math.floor(r()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a}
function tile(c,h=0,s=''){return {c,h,s}}
// Holes are permanent boundaries, distinct from nulls awaiting gravity.
const hole=t=>t?.c===-1;
const blocked=t=>hole(t)||!!t.h;
function fresh(locks,k=6,r=Math.random,mask=ids){
 let b=[];
 for(const i of ids){
 if(!mask.includes(i)){b.push(tile(-1));continue}
 let c=Math.floor(r()*k);
 while(!locks[i]&&previous[i].some(p=>p.every(j=>!b[j].h&&b[j].c===c)))c=(c+1)%k;
 b.push(tile(c,locks[i]||0))
 }
 return b
}
function swap(b,i,j){[b[i],b[j]]=[b[j],b[i]]}
function matched(b,i){
 for(const pat of patterns[i]){
 let ok=true;for(const j of pat){if(b[j].h||b[j].c!==b[i].c){ok=false;break}}
 if(ok)return true
 }return false
}
function moves(b){
 const a=[];
 for(const [i,j] of pairs){
 if(blocked(b[i])||blocked(b[j]))continue;
 if(b[i].s||b[j].s){a.push([i,j]);continue}
 if(b[i].c===b[j].c)continue;
 swap(b,i,j);if(matched(b,i)||matched(b,j))a.push([i,j]);swap(b,i,j)
 }
 return a
}
function formations(b){
 const groups=[];
 function add(cells,kind){
 let g={cells:new Set(cells),parts:[{cells,kind}]};
 for(let i=groups.length-1;i>=0;i--){
 const old=groups[i];
 if(cells.some(k=>old.cells.has(k))){
 for(const k of old.cells)g.cells.add(k);
 g.parts.push(...old.parts);groups.splice(i,1)
 }
 }
 groups.push(g)
 }
 for(const l of lines){
 let start=0;
 for(let q=1;q<=N;q++){
 if(q===N||blocked(b[l[q]])||blocked(b[l[start]])||b[l[q]].c!==b[l[start]].c){
 if(q-start>=3)add(l.slice(start,q),l[1]-l[0]===1?'row':'col');
 start=q
 }
 }
 }
 for(const a of squares)if(a.every(i=>!blocked(b[i])&&b[i].c===b[a[0]].c))add(a,'fly');
 for(const g of groups){
 const {parts:p}=g;
 const longest=p.reduce((a,v)=>a.cells.length>=v.cells.length?a:v);
 g.s=longest.cells.length>=5?'rain':p.some(v=>v.kind==='row')&&p.some(v=>v.kind==='col')?'boom':longest.cells.length===4?longest.kind:'';
 g.center=[...g.cells].find(i=>p.filter(t=>t.cells.includes(i)).length>1)??longest.cells[Math.floor(longest.cells.length/2)]
 }
 return groups
}
