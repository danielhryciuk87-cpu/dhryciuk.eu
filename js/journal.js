document.addEventListener('DOMContentLoaded',()=>{
  const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('.journal-nav');
  const close=()=>{nav?.classList.remove('is-open');toggle?.setAttribute('aria-expanded','false');};
  toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();document.querySelectorAll('.gallery-menu[open]').forEach(d=>d.open=false);}});
  document.addEventListener('click',e=>{if(!e.target.closest('.journal-header')){close();document.querySelectorAll('.gallery-menu[open]').forEach(d=>d.open=false);}});
});
