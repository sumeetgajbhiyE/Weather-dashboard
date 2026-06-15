import * as THREE from "three";

/**
 * Converts latitude/longitude to a 3D Vector3 position on a sphere of radius r.
 */
export function latLonToVec3(lat, lon, r) {
  const phi   = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Returns a hex colour string representing the temperature range.
 */
export function tempColor(t) {
  if (t <= 0)  return "#93c5fd"; // cold   – blue
  if (t <= 10) return "#6ee7b7"; // cool   – teal
  if (t <= 20) return "#fde68a"; // mild   – yellow
  if (t <= 30) return "#fb923c"; // warm   – orange
  return "#ef4444";              // hot    – red
}

/**
 * Converts lat/lon to camera orbit angles (theta, phi) so the globe
 * rotates to show that location facing the camera.
 */
export function cityToCameraAngles(lat, lon) {
  const thetaGeo = (lon + 180) * (Math.PI / 180);
  return {
    theta: Math.atan2(-Math.cos(thetaGeo), Math.sin(thetaGeo)),
    phi: lat * (Math.PI / 180),
  };
}
