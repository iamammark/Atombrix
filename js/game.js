/* Canvas renderer, desktop keyboard controls and the tap-to-expand mobile view. */
(function () {
  'use strict';
  const site = window.AtomBrix = window.AtomBrix || {};
  const host = document.getElementById('mini-host');
  const canvas = document.getElementById('blocks-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.AtomBrixEngine) { host.hidden = true; return; }
  const engine = new AtomBrixEngine.BlockEngine(window.ATOMBRIX_CONFIG.game);
  const dialog = document.getElementById('game-dialog');
  const stage = document.getElementById('expanded-stage');
  const help = document.getElementById('mini-help');
  const announcer = document.getElementById('game-announcer');
  let motion = document.documentElement.dataset.motion !== 'off';
  // Reduced-motion visitors still see a discoverable, stationary block.
  if (!motion && engine.active) { engine.active.y = 2; engine.planAuto(); }
  let overlayPaused = false, expanded = false, closing = false, windowBlurred = false;
  let frameID = 0, lastTime = 0, width = 128, height = 154, dpr = 1;
  let visual = {id:0, x:0, y:0}, sprites = {}, holdDelay = 0, holdRepeat = 0;
  const mobileQuery = matchMedia('(max-width: 800px), (pointer: coarse)');
  const palettes = {
    dark: {I:'#75d9e3',O:'#ebc775',T:'#b9a1e8',J:'#899cdb',L:'#e7b381',S:'#8dd5b3',Z:'#e899ad'},
    light:{I:'#3f9aaf',O:'#be9645',T:'#9a7ab9',J:'#829acb',L:'#cc9b6d',S:'#67a98b',Z:'#c57b90'}
  };
  function roundRect(c,x,y,w,h,r) {
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  }
  function createSprites() {
    const palette = palettes[document.documentElement.dataset.theme] || palettes.dark;
    sprites = {};
    const cw=width/engine.cols, ch=height/engine.rows;
    for (const type of Object.keys(palette)) {
      const tile=document.createElement('canvas'); tile.width=Math.ceil(cw*dpr); tile.height=Math.ceil(ch*dpr);
      const c=tile.getContext('2d'); c.scale(dpr,dpr);
      const gap=Math.max(.8,cw*.07), w=cw-gap*2, h=ch-gap*2;
      roundRect(c,gap,gap,w,h,Math.min(3,cw*.14)); c.fillStyle=palette[type]; c.fill();
      const shine=c.createLinearGradient(0,0,cw,ch); shine.addColorStop(0,'rgba(255,255,255,.28)'); shine.addColorStop(.5,'rgba(255,255,255,.02)'); shine.addColorStop(1,'rgba(0,0,0,.1)');
      c.fillStyle=shine; c.fill(); c.strokeStyle='rgba(255,255,255,.17)'; c.lineWidth=.6; c.stroke();
      sprites[type]=tile;
    }
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width=rect.width; height=rect.height; dpr=Math.min(window.devicePixelRatio || 1,2.5);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0); createSprites(); render(0);
  }
  function paintCell(type,x,y,alpha=1,scale=1) {
    if (!sprites[type]) return;
    const cw=width/engine.cols,ch=height/engine.rows;
    ctx.globalAlpha=alpha;
    ctx.drawImage(sprites[type],x*cw+(1-scale)*cw/2,y*ch+(1-scale)*ch/2,cw*scale,ch*scale);
    ctx.globalAlpha=1;
  }
  function render(dt) {
    ctx.clearRect(0,0,width,height);
    const progress=engine.phase==='clearing' ? Math.min(1,engine.clearClock/engine.clearMs) : 0;
    const fade=engine.phase==='clearing' ? 1-Math.pow(progress,1.5) : 1;
    for (let y=0;y<engine.rows;y++) for (let x=0;x<engine.cols;x++) {
      if (engine.board[y][x]) paintCell(engine.board[y][x],x,y,fade,1-progress*.13);
    }
    if (progress && engine.clearRows.length && progress<.6) {
      ctx.fillStyle=document.documentElement.dataset.theme==='light' ? '#318da2' : '#dbffff';
      ctx.globalAlpha=Math.sin(progress/.6*Math.PI)*.45;
      for (const y of engine.clearRows) ctx.fillRect(0,y*height/engine.rows,width,height/engine.rows);
      ctx.globalAlpha=1;
    }
    const a=engine.active;
    if (a) {
      if (visual.id!==a.id) visual={id:a.id,x:a.x,y:a.y};
      const easing=dt ? 1-Math.exp(-dt/40) : 1;
      visual.x+=(a.x-visual.x)*easing; visual.y+=(a.y-visual.y)*easing;
      if (engine.mode==='manual') {
        const ghostY=engine.landingY(), cw=width/engine.cols,ch=height/engine.rows;
        if (ghostY>a.y) {
          ctx.strokeStyle=document.documentElement.dataset.theme==='light'?'rgba(25,87,112,.32)':'rgba(174,239,247,.25)';
          ctx.lineWidth=1;
          for (let y=0;y<a.matrix.length;y++) for(let x=0;x<a.matrix[y].length;x++) if(a.matrix[y][x]) {
            roundRect(ctx,(a.x+x)*cw+1,(ghostY+y)*ch+1,cw-2,ch-2,2);ctx.stroke();
          }
        }
      }
      for (let y=0;y<a.matrix.length;y++) for(let x=0;x<a.matrix[y].length;x++) if(a.matrix[y][x]) paintCell(a.type,visual.x+x,visual.y+y,1);
    }
  }
  function running() {
    return !document.hidden && !overlayPaused && !closing && !(windowBlurred && engine.mode==='manual') && (motion || engine.mode==='manual');
  }
  function refreshState() {
    engine.paused=!running();
    if (running() && !frameID) { lastTime=0; frameID=requestAnimationFrame(frame); }
    else if (!running()) { cancelAnimationFrame(frameID); frameID=0; render(0); }
  }
  function frame(now) {
    frameID=0;
    if (!running()) { engine.paused=true; return; }
    const dt=lastTime ? Math.min(80,now-lastTime) : 16.667; lastTime=now;
    engine.paused=false; engine.tick(dt); render(dt);
    for (const event of engine.drainEvents()) {
      if (event.type==='reset' && engine.mode==='manual') {
        announcer.textContent=event.reason==='row'?'Row complete. The board is starting fresh.':'A fresh board. Keep playing.';
      }
    }
    frameID=requestAnimationFrame(frame);
  }
  function startManual() {
    if (overlayPaused) return;
    engine.setMode('manual'); host.classList.add('is-playing');
    help.textContent='← → move · ↑ rotate · Space drop · Esc leave';
    host.setAttribute('aria-label','Block game active. Arrow keys to move and rotate, Space to drop, Escape to return to autoplay.');
    announcer.textContent='Game active. Complete one row to reset the entire board.';
    refreshState();
  }
  function resumeAuto() {
    engine.setMode('auto'); host.classList.remove('is-playing');
    help.textContent='Enter to play · Esc to leave'; updateHostLabel();
    refreshState();
  }
  function updateHostLabel() {
    if (!host.classList.contains('is-playing')) host.setAttribute('aria-label', mobileQuery.matches ? 'Tap to expand and play the background block game.' : 'Background block game. Press Enter to play with the keyboard.');
  }
  function syncScrollLock() {
    document.documentElement.classList.toggle('modal-open',Boolean(document.querySelector('dialog[open]')));
  }
  function openMobile() {
    if (expanded || closing) return;
    const source=canvas.getBoundingClientRect();
    expanded=true; stage.appendChild(canvas); dialog.showModal(); syncScrollLock();
    startManual(); resize();
    const target=canvas.getBoundingClientRect();
    if (motion && target.width) {
      canvas.animate([
        {transformOrigin:'0 0', transform:`translate(${source.x-target.x}px,${source.y-target.y}px) scale(${source.width/target.width},${source.height/target.height})`,opacity:.5},
        {transformOrigin:'0 0',transform:'translate(0,0) scale(1)',opacity:1}
      ],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    document.getElementById('close-game').focus({preventScroll:true});
  }
  function finishClose() {
    if (!expanded) return;
    stopHolding(); expanded=false; closing=false; host.insertBefore(canvas,host.querySelector('.mobile-play-hint'));
    syncScrollLock(); resize(); resumeAuto(); host.focus({preventScroll:true});
  }
  function closeMobile() {
    if (!expanded || closing) return;
    closing=true; stopHolding(); refreshState();
    if (!motion) { dialog.close(); return; }
    const source=canvas.getBoundingClientRect(), target=host.getBoundingClientRect();
    const animation=canvas.animate([
      {transformOrigin:'0 0',transform:'translate(0,0) scale(1)',opacity:1},
      {transformOrigin:'0 0',transform:`translate(${target.x-source.x}px,${target.y-source.y}px) scale(${target.width/source.width},${target.height/source.height})`,opacity:.65}
    ],{duration:220,easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});
    animation.finished.catch(()=>{}).then(()=>{animation.cancel();dialog.close();});
  }
  function perform(action) {
    if (engine.mode!=='manual' || engine.paused) return;
    if(action==='left') engine.move(-1,0);
    if(action==='right') engine.move(1,0);
    if(action==='rotate') engine.rotate();
    if(action==='down') engine.move(0,1);
    if(action==='drop') engine.hardDrop();
  }
  function stopHolding() { clearTimeout(holdDelay);clearInterval(holdRepeat);holdDelay=holdRepeat=0; }
  const actionKeys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'rotate',ArrowDown:'down',' ':'drop'};
  document.addEventListener('keydown',event=>{
    const target=event.target;
    if(target.matches('input,textarea,select') || target.isContentEditable) return;
    if(event.key==='Enter' && target===host && !expanded) {
      event.preventDefault(); mobileQuery.matches ? openMobile() : startManual(); return;
    }
    if(engine.mode!=='manual' || !(target===host || expanded) || overlayPaused) return;
    if(event.key==='Escape') { event.preventDefault(); expanded?closeMobile():resumeAuto(); return; }
    if(expanded && target.closest('button') && (event.key===' ' || event.key==='Enter')) return;
    const action=actionKeys[event.key];
    if(action) { event.preventDefault(); if(!event.repeat || (action!=='rotate'&&action!=='drop')) perform(action); }
  });
  host.addEventListener('click',()=>{ mobileQuery.matches ? openMobile() : host.focus({preventScroll:true}); });
  host.addEventListener('blur',()=>{ if(!expanded && engine.mode==='manual') resumeAuto(); });
  document.getElementById('close-game').addEventListener('click',closeMobile);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeMobile();});
  dialog.addEventListener('close',finishClose);
  for(const button of document.querySelectorAll('[data-game-action]')) {
    button.addEventListener('pointerdown',event=>{
      if(event.button && event.button!==0) return;
      event.preventDefault();stopHolding();const action=button.dataset.gameAction;perform(action);
      button.setPointerCapture(event.pointerId);
      if(['left','right','down'].includes(action)) holdDelay=setTimeout(()=>{holdRepeat=setInterval(()=>perform(action),85);},190);
    });
    button.addEventListener('click',event=>{if(event.detail===0) perform(button.dataset.gameAction);});
    for(const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type,stopHolding);
  }
  document.addEventListener('visibilitychange',()=>{stopHolding();refreshState();});
  window.addEventListener('blur',()=>{windowBlurred=true;stopHolding();refreshState();});
  window.addEventListener('focus',()=>{windowBlurred=false;refreshState();});
  window.addEventListener('resize',resize,{passive:true});
  mobileQuery.addEventListener('change',()=>{updateHostLabel();if(expanded&&!mobileQuery.matches)closeMobile();});
  if(window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  new MutationObserver(()=>{createSprites();render(0);}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  site.game={
    setMotion(value){motion=Boolean(value);refreshState();},
    setOverlayPaused(value){overlayPaused=Boolean(value);stopHolding();refreshState();},
    snapshot:()=>engine.snapshot(),
    // Useful for accessible keyboard entry and local integration tests; no data is saved.
    startManual, resumeAuto,
    isExpanded:()=>expanded
  };
  updateHostLabel();resize();refreshState();
}());
