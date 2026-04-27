import * as THREE from 'three';

export function initHeroScene(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.1, 2000);
  camera.position.set(0, 0, 120);

  // Particle field
  const COUNT = 4000;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const velocities = new Float32Array(COUNT * 3);

  const palette = [
    new THREE.Color('#7c3aed'),
    new THREE.Color('#06b6d4'),
    new THREE.Color('#f0abfc'),
    new THREE.Color('#a78bfa'),
  ];

  for (let i = 0; i < COUNT; i++) {
    const r = 180 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi) - 60;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3 + 0] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = 0.5 + Math.random() * 2.5;
    velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.008;
    velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.008;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.005;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      mouse: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: `
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float time;
      uniform vec2 mouse;

      void main() {
        vColor = color;
        vec3 pos = position;
        float wave = sin(pos.x * 0.02 + time) * cos(pos.y * 0.02 + time * 0.7) * 4.0;
        pos.z += wave;

        // Mouse repulsion
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float dist = length(mvPos.xy - mouse * 80.0);
        float repel = smoothstep(30.0, 0.0, dist);
        pos.z -= repel * 20.0;

        vAlpha = 0.4 + 0.6 * abs(sin(time * 0.3 + pos.x * 0.05));

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * (300.0 / -mvPos.z);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = distance(gl_PointCoord, vec2(0.5));
        if (d > 0.5) discard;
        float alpha = (1.0 - d * 2.0);
        alpha = pow(alpha, 1.5);
        gl_FragColor = vec4(vColor, alpha * vAlpha);
      }
    `,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(geo, mat);
  scene.add(particles);

  // Central glowing orb
  const orbGeo = new THREE.SphereGeometry(8, 32, 32);
  const orbMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vPos;
      void main() {
        vNormal = normal;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vPos;
      uniform float time;
      void main() {
        vec3 color1 = vec3(0.486, 0.227, 0.929);
        vec3 color2 = vec3(0.024, 0.714, 0.831);
        float t = sin(time * 0.5) * 0.5 + 0.5;
        vec3 col = mix(color1, color2, t);
        float rim = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
        float pulse = 0.6 + 0.4 * sin(time * 1.2);
        gl_FragColor = vec4(col * rim * pulse, rim * pulse * 0.8);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.set(300, -60, -40);
  scene.add(orb);

  // Connecting lines between nearby particles
  const lineCount = 300;
  const linePositions = new Float32Array(lineCount * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

  const lineMat = new THREE.LineBasicMaterial({
    color: 0x7c3aed,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  scene.add(lines);

  let mouseX = 0, mouseY = 0;
  const onMouseMove = (e: MouseEvent) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('mousemove', onMouseMove);

  let animId: number;
  let t = 0;

  const animate = () => {
    animId = requestAnimationFrame(animate);
    t += 0.008;

    mat.uniforms.time.value = t;
    mat.uniforms.mouse.value.set(mouseX, mouseY);
    orbMat.uniforms.time.value = t;

    particles.rotation.y = t * 0.04;
    particles.rotation.x = Math.sin(t * 0.02) * 0.1;

    orb.rotation.y = t * 0.3;
    orb.position.y = -60 + Math.sin(t * 0.4) * 10;

    camera.position.x += (mouseX * 12 - camera.position.x) * 0.04;
    camera.position.y += (mouseY * 8 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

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
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}
