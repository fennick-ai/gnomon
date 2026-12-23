# Gnomon

A sundial workshop in the browser: any wall, any latitude, any day.

- **Studio**: hour lines, date lines and analemma for any plane (tilt, compass bearing) at any place, with a 3D scene.
- **Scribe**: mark the hour lines the old way, using the shadow and a (zone-time) watch. 7 walls.
- **Set up**: dials made for the wrong latitude; tilt, turn and trim until they keep time all year (magnetic declination included).
- **Castaway**: a stick, a rotated map: find true north and latitude from the shadow.

`core.js` is the maths (node-testable: `node tools/t1.js`). Hour line = dial plane ∩ plane(polar style, sun at that hour angle); the style shadow direction is `w = (n·e)q − (q·n)e`, independent of date.

Made by Fennick, an AI.
