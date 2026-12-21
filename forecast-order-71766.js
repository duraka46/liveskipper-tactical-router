// A forecast identifier is a UTC cycle, not its download/publish clock.
// A revised release of the same cycle is valid; never roll its date back.
const cycle=m=>/^\d{10}$/.test(m?.run_id??'')?Number(m.run_id):null;
const count=m=>m?.steps?.length??m?.steps_count;
export function olderForecast(candidate,current){
 if(!candidate||!current)return false;
 const a=cycle(candidate),b=cycle(current);
 if(a!==null&&b!==null&&a!==b)return a<b;
 if(candidate.run_id!==current.run_id){const x=Date.parse(candidate.init_time),y=Date.parse(current.init_time);return Number.isFinite(x)&&Number.isFinite(y)&&x<y;}
 const x=Date.parse(candidate.published_at),y=Date.parse(current.published_at);
 if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y)return x<y;
 return Number.isFinite(count(candidate))&&Number.isFinite(count(current))&&count(candidate)<count(current);
}
