/* Public marketing analytics: basic opt-in. No GTM container and no analytics on individual tools or legal/trust pages.
 * Keep this file off pages that accept sensitive user inputs. The settings-only mode never loads a remote tag.
 */
(() => {
  'use strict';
  const script = document.currentScript;
  const mode = script?.dataset.analytics;
  const property = 'G-S55MNPYJF8';
  const storageKey = 'pulsagi-main-analytics-v1';
  const disableKey = 'ga-disable-' + property;
  const canonical = location.origin === 'https://pulsagi.com';
  const gpc = () => navigator.globalPrivacyControl === true;
  const read = () => {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  };
  let volatileChoice = null;
  const choice = () => gpc() ? 'denied' : (volatileChoice || read());
  let loaded = false;
  let send = null;
  const setDisabled = () => { window[disableKey] = true; };
  setDisabled();
  function start() {
    if (!canonical || mode !== 'public' || loaded || choice() !== 'allowed') return;
    loaded = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    send = gtag;
    gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',property,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:'none',cookie_flags:'SameSite=Lax;Secure'});
    gtag('event','page_view',{send_to:property,page_location:location.origin+location.pathname,page_referrer:'',page_title:document.title});
    const tag=document.createElement('script');
    tag.async=true;
    tag.src='https://www.googletagmanager.com/gtag/js?id='+property;
    tag.referrerPolicy='no-referrer';
    document.head.append(tag);
  }
  const status = () => {
    const s=document.querySelector('[data-analytics-status]');
    if(s) s.textContent=gpc()?'Global Privacy Control is active. Optional analytics stays off.':choice()==='allowed'?'Analytics allowed on selected public pages.':'Analytics is off.';
    document.querySelectorAll('[data-analytics-allow]').forEach(b => b.disabled=gpc());
  };
  function choose(value) {
    if(gpc()) value='denied';
    volatileChoice=value;
    try { localStorage.setItem(storageKey,value); volatileChoice=null; } catch {}
    if(value==='denied') {
      setDisabled();
      if(loaded && send) send('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      // Remove host-only analytics cookies when possible; don't alter other origins.
      for(const part of document.cookie.split(';')){
        const name=part.split('=')[0].trim();
        if(/^_ga(?:_|$)/.test(name)) document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax; Secure';
      }
      if(loaded && mode==='public') { location.reload(); return; }
    } else { start(); }
    document.querySelector('.pulsagi-analytics-notice')?.remove();
    status();
  }
  document.querySelectorAll('[data-analytics-allow]').forEach(b=>b.addEventListener('click',()=>choose('allowed')));
  document.querySelectorAll('[data-analytics-deny]').forEach(b=>b.addEventListener('click',()=>choose('denied')));
  status();
  if(mode==='public' && canonical && !gpc()){
    if(choice()==='allowed') start();
    else if(choice()!=='denied'){
      const panel=document.createElement('aside');panel.className='pulsagi-analytics-notice';panel.setAttribute('aria-labelledby','pulsagi-analytics-title');
      const title=document.createElement('h2');title.id='pulsagi-analytics-title';title.textContent='Optional analytics';
      const copy=document.createElement('p');copy.textContent='Help improve Pulsagi by allowing Google Analytics on public pages. The site works without it. ';
      const link=document.createElement('a');link.href=new URL('../privacy/#analytics-settings',script.src).href;link.textContent='Privacy settings';copy.append(link);
      const buttons=document.createElement('div');
      for(const [label,value] of [['Allow analytics','allowed'],['Decline','denied']]){
        const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>choose(value));buttons.append(b);
      }
      panel.append(title,copy,buttons);document.body.append(panel);
    }
  }
  document.addEventListener('click', event => {
    if (!loaded || !send || choice() !== 'allowed') return;
    const anchor = event.target.closest?.('a[href]');
    if(!anchor) return;
    const target = new URL(anchor.href);
    const product = (target.origin === 'https://vault.pulsagi.com' || (target.origin === location.origin && target.pathname === '/vault/')) ? 'vault' : (target.origin === 'https://chat.pulsagi.com' || (target.origin === location.origin && target.pathname === '/chat/')) ? 'chat' : null;
    if(product) send('event',product === 'chat' ? 'chat_link_click' : 'vault_link_click',{send_to:property,product,link_source:anchor.classList.contains('nav-vault')?'navigation':'page',page_location:location.origin+location.pathname,page_referrer:''});
  });
  window.addEventListener('storage', event => {
    if(event.key!==storageKey && event.key!==null) return;
    volatileChoice=null;
    if(choice()!=='allowed') { setDisabled(); if(loaded && mode==='public') location.reload(); }
    else start();
    if(choice()) document.querySelector('.pulsagi-analytics-notice')?.remove();
    status();
  });
})();
