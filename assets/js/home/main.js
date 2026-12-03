// Home previews are rendered at build time; only the globe needs runtime setup.
import '../core/site.js?v=ee56ff454f';
import { initGlobe } from './globe.js?v=19924a0cc5';
const globe = document.getElementById('globe');
if (globe) initGlobe(globe);
