
document.addEventListener('DOMContentLoaded', ()=>{
  const logo = document.getElementById('logo-svg');
  if (logo) logo.style.transition = 'transform 0.6s ease-in-out', logo.style.transformOrigin='center';

  document.body.addEventListener('click', function(e){
    const el = e.target.closest('.btn-dynamic');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.left = (e.clientX - rect.left) + 'px';
    ripple.style.top = (e.clientY - rect.top) + 'px';
    el.appendChild(ripple);
    setTimeout(()=> ripple.remove(), 600);
  });

  const offline = document.getElementById('offlineIndicator');
  function update(){ if (!navigator.onLine) offline.classList.remove('d-none'); else offline.classList.add('d-none'); }
  window.addEventListener('online', update); window.addEventListener('offline', update); update();

  const sel = document.getElementById('languageSelect');
  if (sel) sel.addEventListener('change', (e)=> { translationManager.setLang(e.target.value); });
});
