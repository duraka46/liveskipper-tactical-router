// Gates default to the entire finite A-B line, for start, intermediate,
// and finish marks alike. An explicit buoy selection remains available.
export function pointValue(p){return {lat:p?.lat===''||p?.lat==null?NaN:Number(p.lat),lon:p?.lon===''||p?.lon==null?NaN:Number(p.lon)}}
export function gatePassMode(p){return ['a','b'].includes(p.passMode)?p.passMode:'line'}
export function target(p){return p.type==='gate'?{type:'gate',a:pointValue(p.a),b:pointValue(p.b),role:p.role}:pointValue(p)}
export function routingTarget(p){const g=target(p);if(g.type==='gate'){const mode=gatePassMode(p);if(mode!=='line')return {...g[mode],buoy:true};}return g}
export function newGate(role){return {type:'gate',role,passMode:'line',a:{lat:'',lon:''},b:{lat:'',lon:''}}}
export function freeAllGates(points){let n=0;for(let p of points)if(p.type==='gate'&&gatePassMode(p)!=='line'){p.passMode='line';n++}return n}
export function markSettings(points){return points.map(p=>p.type==='gate'?{...target(p),passMode:gatePassMode(p)}:target(p))}
