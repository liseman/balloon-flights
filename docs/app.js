'use strict';
const $=id=>document.getElementById(id);
const route=location.hash.slice(1);
const id=/^A[0-9]$/.test(route)?route:'A0';
const index=Number(id[1]), archive=index<5;
window.onhashchange=()=>location.reload();
if(archive){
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
const map=L.map('map',{scrollWheelZoom:false}).setView([37,-121],5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
const line=L.polyline([],{color:'#103840',weight:4,opacity:.38,dashArray:'5 6'}).addTo(map);
const path=L.polyline([],{color:'#e34d24',weight:4}).addTo(map);
const icon=L.divIcon({className:'pin',iconSize:[32,46],iconAnchor:[16,45],html:'<svg viewBox="0 0 32 46"><path fill="#ea5029" stroke="white" stroke-width="2" d="M16 37Q1 24 1 16a15 15 0 1 1 30 0Q31 24 16 37Z"/><ellipse cx="16" cy="16" rx="6" ry="13" fill="#ffbc71"/><circle cx="16" cy="42" r="4" fill="#103840"/></svg>'});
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
 marker.setLatLng(xy);path.setLatLngs([...points.slice(0,i).map(coord),xy]);
 if(!map.getBounds().contains(xy))map.panTo(xy);
 $('alt').textContent=fmt(h);$('pos').textContent=xy.map(v=>v.toFixed(4)).join(', ');
 const iso=new Date(time*1000).toISOString();
 $('clock').textContent=iso.slice(11,19);$('day').textContent=iso.slice(0,10)+' UTC';
 $('now').textContent=u?'Interpolated · '+(b[0]-a[0])+' s gap':a[4]+' · received fix';
 $('scrub').value=(time-first)/(last-first||1)*10000;
 $('cursor').setAttribute('x',Number($('scrub').value)/10);
}
function stop(){playing=false;$('play').textContent='▶ Play'}
function frame(ts){
 if(!playing)return;
 draw(time+(ts-stamp)*parseInt($('rate').value)/1000);stamp=ts;
 if(time>=last)stop();else requestAnimationFrame(frame);
}
$('play').onclick=()=>{
 if(playing)return stop();
 follow=false;if(time>=last)draw(first);
 playing=true;stamp=performance.now();$('play').textContent='Ⅱ Pause';requestAnimationFrame(frame);
};
function seek(f){if(!points.length)return;stop();follow=false;draw(first+(last-first)*f)}
$('scrub').oninput=()=>seek(Number($('scrub').value)/10000);
$('chart').onclick=e=>seek(e.offsetX/$('chart').clientWidth);
$('end').onclick=()=>{if(points.length){stop();follow=true;draw(last);map.fitBounds(line.getBounds(),{padding:[38,45],maxZoom:12})}};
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
 peak=top[3];$('peak').textContent=fmt(peak);
 $('hint').textContent=points.length+' fixes · Peak by '+top[4]+' at '+new Date(top[0]*1000).toISOString().slice(11,19)+' UTC. '+(archive?'A and Z reports merged in time order; pairing inferred from matching trajectories.':'GitHub checks telemetry about every 5 minutes. Publication may lag. Select Latest to resume following.');
 line.setLatLngs(points.map(coord));
 if(!marker)marker=L.marker(coord(points[0]),{icon,alt:'Balloon'}).addTo(map);
 const coords=points.map(p=>[(p[0]-first)/(last-first||1)*1000,99-p[3]/peak*96].join(',')).join(' ');
 $('chart').innerHTML='<polygon points="0,100 '+coords+' 1000,100" fill="#e0f1e9"/><polyline points="'+coords+'" fill="none" stroke="#13736a" stroke-width="2.5" vector-effect="non-scaling-stroke"/><rect id="cursor" width="3" height="100" fill="#e15832"/>';
 $('play').disabled=$('scrub').disabled=last===first;
 if(follow)$('end').click();else draw(time);
 }catch(e){$('state').textContent='REFRESH FAILED · RETRYING';console.error(e)}
}
load();setInterval(load,60000);
