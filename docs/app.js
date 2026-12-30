'use strict';
const $=id=>document.getElementById(id);
const embed=!!$('full');
const route=location.hash.slice(1);
const id=embed?(/^A[0-4]$/.test(route)?route:'A3'):(/^A[0-9]$/.test(route)?route:'A0');
const index=Number(id[1]), archive=index<5;
window.onhashchange=()=>location.reload();
if(embed){
 $('full').href='./#'+id;
}else if(archive){
 for(let n=0;n<5;n++){
  const a=document.createElement('a');a.href='#A'+n;
  a.textContent='A'+n+' / Z'+n;
  if(n===index)a.className='active';
  $('fleet').append(a);
 }
}else{
 const a=document.createElement('a');a.href='#A0';a.textContent='← Flight archive';
 a.style.flex='none';a.style.padding='8px 14px';$('fleet').append(a);
}
$('title').textContent='Flight '+id+(archive?' / Z'+index:'');
document.title=$('title').textContent+' · Flight Atlas';
const map=L.map('map',{scrollWheelZoom:false,dragging:!embed||!L.Browser.mobile}).setView([37,-121],5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
const line=L.polyline([],{color:embed?'#334fb4':'#103840',weight:4,opacity:.38,dashArray:'5 6'}).addTo(map);
const path=L.polyline([],{color:'#e34d24',weight:4}).addTo(map);
const icon=L.divIcon({className:'pin',iconSize:[32,46],iconAnchor:[16,45],html:'<svg viewBox="0 0 32 46"><path fill="#ea5029" stroke="white" stroke-width="2" d="M16 37Q1 24 1 16a15 15 0 1 1 30 0Q31 24 16 37Z"/><ellipse cx="16" cy="16" rx="6" ry="13" fill="#ffbc71"/><circle cx="16" cy="42" r="4" fill="#103840"/></svg>'});
// A visual cue for descent, not a measured burst event.
const popped=L.divIcon({className:'pin popped',iconSize:[40,46],iconAnchor:[20,45],html:`
<svg viewBox="0 0 40 46" role="img" aria-label="Popped balloon · descent">
 <g stroke="white" stroke-width="1.7" stroke-linejoin="round">
  <path fill="#ea5029" d="M3 15Q4 4 15 3L12 11 8 9 9 16ZM25 2Q35 4 37 15L30 12 28 16 26 9 22 10Z"/>
  <path fill="#ffbc71" d="M20 1l2 12 8-6-5 10 13 2-13 3-5 8-3-9-14-1 12-4-3-10 6 7Z"/>
  <path fill="#ea5029" d="M4 23l9 4-1-7 8 7 6-8 1 8 9-5Q32 32 22 35l2 3h-8l2-3Q8 32 4 23Z"/>
  <circle cx="20" cy="42" r="4" fill="#103840"/>
 </g>
</svg>`});
let points=[],first,last,peak,marker,time,playing=false,stamp,follow=true;
const coord=p=>p.slice(1,3),fmt=h=>Math.round(h).toLocaleString('en-US')+' m';
function draw(t){
 time=Math.min(last,Math.max(first,t));
 let i=points.findIndex(p=>p[0]>time);
 if(i<0)i=points.length;
 const a=points[i-1],b=points[i]||a;
 const u=(time-a[0])/(b[0]-a[0]||1);
 const [lat,lon,h]=[1,2,3].map(k=>a[k]+(b[k]-a[k])*u);
 const xy=[lat,lon];
 const symbol=time>peakTime? popped : icon;
 if(marker.getIcon()!==symbol)marker.setIcon(symbol);
 marker.setLatLng(xy);path.setLatLngs([...points.slice(0,i).map(coord),xy]);
 if(!map.getBounds().contains(xy))map.panTo(xy);
 $('alt').textContent=fmt(h);$('pos').textContent=xy.map(v=>v.toFixed(4)).join(', ');
 const iso=new Date(time*1000).toISOString();
 $('clock').textContent=iso.slice(11,19);$('day').textContent=iso.slice(0,10)+' UTC';
 $('now').textContent=u?'Interpolated · '+(b[0]-a[0])+' s gap':a[4]+' · received fix';
 $('scrub').value=(time-first)/(last-first||1)*10000;
 $('cursor').setAttribute('x',Number($('scrub').value)/10);
}
let raf, inView=false, peakTime;
let wanted=embed&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
function stop(){cancelAnimationFrame(raf);playing=false;$('play').textContent='▶ Play'}
function frame(ts){
 if(!playing)return;
 const speed=embed?(last-first)/Number($('rate').value):parseInt($('rate').value);
 const next=time+Math.max(0,ts-stamp)*speed/1000;
 stamp=ts;
 draw(embed&&next>=last?first+(next-last)%(last-first):next);
 if(!embed&&time>=last)stop();else raf=requestAnimationFrame(frame);
}
function start(){
 if(playing||!points.length||last===first)return;
 follow=false;if(time>=last)draw(first);
 playing=true;stamp=performance.now();$('play').textContent='Ⅱ Pause';raf=requestAnimationFrame(frame);
}
function sync(){
 if(wanted&&inView&&!document.hidden)start();else stop();
}
if(embed){
 new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting&&entry.intersectionRatio>=0.25;sync();
 },{threshold:[0,0.25]}).observe(document.querySelector('main'));
 document.addEventListener('visibilitychange',sync);
}
$('play').onclick=()=>{
 wanted=!playing;
 if(playing)stop();else start();
};
function seek(f){if(!points.length)return;wanted=false;stop();follow=false;draw(first+(last-first)*f)}
$('scrub').oninput=()=>seek(Number($('scrub').value)/10000);
$('chart').onclick=e=>seek(e.offsetX/$('chart').clientWidth);
$('end').onclick=()=>{if(points.length){wanted=false;stop();follow=true;draw(embed?peakTime:last);map.fitBounds(line.getBounds(),{padding:[38,45],maxZoom:12})}};
async function load(){
 try{
 const url='data/'+id+'.json';
 // New commits can be available before Pages finishes deploying.
 let res;
 if(!archive && location.hostname==='liseman.github.io'){
   try{
     res=await fetch('https://raw.githubusercontent.com/liseman/balloon-flights/main/docs/'+url+'?minute='+Math.floor(Date.now()/60000),{signal:AbortSignal.timeout(8000)});
   }catch{}
 }
 if(!res?.ok)res=await fetch(url,{cache:'no-store'});
 if(!res.ok)throw Error();
 const rows=await res.json();
 const data=archive?rows:rows.filter(p=>p[4]===id);
 if(data.length<points.length)return;
 if(!data.length){
 $('state').textContent='AWAITING ASCENT';$('hint').textContent='Waiting for '+id+' to climb above 1,000 ft ASL. Reports are collected about every five minutes. This page refreshes automatically.';return;
 }
 const changed=points.length!==data.length;
 points=data;first=points[0][0];last=points.at(-1)[0];
 const age=Math.max(0,Math.floor((Date.now()/1000-last)/60));
 $('state').textContent=archive?'ARCHIVE · 14 DEC 2026':(age<=15?'LIVE':'LAST SIGNAL')+' · '+age+' min ago';
 if(!changed)return;
 const top=points.reduce((a,b)=>a[3]>=b[3]?a:b);
 peakTime=top[0];peak=top[3];$('peak').textContent=fmt(peak);
 $('hint').textContent=points.length+' fixes · Peak by '+top[4]+' at '+new Date(top[0]*1000).toISOString().slice(11,19)+' UTC. '+(archive?'A and Z reports merged in time order; pairing inferred from matching trajectories.':'GitHub checks telemetry about every 5 minutes. Publication may lag. Select Latest to resume following.');
 line.setLatLngs(points.map(coord));
 if(!marker)marker=L.marker(coord(points[0]),{icon,alt:'Balloon'}).addTo(map);
 const coords=points.map(p=>[(p[0]-first)/(last-first||1)*1000,99-p[3]/peak*96].join(',')).join(' ');
 $('chart').innerHTML='<polygon points="0,100 '+coords+' 1000,100" fill="#e0f1e9"/><polyline points="'+coords+'" fill="none" stroke="#13736a" stroke-width="2.5" vector-effect="non-scaling-stroke"/><rect id="cursor" width="3" height="100" fill="#e15832"/>';
 $('play').disabled=$('scrub').disabled=last===first;
 if(embed){
   $('state').textContent='FLIGHT REPLAY · 14 DEC 2026';
   $('hint').textContent='Combined '+id+' / Z'+index+' GPS reports · Peak recorded by '+top[4]+'. Motion between fixes is estimated. Final descent withheld.';
   const fit=()=>{map.invalidateSize();map.fitBounds(line.getBounds(),{padding:[24,40],maxZoom:12,animate:false})};
   fit();new ResizeObserver(fit).observe($('map'));
   draw(first);sync();return;
 }
 if(follow)$('end').click();else draw(time);
 }catch(e){$('state').textContent='REFRESH FAILED · RETRYING';console.error(e);if(embed)setTimeout(load,30000)}
}
load();if(!embed)setInterval(load,60000);
