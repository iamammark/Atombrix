/* UI only. Email addresses are never sent, logged, persisted or silently collected. */
(function () {
  'use strict';
  const site=window.AtomBrix=window.AtomBrix||{};
  const root=document.documentElement,config=window.ATOMBRIX_CONFIG;
  const wishlist=document.getElementById('wishlist-dialog');
  const toast=document.getElementById('toast');
  const motionButton=document.getElementById('motion-toggle');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let toastTimer=0,wishlistTrigger=null;
  const savePreference=(key,value)=>{try{localStorage.setItem(key,value);}catch(_){/* Optional preferences only. */}};
  site.toast=function(message){
    clearTimeout(toastTimer);toast.querySelector('span').textContent=message;toast.hidden=false;
    toastTimer=setTimeout(()=>{toast.hidden=true;},5000);
  };
  function applyTheme(theme,persist=false){
    root.dataset.theme=theme;
    document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#080f1b':'#f4f7fb';
    for(const button of document.querySelectorAll('[data-set-theme]')) button.setAttribute('aria-pressed',String(button.dataset.setTheme===theme));
    if(persist)savePreference('atombrix.theme',theme);
  }
  for(const button of document.querySelectorAll('[data-set-theme]'))button.addEventListener('click',()=>applyTheme(button.dataset.setTheme,true));
  applyTheme(root.dataset.theme);
  function applyMotion(enabled,persist=false){
    if(reducedMotion.matches)enabled=false;
    root.dataset.motion=enabled?'on':'off';
    motionButton.setAttribute('aria-pressed',String(!enabled));
    motionButton.setAttribute('aria-label',enabled?'Pause background motion':'Resume background motion');
    motionButton.querySelector('span').textContent=enabled?'Motion on':'Motion off';
    motionButton.querySelector('use').setAttribute('href',enabled?'#i-pause':'#i-play');
    site.game?.setMotion(enabled);site.scene?.setMotion(enabled);
    if(persist)savePreference('atombrix.motion',enabled?'on':'off');
  }
  motionButton.addEventListener('click',()=>{
    if(root.dataset.motion==='off'&&reducedMotion.matches){site.toast('Your device prefers reduced motion. Background movement stays paused; you can still play the mini-game.');return;}
    applyMotion(root.dataset.motion!=='on',true);
  });
  reducedMotion.addEventListener('change',()=>{
    let preference='';try{preference=localStorage.getItem('atombrix.motion')||'';}catch(_){}
    applyMotion(!reducedMotion.matches&&preference!=='off');
  });
  applyMotion(root.dataset.motion!=='off');
  function syncScrollLock(){root.classList.toggle('modal-open',Boolean(document.querySelector('dialog[open]')));}
  // Explicitly wrap Tab so keyboard focus never slips to the document behind a modal.
  document.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const modal=document.querySelector('dialog[open]');if(!modal)return;
    const items=Array.from(modal.querySelectorAll('button,input,a[href],[tabindex]')).filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
    if(!items.length){event.preventDefault();return;}
    const first=items[0],last=items[items.length-1],active=document.activeElement;
    if(event.shiftKey&&(active===first||!modal.contains(active))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(active===last||!modal.contains(active))){event.preventDefault();first.focus();}
  });
  function openWishlist(event){
    wishlistTrigger=event.currentTarget;
    toast.hidden=true;clearTimeout(toastTimer);
    site.game?.setOverlayPaused(true);wishlist.showModal();syncScrollLock();
    // Put focus in the dialog without scrolling the underlying page.
    wishlist.querySelector('[data-close-wishlist]').focus({preventScroll:true});
  }
  function closeWishlist(){if(wishlist.open)wishlist.close();}
  for(const button of document.querySelectorAll('[data-open-wishlist]'))button.addEventListener('click',openWishlist);
  document.querySelector('[data-close-wishlist]').addEventListener('click',closeWishlist);
  wishlist.addEventListener('close',()=>{
    syncScrollLock();site.game?.setOverlayPaused(false);
    // Do not retain personal input after the overlay is closed.
    document.getElementById('wishlist-form').reset();
    document.getElementById('wishlist-email').removeAttribute('aria-invalid');
    document.getElementById('wishlist-feedback').hidden=true;
    wishlistTrigger?.focus({preventScroll:true});
  });
  wishlist.addEventListener('click',event=>{
    const rect=wishlist.getBoundingClientRect();
    if(event.target===wishlist&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))closeWishlist();
  });
  for(const prefix of ['subscribe','wishlist']){
    const form=document.getElementById(prefix+'-form'),email=document.getElementById(prefix+'-email'),feedback=document.getElementById(prefix+'-feedback');
    form.addEventListener('submit',event=>{
      event.preventDefault();
      // FRONTEND ONLY: deliberately no fetch, API call, email or storage operation.
      email.value=email.value.trim();
      feedback.hidden=false;
      if(!email.value||!email.validity.valid){
        email.setAttribute('aria-invalid','true');feedback.classList.add('error');
        feedback.textContent=email.value?'Please enter a valid email address.':'Please enter your email address.';
        email.focus();return;
      }
      email.removeAttribute('aria-invalid');feedback.classList.remove('error');
      feedback.textContent=config.messages.signupUnavailable;
      email.value='';
    });
    email.addEventListener('input',()=>{email.removeAttribute('aria-invalid');feedback.hidden=true;});
  }
  for(const button of document.querySelectorAll('[data-destination]')){
    const key=button.dataset.destination,value=config.destinations[key];
    if(value)button.setAttribute('aria-label',key==='appStore'?'Visit the App Store listing':key==='googlePlay'?'Visit the Google Play listing':'Visit '+key);
    button.addEventListener('click',()=>{
      if(value){
        try{
          const url=new URL(value);
          if(url.protocol!=='https:')throw new Error('Use HTTPS links only.');
          window.open(url.href,'_blank','noopener,noreferrer');return;
        }catch(_){site.toast('This destination has not been configured correctly.');return;}
      }
      site.toast(config.messages[key]||config.messages.social);
    });
  }
  // Keep navigation simple, local and predictable on GitHub project subpaths.
  for(const link of document.querySelectorAll('a[href="#stay-in-the-loop"]')){
    link.addEventListener('click',()=>{
      // Do not auto-focus the email on mobile: that would open the keyboard unexpectedly.
      if(matchMedia('(pointer: fine)').matches)setTimeout(()=>document.getElementById('subscribe-email').focus({preventScroll:true}),350);
    });
  }
  window.addEventListener('pageshow',event=>{
    if(event.persisted)for(const input of document.querySelectorAll('input[type="email"]'))input.value='';
  });
}());
