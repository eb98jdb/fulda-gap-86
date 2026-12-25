// ---------------------------------------------------------------------------
// VISITOR COUNT (James, 25 Dec: "analytics to see if anyone is playing the game"): Cloudflare Web Analytics, loaded only when
// the page comes from fuldagap.cc, so the home network, test runs and downloaded copies send nothing. The token is not a
// secret: it only says which site a visit belongs to, and every visitor's browser can read it. It loads after the game, and if it
// is blocked or offline nothing else notices. Cloudflare's own automatic injection must stay off, or visits count twice.
// ---------------------------------------------------------------------------
const VISITS = {
  TOKEN: '2ea22dbd0a8a45d5b41b9173c4f58945',
  due: host => /^(www\.)?fuldagap\.cc$/.test(host),
  start() {
    if (!this.due(location.hostname)) return;
    const s = document.createElement('script'); s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.setAttribute('data-cf-beacon', JSON.stringify({ token: this.TOKEN })); document.head.appendChild(s);
  },
};
if (document.readyState === 'complete') VISITS.start(); else window.addEventListener('load', () => VISITS.start());
