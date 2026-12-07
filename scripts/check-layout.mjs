import assert from 'node:assert/strict';
import {nodes,edges} from '../architecture.js';
import {componentGroups,componentLayout,routeConnection} from '../system-layout.js';
const ids=componentGroups.flatMap(g=>g.nodes);
assert.equal(componentGroups.length,5);assert.equal(new Set(ids).size,20);assert.deepEqual([...ids].sort(),nodes.map(n=>n.id).sort());
let routes=0;
for(const phone of [false,true])for(const filter of ['all',...componentGroups.map(g=>g.id)]){
  const layout=componentLayout(filter,phone),boxes=[...layout.boxes.values()];
  assert.equal(boxes.length,filter==='all'?20:4);
  for(const [i,a] of boxes.entries()){
    assert(a.x>=0&&a.y>=0&&a.x+a.w<=layout.width&&a.y+a.h<=layout.height);
    for(const b of boxes.slice(i+1))assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),'Overlapping component cards');
  }
  for(const [a,b] of edges){
    const route=routeConnection(a,b,layout);
    if(!layout.boxes.has(a)||!layout.boxes.has(b)){assert.equal(route,null);continue;}
    assert(route,`No clear route for ${a}→${b}; phone=${phone}, filter=${filter}`);
    for(let i=1;i<route.points.length;i++){
      const p=route.points[i-1],q=route.points[i];assert(p.x===q.x||p.y===q.y,'Connection must be orthogonal');
      for(const card of boxes){
        const crosses=p.x===q.x?p.x>card.x+.01&&p.x<card.x+card.w-.01&&Math.max(p.y,q.y)>card.y+.01&&Math.min(p.y,q.y)<card.y+card.h-.01:p.y>card.y+.01&&p.y<card.y+card.h-.01&&Math.max(p.x,q.x)>card.x+.01&&Math.min(p.x,q.x)<card.x+card.w-.01;
        assert(!crosses,`${a}→${b} crosses card ${card.id}`);
      }
    }
    routes++;
  }
}
console.log(JSON.stringify({ok:true,groups:5,uniqueComponents:20,layouts:12,clearRoutesChecked:routes,checks:'Unique membership, filter coverage, bounds, no overlapping cards and no connections crossing cards'}));
