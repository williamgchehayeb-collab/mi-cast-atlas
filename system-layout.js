// Purpose-based groups retain the runtime information on each component card.
export const componentGroups=[
  {id:'workspace',title:'Workspace & access',short:'Workspace',description:'The app, sign-in and account boundaries',nodes:['app','bridge','auth','database']},
  {id:'capture',title:'Recording & conversation',short:'Recording',description:'Capture, transcription and the AI co-host',nodes:['record','speech','cohost','ai']},
  {id:'media',title:'Media & recovery',short:'Media',description:'Originals, cloud saves and interrupted work',nodes:['upload','local','jobs','storage']},
  {id:'visuals',title:'Clips & visuals',short:'Visuals',description:'Choose moments, plan edits and find assets',nodes:['review','visuals','assets','background']},
  {id:'delivery',title:'Preview & delivery',short:'Delivery',description:'Review, render and deliver the finished clip',nodes:['editor','preview','render','host']}
];

export function componentLayout(filter='all',phone=false){
  const groups=filter==='all'?componentGroups:componentGroups.filter(g=>g.id===filter);
  const boxes=new Map(),sections=[];
  groups.forEach((group,index)=>{
    let section;
    if(phone)section={x:12,y:12+index*496,w:336,h:476,columns:1};
    else if(groups.length===1)section={x:16,y:24,w:1168,h:194,columns:4};
    else if(index===4)section={x:16,y:676,w:1168,h:194,columns:4};
    else section={x:16+(index%2)*600,y:24+Math.floor(index/2)*326,w:568,h:300,columns:2};
    section={...section,...group,number:componentGroups.indexOf(group)+1};
    sections.push(section);
    const pad=phone?14:16,gap=phone?12:16,header=phone?72:68;
    const w=(section.w-2*pad-(section.columns-1)*gap)/section.columns,h=phone?88:96;
    group.nodes.forEach((id,i)=>boxes.set(id,{id,group:group.id,x:section.x+pad+(i%section.columns)*(w+gap),y:section.y+header+Math.floor(i/section.columns)*(h+gap),w,h}));
  });
  return {width:phone?360:1200,height:phone?groups.length*496+4:groups.length===1?242:894,sections,boxes};
}

// Route visible connections through open corridors rather than across other cards.
export function routeConnection(a,b,layout){
  const gap=6;
  const ports=p=>[
    {x:p.x+p.w,y:p.y+p.h/2,ox:p.x+p.w+gap,oy:p.y+p.h/2,dir:1},
    {x:p.x,y:p.y+p.h/2,ox:p.x-gap,oy:p.y+p.h/2,dir:1},
    {x:p.x+p.w/2,y:p.y,ox:p.x+p.w/2,oy:p.y-gap,dir:2},
    {x:p.x+p.w/2,y:p.y+p.h,ox:p.x+p.w/2,oy:p.y+p.h+gap,dir:2}
  ];
  const from=layout.boxes.get(a),to=layout.boxes.get(b);if(!from||!to)return null;
  const obstacles=[...layout.boxes.values()].map(p=>({x:p.x-4,y:p.y-4,w:p.w+8,h:p.h+8}));
  const headers=layout.sections.map(s=>({x:s.x+8,y:s.y+4,w:s.w-16,h:51}));
  obstacles.push(...headers);
  const xs=new Set([2,layout.width-2]),ys=new Set([2,layout.height-2]);
  for(const p of layout.boxes.values()){
    xs.add(p.x-gap);xs.add(p.x+p.w+gap);xs.add(p.x+p.w/2);
    ys.add(p.y-gap);ys.add(p.y+p.h+gap);ys.add(p.y+p.h/2);
  }
  for(const h of headers){xs.add(h.x-2);xs.add(h.x+h.w+2);ys.add(h.y-2);ys.add(h.y+h.h+2);}
  const xx=[...xs].sort((a,b)=>a-b),yy=[...ys].sort((a,b)=>a-b),nx=xx.length;
  const inside=(x,y)=>obstacles.some(o=>x>o.x&&x<o.x+o.w&&y>o.y&&y<o.y+o.h);
  const valid=yy.flatMap(y=>xx.map(x=>!inside(x,y)));
  const blocked=(x1,y1,x2,y2)=>obstacles.some(o=>x1===x2
    ?x1>o.x&&x1<o.x+o.w&&Math.max(y1,y2)>o.y&&Math.min(y1,y2)<o.y+o.h
    :y1>o.y&&y1<o.y+o.h&&Math.max(x1,x2)>o.x&&Math.min(x1,x2)<o.x+o.w);
  const index=p=>yy.indexOf(p.oy)*nx+xx.indexOf(p.ox);
  const starts=ports(from).filter(p=>!inside(p.ox,p.oy)),ends=ports(to).filter(p=>!inside(p.ox,p.oy));
  if(!starts.length||!ends.length)return null;
  const goals=new Map(ends.map(p=>[index(p),p]));
  const heuristic=(x,y)=>Math.min(...ends.map(p=>Math.abs(p.ox-x)+Math.abs(p.oy-y)));
  const heap=[];
  const push=s=>{heap.push(s);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p].rank<=s.rank)break;heap[i]=heap[p];i=p;}heap[i]=s;};
  const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let c=2*i+1;if(c+1<heap.length&&heap[c+1].rank<heap[c].rank)c++;if(heap[c].rank>=last.rank)break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;};
  const best=new Map();
  for(const port of starts){const at=index(port),s={at,dir:port.dir,cost:gap,rank:gap+heuristic(port.ox,port.oy),prev:null,port};best.set(at*3+port.dir,gap);push(s);}
  let found;
  while(heap.length){
    const current=pop();if(current.cost!==best.get(current.at*3+current.dir))continue;
    if(goals.has(current.at)){found=current;break;}
    const ix=current.at%nx,iy=Math.floor(current.at/nx),x=xx[ix],y=yy[iy];
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const tx=ix+dx,ty=iy+dy;if(tx<0||tx>=nx||ty<0||ty>=yy.length)continue;
      const at=ty*nx+tx;if(!valid[at])continue;
      if(blocked(x,y,xx[tx],yy[ty]))continue;
      const dir=dx?1:2,cost=current.cost+Math.abs(xx[tx]-x)+Math.abs(yy[ty]-y)+(dir===current.dir?0:20),key=at*3+dir;
      if(cost>=(best.get(key)??Infinity))continue;
      best.set(key,cost);push({at,dir,cost,rank:cost+heuristic(xx[tx],yy[ty]),prev:current,port:current.port});
    }
  }
  if(!found)return null;
  const target=goals.get(found.at),points=[{x:target.x,y:target.y}];
  for(let s=found;s;s=s.prev)points.push({x:xx[s.at%nx],y:yy[Math.floor(s.at/nx)]});
  points.push({x:found.port.x,y:found.port.y});points.reverse();
  // Remove collinear points so the saved SVG stays small and legible.
  const simple=points.filter((p,i)=>!i||i===points.length-1||!((points[i-1].x===p.x&&p.x===points[i+1].x)||(points[i-1].y===p.y&&p.y===points[i+1].y)));
  return {points:simple,path:simple.map((p,i)=>`${i?'L':'M'}${p.x},${p.y}`).join(' ')};
}
