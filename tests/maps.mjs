const {MAPS,SOLID}=await import('../js/maps.js');
for(const id in MAPS){const m=MAPS[id];const start=m.pos.A;const solidObj=c=>c&&['npc','art','chest'].includes(m.obj[c]?.k);
const s=id=='town1'?m.pos.X:start;const seen=new Set([s+'']);const q=[s];while(q.length){const[x,y]=q.shift();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=m.w||Y>=m.h)continue;const k=X+','+Y;if(seen.has(k))continue;const c=m.at[k];if(SOLID.has(m.t[Y][X])&&!c)continue;seen.add(k);if(!solidObj(c))q.push([X,Y])}}
for(const c in m.pos){if(!m.obj[c])console.log(id,'no obj',c);if(!seen.has(m.pos[c]+''))console.log(id,'unreachable',c,m.pos[c])}
for(const c in m.obj){if(!m.pos[c])console.log(id,'no pos',c);const o=m.obj[c];if(o.k=='exit'&&!MAPS[o.to]?.pos[o.a])console.log(id,'bad exit',c)}
console.log(id,m.w,m.h,[...new Set(m.map.trim().split('\n').map(r=>r.length))].join())}
