/* Layered CSS artwork: mouse parallax and optional, permission-based phone tilt. */
(function () {
  'use strict';
  const site=window.AtomBrix=window.AtomBrix||{};
  const root=document.documentElement, scene=document.getElementById('chemistry-scene');
  const periodic=document.getElementById('periodic-silhouette');
  const tiltButton=document.getElementById('tilt-button');
  const ns='http://www.w3.org/2000/svg';
  let enabled=root.dataset.motion!=='off', frame=0, last=0;
  let x=0,y=0,targetX=0,targetY=0,tiltEnabled=false,tiltOrigin=null;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  // A quiet periodic-table silhouette; no game rules or hidden chemistry reveals.
  const rows=[[0,17],[0,1,12,13,14,15,16,17],[0,1,12,13,14,15,16,17],
    Array.from({length:18},(_,i)=>i),Array.from({length:18},(_,i)=>i),
    Array.from({length:18},(_,i)=>i),Array.from({length:18},(_,i)=>i)];
  rows.forEach((columns,row)=>columns.forEach(column=>{
    const rect=document.createElementNS(ns,'rect');
    rect.setAttribute('x',column*26);rect.setAttribute('y',row*26);rect.setAttribute('width','21');rect.setAttribute('height','21');rect.setAttribute('rx','3');rect.setAttribute('fill','none');rect.setAttribute('stroke','currentColor');rect.setAttribute('stroke-width','1.3');periodic.appendChild(rect);
  }));
  for(const layer of scene.querySelectorAll('[data-depth]')) layer.style.setProperty('--depth',layer.dataset.depth);
  function paint(){
    scene.style.setProperty('--px',x.toFixed(4));scene.style.setProperty('--py',y.toFixed(4));
    root.style.setProperty('--bg-x',(x*13).toFixed(2));root.style.setProperty('--bg-y',(y*10).toFixed(2));
  }
  function animate(now){
    frame=0;if(!enabled||document.hidden)return;
    const dt=last?Math.min(64,now-last):16;last=now;
    const factor=1-Math.exp(-dt/125);
    x+=(targetX-x)*factor;y+=(targetY-y)*factor;paint();
    if(Math.abs(targetX-x)+Math.abs(targetY-y)>.001)frame=requestAnimationFrame(animate);
    else last=0;
  }
  function aim(nx,ny){
    if(!enabled)return;targetX=clamp(nx,-1,1);targetY=clamp(ny,-1,1);
    if(!frame){last=0;frame=requestAnimationFrame(animate);}
  }
  document.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!enabled||document.querySelector('dialog[open]'))return;
    aim((event.clientX/innerWidth-.5)*2,(event.clientY/innerHeight-.5)*2);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>aim(0,0));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else aim(0,0);});
  function onOrientation(event){
    if(!tiltEnabled||!enabled||event.beta===null||event.gamma===null||document.hidden)return;
    if(!tiltOrigin)tiltOrigin={beta:event.beta,gamma:event.gamma};
    // Calibrate to how the visitor is holding the phone rather than forcing a flat pose.
    const angle=screen.orientation?.angle||0;
    let tx=(event.gamma-tiltOrigin.gamma)/22,ty=(event.beta-tiltOrigin.beta)/22;
    if(angle===90)[tx,ty]=[ty,-tx];if(angle===270||angle===-90)[tx,ty]=[-ty,tx];
    aim(tx,ty);
  }
  tiltButton.addEventListener('click',async()=>{
    if(!enabled){site.toast?.('Motion is paused. Enable motion to use the tilt effect.');return;}
    if(tiltEnabled){tiltEnabled=false;tiltOrigin=null;window.removeEventListener('deviceorientation',onOrientation);tiltButton.lastChild.textContent='Enable tilt effect';aim(0,0);return;}
    if(!('DeviceOrientationEvent' in window)){site.toast?.('Tilt is not available in this browser. The page works without it.');return;}
    try{
      if(typeof DeviceOrientationEvent.requestPermission==='function'){
        const permission=await DeviceOrientationEvent.requestPermission();
        if(permission!=='granted'){site.toast?.('Tilt permission was not granted. Nothing else is affected.');return;}
      }
      tiltEnabled=true;tiltOrigin=null;window.addEventListener('deviceorientation',onOrientation,{passive:true});
      tiltButton.lastChild.textContent='Disable tilt effect';
      site.toast?.('Tilt enabled where your device supports motion sensors.');
    }catch(_){site.toast?.('Tilt is unavailable here. It may require HTTPS and device permission.');}
  });
  site.scene={setMotion(value){
    enabled=Boolean(value);
    if(!enabled){cancelAnimationFrame(frame);frame=0;last=0;x=y=targetX=targetY=0;paint();}
    else{tiltOrigin=null;aim(0,0);}
  }};
}());
