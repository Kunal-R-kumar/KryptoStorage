import crypto from 'crypto';

const words = [
  'anchor','brisk','copper','dawn','ember','frost','garden','harbor','ivory','jungle','keystone','lantern',
  'meadow','nectar','orbit','prairie','quartz','ripple','summit','timber','umbra','velvet','willow','zenith',
  'atlas','binary','cipher','delta','echo','fusion','glimmer','haven','isotope','jasper','kernel','lumen',
  'matrix','nova','opal','parity','quantum','raven','signal','tempo','unity','vector','woven','yonder'
];

export function generateRecoveryPhrase() {
  return Array.from({ length: 12 }, () => words[crypto.randomInt(words.length)]).join(' ');
}
