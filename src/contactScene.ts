import * as THREE from 'three';

export function initContactScene(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
  camera.position.set(0, 0, 100);

  // Wave grid
  const GRID = 60;
  const SPACING = 4;
  const positions = new Float32Array(GRID * GRID * 3);
  const colors = new Float32Array(GRID * GRID * 3);

  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const idx = (i * GRID + j) * 3;
      positions[idx + 0] = (j - GRID / 2) * SPACING;
      positions[idx + 1] = 0;
      positions[idx + 2] = (i - GRID / 2) * SPACING;
      colors[idx + 0] = 0.486;
      colors[idx + 1] = 0.227;
      colors[idx + 2] = 0.929;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vColor;
      varying float vHeight;
      uniform float time;

      void main() {
        vec3 pos = position;
        float dist = length(pos.xz) * 0.018;
        float wave = sin(dist * 3.0 - time * 1.5) * cos(dist * 2.0 - time) * 8.0;
        float ripple = sin(pos.x * 0.08 + time) * cos(pos.z * 0.08 + time * 0.7) * 5.0;
        pos.y = wave + ripple;
        vHeight = (pos.y + 13.0) / 26.0;

        vec3 c1 = vec3(0.486, 0.227, 0.929);
        vec3 c2 = vec3(0.024, 0.714, 0.831);
        vec3 c3 = vec3(0.941, 0.671, 0.988);
        vColor = mix(mix(c1, c2, vHeight), c3, vHeight * vHeight);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = 2.5;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vHeight;
      void main() {
        float d = distance(gl_PointCoord, vec2(0.5));
        if (d > 0.5) discard;
        float alpha = (1.0 - d * 2.0) * 0.7;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.rotation.x = -0.6;
  scene.add(points);

  // Ambient glow rings
  for (let i = 0; i < 3; i++) {
    const r = new THREE.TorusGeometry(20 + i * 15, 0.3, 8, 100);
    const rm = new THREE.MeshBasicMaterial({
      color: [0x7c3aed, 0x06b6d4, 0xf0abfc][i],
      transparent: true,
      opacity: 0.12,
    });
    const ring = new THREE.Mesh(r, rm);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = -20 + i * 5;
    scene.add(ring);
  }

  let animId: number;
  let t = 0;

  const animate = () => {
    animId = requestAnimationFrame(animate);
    t += 0.012;
    mat.uniforms.time.value = t;
    points.rotation.z = Math.sin(t * 0.1) * 0.04;
    renderer.render(scene, camera);
  };

  animate();

  const onResize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}
