import { useEffect, useRef } from "react";
import * as THREE from "three";
import { CITIES } from "../../constants/cities";
import { latLonToVec3, tempColor } from "../../utils/geoUtils";

/* ─── Atmosphere Shaders (Fresnel rim glow) ─────────────────────────────── */
const ATM_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal  = normalize(normalMatrix * normal);
    vViewPos = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Outer halo – rendered on BackSide so it wraps the globe edge
const OUTER_FRAG = `
  varying vec3 vNormal;
  void main() {
    float i = pow(0.55 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
    i = clamp(i, 0.0, 1.0);
    gl_FragColor = vec4(0.18, 0.52, 1.0, i * 0.9);
  }
`;

// Inner rim – FrontSide, brightens the limb
const INNER_FRAG = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float rim = 1.0 - dot(normalize(vNormal), normalize(-vViewPos));
    rim = pow(rim, 4.0);
    gl_FragColor = vec4(0.25, 0.60, 1.0, rim * 0.35);
  }
`;

/* ─── Procedural cloud canvas ────────────────────────────────────────────── */
function createCloudTexture() {
  const W = 2048, H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, W, H);

  // Seed random cloud patches across the globe
  const rng = (min, max) => min + Math.random() * (max - min);
  for (let i = 0; i < 600; i++) {
    const x  = rng(0, W);
    const y  = rng(0, H);
    const rx = rng(20, 120);
    const ry = rng(8, 40);
    const a  = rng(0, Math.PI);
    const opacity = rng(0.04, 0.22);

    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0,   `rgba(255,255,255,${opacity})`);
    g.addColorStop(0.5, `rgba(255,255,255,${opacity * 0.5})`);
    g.addColorStop(1,   "rgba(255,255,255,0)");

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return new THREE.CanvasTexture(canvas);
}

/* ─── Component ──────────────────────────────────────────────────────────── */
export default function Globe({ stateRef, onCityClick }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    let W = el.clientWidth;
    let H = el.clientHeight;
    // Fallback if layout hasn't settled yet
    if (!W || !H) { W = 900; H = 560; }

    /* ── Renderer ─────────────────────────────────────────── */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);

    /* ── Scene / Camera ───────────────────────────────────── */
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
    camera.position.set(0, 0, 3.2);

    /* ── Lighting ─────────────────────────────────────────── */
    // Ambient: dim space-dark base
    scene.add(new THREE.AmbientLight(0x111133, 1.5));

    // Sun: warm directional key light
    const sun = new THREE.DirectionalLight(0xfff5e0, 2.8);
    sun.position.set(6, 3, 5);
    sun.castShadow = true;
    scene.add(sun);

    // Soft blue fill from opposite side (space reflection)
    const fill = new THREE.DirectionalLight(0x334466, 0.6);
    fill.position.set(-5, -2, -4);
    scene.add(fill);

    /* ── Starfield ────────────────────────────────────────── */
    const starVerts = [], starSizes = [];
    for (let i = 0; i < 3000; i++) {
      starVerts.push(
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100
      );
      starSizes.push(0.04 + Math.random() * 0.18);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVerts, 3));
    starGeo.setAttribute("size",     new THREE.Float32BufferAttribute(starSizes, 1));
    scene.add(new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, sizeAttenuation: true })
    ));

    /* ── Globe group ──────────────────────────────────────── */
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);
    stateRef.current.globeGroup = globeGroup;

    /* ── Texture loading ──────────────────────────────────── */
    const loader = new THREE.TextureLoader();
    loader.crossOrigin = "anonymous";

    const earthTex    = loader.load("/textures/earth.jpg");
    const normalTex   = loader.load("/textures/earth_normal.jpg");
    const specularTex = loader.load("/textures/earth_specular.jpg");

    // Earth sphere with real NASA maps
    const earthMat = new THREE.MeshPhongMaterial({
      map:        earthTex,
      normalMap:  normalTex,
      normalScale: new THREE.Vector2(3, 3),
      specularMap: specularTex,
      specular:   new THREE.Color(0x4488aa),
      shininess:  35,
    });
    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      earthMat
    );
    earthMesh.receiveShadow = true;
    globeGroup.add(earthMesh);

    /* ── Cloud layer ──────────────────────────────────────── */
    const cloudTex  = createCloudTexture();
    const cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.012, 64, 64),
      new THREE.MeshPhongMaterial({
        map:        cloudTex,
        transparent: true,
        opacity:    0.38,
        depthWrite: false,
        blending:   THREE.NormalBlending,
      })
    );
    globeGroup.add(cloudMesh);

    /* ── Atmosphere – outer halo (BackSide) ───────────────── */
    const outerAtm = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 48, 48),
      new THREE.ShaderMaterial({
        vertexShader:   ATM_VERT,
        fragmentShader: OUTER_FRAG,
        blending:       THREE.AdditiveBlending,
        side:           THREE.BackSide,
        transparent:    true,
        depthWrite:     false,
      })
    );
    scene.add(outerAtm); // not in globeGroup so it doesn't rotate

    /* ── Atmosphere – inner rim (FrontSide) ───────────────── */
    const innerAtm = new THREE.Mesh(
      new THREE.SphereGeometry(1.012, 48, 48),
      new THREE.ShaderMaterial({
        vertexShader:   ATM_VERT,
        fragmentShader: INNER_FRAG,
        blending:       THREE.AdditiveBlending,
        side:           THREE.FrontSide,
        transparent:    true,
        depthWrite:     false,
      })
    );
    globeGroup.add(innerAtm);

    /* ── City pins ────────────────────────────────────────── */
    const pinMeshes = [];
    const mouse     = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();

    CITIES.forEach((city, i) => {
      const pos = latLonToVec3(city.lat, city.lon, 1.015);
      const col = new THREE.Color(tempColor(city.temp));

      // Beacon dot (bright sphere on surface)
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 12, 12),
        new THREE.MeshStandardMaterial({
          color:     col,
          emissive:  col,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.1,
        })
      );
      dot.position.copy(pos.clone().multiplyScalar(1.03));
      dot.userData = { cityIdx: i };
      globeGroup.add(dot);
      pinMeshes.push(dot);

      // Thin spike pointing outward
      const spike = new THREE.Mesh(
        new THREE.CylinderGeometry(0.002, 0.009, 0.09, 6),
        new THREE.MeshStandardMaterial({
          color: col, emissive: col, emissiveIntensity: 0.8,
        })
      );
      spike.position.copy(pos);
      spike.lookAt(new THREE.Vector3(0, 0, 0));
      spike.rotateX(Math.PI / 2);
      spike.userData = { cityIdx: i };
      globeGroup.add(spike);
      pinMeshes.push(spike);

      // Pulse ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.025, 0.032, 24),
        new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0.65,
          side: THREE.DoubleSide, depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      ring.position.copy(pos.clone().multiplyScalar(1.052));
      ring.lookAt(new THREE.Vector3(0, 0, 0));
      ring.userData = { cityIdx: i, isRing: true, phase: i * 0.75 };
      globeGroup.add(ring);
    });

    /* ── Mouse events ─────────────────────────────────────── */
    const onMouseMove = e => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
      mouse.y = -((e.clientY - rect.top)  / rect.height) * 2 + 1;

      if (stateRef.current.isDragging && stateRef.current.prev) {
        const dx = e.clientX - stateRef.current.prev.x;
        const dy = e.clientY - stateRef.current.prev.y;
        stateRef.current.theta -= dx * 0.006;
        stateRef.current.phi    = Math.max(-1.2, Math.min(1.2, stateRef.current.phi - dy * 0.006));
        stateRef.current.prev   = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseDown = e => {
      stateRef.current.isDragging = true;
      stateRef.current.autoRotate = false;
      stateRef.current.prev       = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      if (!stateRef.current.isDragging) return;
      stateRef.current.isDragging = false;
      stateRef.current.prev       = null;

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(pinMeshes);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.cityIdx;
        if (idx !== undefined) onCityClick(idx);
      }
    };

    const onWheel = e => {
      stateRef.current.radius = Math.max(1.8, Math.min(6, stateRef.current.radius + e.deltaY * 0.004));
    };

    renderer.domElement.addEventListener("mousemove", onMouseMove);
    renderer.domElement.addEventListener("mousedown", onMouseDown);
    renderer.domElement.addEventListener("mouseup",   onMouseUp);
    renderer.domElement.addEventListener("wheel",     onWheel, { passive: true });

    /* ── Animation loop ───────────────────────────────────── */
    let frame;
    let t = 0;
    const CLOUD_SPEED = 0.00018; // clouds drift slightly faster than globe

    const animate = () => {
      frame = requestAnimationFrame(animate);
      t += 0.016;

      if (stateRef.current.autoRotate) stateRef.current.theta += 0.003;

      // Orbit camera
      const { theta, phi, radius } = stateRef.current;
      camera.position.set(
        radius * Math.cos(phi) * Math.sin(theta),
        radius * Math.sin(phi),
        radius * Math.cos(phi) * Math.cos(theta)
      );
      camera.lookAt(0, 0, 0);

      // Keep atmosphere aligned with camera (no rotation)
      outerAtm.quaternion.copy(camera.quaternion);

      // Slowly drift clouds
      cloudMesh.rotation.y += CLOUD_SPEED;

      // Pulse rings
      globeGroup.children.forEach(c => {
        if (c.userData.isRing) {
          const s = 1 + 0.45 * Math.sin(t * 1.8 + c.userData.phase);
          c.scale.set(s, s, 1);
          c.material.opacity = 0.55 * (1 - 0.4 * Math.sin(t * 1.8 + c.userData.phase));
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    /* ── Resize ───────────────────────────────────────────── */
    const onResize = () => {
      const W2 = el.clientWidth || 900;
      const H2 = el.clientHeight || 560;
      renderer.setSize(W2, H2);
      camera.aspect = W2 / H2;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    /* ── Cleanup ──────────────────────────────────────────── */
    return () => {
      cancelAnimationFrame(frame);
      renderer.domElement.removeEventListener("mousemove", onMouseMove);
      renderer.domElement.removeEventListener("mousedown", onMouseDown);
      renderer.domElement.removeEventListener("mouseup",   onMouseUp);
      renderer.domElement.removeEventListener("wheel",     onWheel);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{ width: "100%", height: "100%", cursor: "grab" }}
    />
  );
}
