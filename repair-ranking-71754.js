// The nonnegative coast preference only changes ranking. Evaluate its exact
// value lazily, in score order, without dropping any possible beam winner.
// Tie order reproduces the original stable Array.sort on full scores.
export function selectRanked(pool,limit,scoreCoast,distinct){
 const compare=(a,b)=>a.score-b.score||a.index-b.index;
 for(let i=0;i<pool.length;i++)pool[i].index=i;
 pool.sort(compare);
 const ready=[],selected=[];
 function push(p){let i=ready.length;ready.push(p);while(i){const j=(i-1)>>1;if(compare(ready[j],p)<=0)break;ready[i]=ready[j];i=j;}ready[i]=p;}
 function pop(){const a=ready[0],p=ready.pop();if(ready.length){let i=0;while(i*2+1<ready.length){let j=i*2+1;if(j+1<ready.length&&compare(ready[j+1],ready[j])<0)j++;if(compare(p,ready[j])<=0)break;ready[i]=ready[j];i=j;}ready[i]=p;}return a;}
 let i=0;
 while((i<pool.length||ready.length)&&selected.length<limit){
  // When the next lower bound equals the best fully scored row, preserve
  // its original insertion order as part of the comparison key.
  if(i<pool.length&&(!ready.length||compare(pool[i],ready[0])<=0)){
   const p=pool[i++];scoreCoast(p);push(p);continue;
  }
  const p=pop();if(selected.every(q=>distinct(q,p)))selected.push(p);
 }
 return selected;
}
