// One immutable simulation, exact arithmetic and exact command durations.
// This trie saves only successful nonterminal commands. Final commands,
// gate crossings, failed integrations and traced/audited paths are never
// cached. Bound memory; saturation clears only reuse, not search work.
const exact=n=>Object.is(n,-0)?'-0':String(n);
const token=c=>c.mode+':'+exact(c.s)+':'+exact(c.m);
export function makeReplayCache(origin,limit=24000){
 let root={p:origin,total:0,children:new Map()},size=0,hits=0,steps=0;
 return {
  resume(plan){
   if(size>=limit){root={p:origin,total:0,children:new Map()};size=0;}
   let node=root,i=0;
   for(;i<plan.length-1;i++){const child=node.children.get(token(plan[i]));if(!child)break;node=child;hits++;}
   return {node,i,p:node.p,total:node.total};
  },
  remember(node,c,p,total){
   steps++;if(!node||size>=limit)return null;
   const k=token(c),old=node.children.get(k);if(old)return old;
   const next={p,total,children:new Map()};node.children.set(k,next);size++;return next;
  },
  stats:()=>({prefixHits:hits,integratedCommands:steps})
 };
}
