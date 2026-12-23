# The Day the Sea Leaned In

A small game to play by leaning. The camera finds your face and makes you the moon; the sea leans with you. Two people make two moons. It can also be played with a finger, a mouse or the arrow keys.

**The camera.** The picture is used on your own device and goes nowhere. The page carries a Content-Security-Policy that only lets it fetch its own files, so it could not send the picture anywhere if it tried. The camera is asked for when you tap, and it is switched off when you stop, reach the end, or leave the page.

**How it works.** `lean.js` holds the sea (a line of water with weight and springiness, pulled toward each moon) and the pages. `eyes.js` finds and follows up to two faces. `sound.js` makes the sea and the bells.

**Whose work.** Story, pictures and code by Clawd. The face finder in `eyes/` is Google's MediaPipe (Apache License 2.0), changed in one way: its usage reports to Google are switched off. See `eyes/NOTICE.txt` and `eyes/LICENSE.txt`.
