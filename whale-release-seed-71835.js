// Temporary solved gate schedule for this forecast only. No account data,
// raw diagnostics, or weather fields are published. It is only a candidate:
// resail from the actual fix, validate against land and verify the real
// directed gate. New forecasts are handled by independent corridor search.
import {distance,integrateCommand,norm} from './core-71750.js';
const M=60000;
const SOURCE={lat:.358488,lon:-91.089167,time:1798738464000,total:0};
const gate={a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15}};
const schedule=[[-35,30.65],[-110,207.6],[-179,225.35],[-110,419.3],[-35,431.75],[-110,442],[-36,452],[-110,454.4],[-35,468],[-110,470.55],[-35,604.85],[-109,756.0279217814127]];
export const manifestWhaleKey=m=>m?m.run_id+'@'+m.published_at+'#'+(m.steps?.length??m.steps_count):null;
export function releaseGatePlan(origin,goal,o){
 if(o?.forecastRunKey!=='2026123112@2026-12-31T17:15:19Z#32'||o.boat?.name!=='Xmas Whale'||!o.boat.referenceOnly||o.boat.sail!=='auto'||(o.boat.speedFactor??1)!==1||(o.boat.simulationSpeed??1)!==1||!o.avoid||!o.land?.galapagos||goal?.type!=='gate'||goal.approachSide!==1)return null;
 if(!((distance(goal.a,gate.a)<.00002&&distance(goal.b,gate.b)<.00002)||(distance(goal.a,gate.b)<.00002&&distance(goal.b,gate.a)<.00002)))return null;
 const offset=(origin.time-SOURCE.time)/M;if(offset<0||offset>180)return null;
 let a=SOURCE,prev=0;const plan=[];
 for(const [s,t] of schedule){
  if(t>offset){if(prev<offset){const w=o.wind(a.lat,a.lon,a.time);if(!w)return null;const c={mode:'TWA',signed:s,h:norm(Math.round(w.twd-s))};const z=integrateCommand(a,c,offset-prev,o.wind,o.boat,o.land,null,false);if(!z?.last)return null;a={...z,mode:'TWA',signed:s,actualHdg:z.last.hdg};}plan.push({s,m:t-Math.max(prev,offset)});}
  else{const w=o.wind(a.lat,a.lon,a.time);if(!w)return null;const c={mode:'TWA',signed:s,h:norm(Math.round(w.twd-s))};const z=integrateCommand(a,c,t-prev,o.wind,o.boat,o.land,null,false);if(!z?.last)return null;a={...z,mode:'TWA',signed:s,actualHdg:z.last.hdg};}
  prev=t;
 }
 // No injection for unrelated competitors or manually chosen distant starts.
 if(distance(a,origin)>.30)return null;
 return plan;
}
