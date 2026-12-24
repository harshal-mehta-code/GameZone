export const Z = 14, N = 2 ** Z, EXT = 4096, HG = 33;
export const lonToT = (lon) => ((lon + 180) / 360) * N;
export const latToT = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N;
export const tToLon = (x) => (x / N) * 360 - 180;
export const tToLat = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI;
/** Local metric frame centred on a lat/lon. x = east, z = south, y = up, all in metres. */
export class Frame {
  constructor(lat, lon) {
    this.lat = lat; this.lon = lon;
    this.ox = lonToT(lon); this.oy = latToT(lat);
    this.mpt = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / N; // metres per tile
  }
  toLocal(lat, lon) { return [(lonToT(lon) - this.ox) * this.mpt, (latToT(lat) - this.oy) * this.mpt]; }
  toLatLon(x, z) { return [tToLat(this.oy + z / this.mpt), tToLon(this.ox + x / this.mpt)]; }
}
/** Sun direction (local frame) and altitude in degrees, good to a fraction of a degree. */
export function sunPosition(date, lat, lon) {
  const rad = Math.PI / 180, d = date.getTime() / 86400000 - 10957.5;
  const M = rad * (357.5291 + 0.98560028 * d);
  const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M)) + rad * 102.9372 + Math.PI;
  const e = rad * 23.4397, dec = Math.asin(Math.sin(L) * Math.sin(e));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  const H = rad * (280.16 + 360.9856235 * d) + rad * lon - ra, p = rad * lat;
  const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(dec) * Math.cos(p)); // from south, west +
  return { alt: alt / rad, dir: [-Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)] };
}
