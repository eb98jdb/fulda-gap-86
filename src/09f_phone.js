// ---------------------------------------------------------------------------
// iPHONE (James, 20 Dec). iPhone Safari has no Fullscreen API for anything but video, so the way to play full screen
// is to add the game to the Home Screen: the page is already set up for that (full-screen manifest, translucent
// status bar, edge to edge). This file:
//  - shows a card once in iPhone Safari explaining Share > Add to Home Screen (and a FULL SCREEN button on the title
//    to show it again); never when the game already runs from the Home Screen
//  - keeps the game inside the safe area, clear of the camera cutout and the home bar (resize() in 08_render.js)
//  - asks for landscape when the phone is upright, and pauses the battle while it is
//  - on a phone: bigger touch targets that pick the nearest control, and a closer starting zoom
// ---------------------------------------------------------------------------
const PHONE = {
  ios: /iPhone|iPod/.test(navigator.userAgent),
  get small() { return !!UI.touch && Math.min(screen.width, screen.height) < 500; },   // phones; iPads and laptops are 700+
  standalone() { try { return !!navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } },
  canInstall() { return this.ios && !this.standalone(); },
  seen() { try { return localStorage.getItem('fuldagap86_inst') === '1'; } catch (e) { return false; } },
  portrait() { return this.small && window.innerHeight > window.innerWidth; },
  zoom: 1.3,   // starting zoom on a phone: the 1280x720 battlefield squeezed onto a phone is about 1.5x too small to read
  get k() { return this.small ? 1.35 : 1; },   // cards and radio messages are drawn this much larger on a phone (James, 30 Dec)
  pad: 16,     // extra touch reach round controls on a phone, logical pixels (a desktop has none, a tablet 7)
};
// the safe-area insets in CSS pixels, read from a probe element padded with env(safe-area-inset-*)
function safeInsets() {
  if (window.__INSETS) return window.__INSETS;   // tests
  const el = document.getElementById('fg-sa'); if (!el) return { t: 0, r: 0, b: 0, l: 0 };
  const cs = getComputedStyle(el), n = v => parseFloat(v) || 0;
  return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
}
function instShow(on) { const el = document.getElementById('fg-inst'); if (el) el.classList.toggle('on', !!on); }
function instInit() {
  const ok = document.getElementById('fg-inst-ok');
  if (ok) ok.addEventListener('click', e => { e.stopPropagation(); instShow(false); try { localStorage.setItem('fuldagap86_inst', '1'); } catch (x) { } });
  if (PHONE.canInstall() && !PHONE.seen()) instShow(true);
}
// upright phone: the turn-sideways screen, and the battle waits
function rotCheck() {
  const el = document.getElementById('fg-rot'); if (!el) return;
  const up = PHONE.portrait(); el.classList.toggle('on', up);
  if (up && typeof G !== 'undefined' && G && SCREEN === 'play' && !G.paused) { G.paused = true; G.pausedRot = true; }
}
// a phone starts each mission zoomed in a little, centred where the camera already was
function phoneZoom() { try { if (PHONE.small && ZOOM < PHONE.zoom) setZoom(PHONE.zoom); } catch (e) { } }   // try: loadLevel can run before this file has (title backdrop)
// the title's FULL SCREEN button, for anyone who closed the card
function drawInstButton() { if (PHONE.canInstall()) button(16, 16, 200, 48, 'FULL SCREEN', () => instShow(true), 't_inst', 22, '#ffe9a0'); }
window.addEventListener('resize', rotCheck); window.addEventListener('orientationchange', () => setTimeout(() => { resize(); rotCheck(); }, 120));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { instInit(); rotCheck(); }); else { instInit(); rotCheck(); }
