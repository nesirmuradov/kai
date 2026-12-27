// Imported first. Colours are used exactly as written (like 1999 hardware):
// no linear-light conversion anywhere, so 15-bit quantising works on real screen values.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;

export { THREE };
