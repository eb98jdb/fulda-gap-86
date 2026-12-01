FULDA GAP '86 - iPad / offline install
======================================
1. Copy every file in this folder to a web server that serves HTTPS
   (offline play needs HTTPS: Safari only runs the offline cache on secure pages).
   On Unraid: put them in the folder your nginx container serves, and reach it through
   Tailscale ("tailscale serve") or a reverse proxy with a real certificate.
2. On the iPad, open the HTTPS address in Safari once.
3. Share -> Add to Home Screen.
4. Launch it from the new icon once while online. From then on it works in aeroplane mode.
Updating: copy a new build over the old files. The iPad picks it up the next time it
launches the game with the server reachable.

VOICES VERSION (fulda-gap-86-voices.zip)
The recorded radio voices live in the "voice" folder beside index.html. Keep the folder
with the page: copy the whole thing, folder included, wherever you copy the game.
On a computer you can also just unzip it and open index.html. The voices also work
straight from disk.
The iPad fetches every mission's voices in the background after the first launch
(about 30-40 MB), so give it a minute online before going offline.
