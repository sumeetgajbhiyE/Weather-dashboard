import { useEffect, useRef } from "react";
import * as THREE from "three";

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

// Outer halo – pale, realistic atmospheric scattering
const OUTER_FRAG = `
  varying vec3 vNormal;
  void main() {
    float i = pow(0.6 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);
    i = clamp(i, 0.0, 1.0);
    gl_FragColor = vec4(0.4, 0.6, 1.0, i * 0.5);
  }
`;

// Inner rim – subtle glow on the limb
const INNER_FRAG = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float rim = 1.0 - max(dot(normalize(vNormal), normalize(-vViewPos)), 0.0);
    rim = smoothstep(0.6, 1.0, rim);
    gl_FragColor = vec4(0.5, 0.7, 1.0, rim * 0.3);
  }
`;

/* ─── Thermal Shaders ────────────────────────────────────────────────────── */
const THERMAL_VERT = `
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const THERMAL_FRAG = `
  uniform sampler2D tEarth;
  varying vec3 vNormal;
  varying vec2 vUv;
  
  vec3 getThermalColor(float t) {
    vec3 cold = vec3(0.05, 0.05, 0.4);  // Deep blue
    vec3 cool = vec3(0.0, 0.7, 0.8);    // Teal/Cyan
    vec3 mid  = vec3(0.9, 0.8, 0.1);    // Yellow
    vec3 hot  = vec3(0.8, 0.1, 0.0);    // Red
    
    if (t < 0.33) {
      return mix(cold, cool, t / 0.33);
    } else if (t < 0.66) {
      return mix(cool, mid, (t - 0.33) / 0.33);
    } else {
      return mix(mid, hot, (t - 0.66) / 0.34);
    }
  }

  void main() {
    // Equator is hot, poles are cold
    float lat = abs(vUv.y - 0.5) * 2.0;
    float temp = 1.0 - lat;
    
    // Simple directional lighting for shape
    vec3 lightDir = normalize(vec3(1.0, 0.8, 0.5));
    float diff = max(dot(vNormal, lightDir), 0.0);
    vec3 ambient = vec3(0.3);
    
    vec3 baseColor = getThermalColor(temp);
    
    // Sample the real earth texture to get terrain details
    vec4 texColor = texture2D(tEarth, vUv);
    
    // Calculate luminance (brightness) of the texture
    float lum = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));
    
    // Enhance contrast of luminance to make landmasses pop more
    lum = smoothstep(0.1, 0.8, lum);
    
    // Blend the thermal color with the terrain map
    // We mix some of the thermal base color with a multiplied version for terrain shading
    vec3 finalColor = mix(baseColor, baseColor * (lum * 1.5 + 0.2), 0.75);
    
    gl_FragColor = vec4(finalColor * (diff * 0.7 + ambient), 1.0);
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
export default function Globe({ stateRef, viewMode, onCityClick }) {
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

    // Earth sphere materials
    const realisticMat = new THREE.MeshPhongMaterial({
      map:        earthTex,
      normalMap:  normalTex,
      normalScale: new THREE.Vector2(3, 3),
      specularMap: specularTex,
      specular:   new THREE.Color(0x4488aa),
      shininess:  35,
    });

    const thermalMat = new THREE.ShaderMaterial({
      uniforms: {
        tEarth: { value: earthTex }
      },
      vertexShader: THERMAL_VERT,
      fragmentShader: THERMAL_FRAG,
    });

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      realisticMat
    );
    earthMesh.receiveShadow = true;
    globeGroup.add(earthMesh);
    
    // Store references to update later
    stateRef.current.earthMesh = earthMesh;
    stateRef.current.materials = { realistic: realisticMat, thermal: thermalMat };

    /* ── Cloud layer ──────────────────────────────────────── */
    const cloudTex  = createCloudTexture();
    const cloudMat = new THREE.MeshPhongMaterial({
      map:        cloudTex,
      transparent: true,
      opacity:    0.38,
      depthWrite: false,
      blending:   THREE.NormalBlending,
    });
    const cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.012, 64, 64),
      cloudMat
    );
    globeGroup.add(cloudMesh);
    stateRef.current.cloudMat = cloudMat;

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

    /* ── Mouse events ─────────────────────────────────────── */
    const onMouseMove = e => {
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
    const CLOUD_SPEED = 0.00018; // clouds drift slightly faster than globe

    const animate = () => {
      frame = requestAnimationFrame(animate);

      // Auto-rotation logic: only if autoRotate is true and we're not target rotating
      if (stateRef.current.autoRotate && !stateRef.current.isTargeting) {
        stateRef.current.theta += 0.003;
      }

      // Smooth interpolation for programmatic targeting (search selection)
      if (stateRef.current.isTargeting) {
        const { targetTheta, targetPhi } = stateRef.current;
        
        // Handle wrapping for theta to take shortest route
        let diffTheta = targetTheta - stateRef.current.theta;
        diffTheta = Math.atan2(Math.sin(diffTheta), Math.cos(diffTheta));
        
        stateRef.current.theta += diffTheta * 0.08;
        stateRef.current.phi += (targetPhi - stateRef.current.phi) * 0.08;

        if (Math.abs(diffTheta) < 0.005 && Math.abs(targetPhi - stateRef.current.phi) < 0.005) {
          stateRef.current.theta = targetTheta;
          stateRef.current.phi = targetPhi;
          stateRef.current.isTargeting = false;
        }
      }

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

  /* ── Mode switching effect ────────────────────────────── */
  useEffect(() => {
    if (stateRef.current.earthMesh && stateRef.current.materials) {
      if (viewMode === "thermal") {
        stateRef.current.earthMesh.material = stateRef.current.materials.thermal;
        if (stateRef.current.cloudMat) stateRef.current.cloudMat.opacity = 0.05; // Dim clouds
      } else {
        stateRef.current.earthMesh.material = stateRef.current.materials.realistic;
        if (stateRef.current.cloudMat) stateRef.current.cloudMat.opacity = 0.38;
      }
    }
  }, [viewMode, stateRef]);

  return (
    <div
      ref={mountRef}
      style={{ width: "100%", height: "100%", cursor: "grab" }}
    />
  );
}
