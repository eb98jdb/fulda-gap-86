/* HD (hd-blender branch, 14 Dec): the world is drawn straight onto the screen canvas at its full resolution, with the
   camera and zoom applied as one transform, instead of into the small world pixel buffer that is then blown up.
   Pixel art still draws as before (each art pixel becomes a crisp block); Blender-rendered terrain and sprites carry
   their own density (hk: image pixels per buffer pixel) and draw smoothly at native resolution. ?classic turns it off. */
const HD = !/[?&]classic\b/.test(typeof location !== 'undefined' ? location.search : '');
const HD_ZMAX = 5;   /* deepest zoom in HD: five screen pixels per world pixel */
