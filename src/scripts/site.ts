const navbar = document.querySelector<HTMLElement>('#site-navbar');
const updateNavbar = () => navbar?.classList.toggle('is-scrolled', window.scrollY >= window.innerHeight);
updateNavbar();
window.addEventListener('scroll', updateNavbar, { passive: true });
window.addEventListener('resize', updateNavbar);

const themeToggle = document.querySelector<HTMLInputElement>('#theme-toggle');
if (themeToggle) {
  themeToggle.checked = document.documentElement.dataset.theme === 'night';
  themeToggle.addEventListener('change', () => {
    document.documentElement.dataset.theme = themeToggle.checked ? 'night' : 'winter';
    try { localStorage.setItem('night', String(themeToggle.checked)); } catch { /* Storage can be unavailable. */ }
  });
}

const nativePopover = 'showPopover' in HTMLElement.prototype;
for (const popup of document.querySelectorAll<HTMLElement>('.site-popup')) {
  const trigger = document.querySelector<HTMLButtonElement>(`button[popovertarget="${popup.id}"]:not([popovertargetaction])`);
  const isOpen = () => nativePopover ? popup.matches(':popover-open') : popup.dataset.open === 'true';
  const close = (restoreFocus = false) => {
    if (nativePopover) popup.hidePopover();
    else { delete popup.dataset.open; trigger?.setAttribute('aria-expanded', 'false'); }
    if (restoreFocus) trigger?.focus({ preventScroll: true });
  };
  const position = () => {
    if (!trigger || !isOpen()) return;
    const rect = trigger.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, innerWidth - popup.offsetWidth - 8));
    const top = popup.id.startsWith('qr-') ? rect.top - popup.offsetHeight - 8 : rect.bottom + 8;
    popup.style.left = `${left}px`;
    popup.style.top = `${Math.max(8, Math.min(top, innerHeight - popup.offsetHeight - 8))}px`;
  };
  const update = () => {
    trigger?.setAttribute('aria-expanded', String(isOpen()));
    if (isOpen()) { position(); popup.querySelector<HTMLElement>('a, button')?.focus(); }
  };
  trigger?.setAttribute('aria-controls', popup.id);
  trigger?.setAttribute('aria-expanded', 'false');
  if (nativePopover) popup.addEventListener('toggle', update);
  else {
    trigger?.addEventListener('click', () => {
      if (isOpen()) close(true);
      else {
        document.dispatchEvent(new CustomEvent('close-site-popups'));
        popup.dataset.open = 'true'; update();
      }
    });
    document.addEventListener('close-site-popups', () => close());
    document.addEventListener('click', event => {
      if (isOpen() && !popup.contains(event.target as Node) && !trigger?.contains(event.target as Node)) close();
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) { event.preventDefault(); close(true); }
  });
  popup.addEventListener('click', event => {
    if ((event.target as HTMLElement).closest('a, [popovertargetaction="hide"]')) close(true);
  });
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, { passive: true });
}
