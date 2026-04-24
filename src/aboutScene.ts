import * as THREE from 'three';

export function initAboutScene(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.1, 500);
  camera.position.set(0, 0, 60);

  // Floating geometric shapes
  const group = new THREE.Group();
  scene.add(group);

  const geometries = [
    new THREE.IcosahedronGeometry(8, 1),
    new THREE.OctahedronGeometry(6),
    new THREE.TetrahedronGeometry(5),
    new THREE.DodecahedronGeometry(5),
    new THREE.IcosahedronGeometry(4, 0),
  ];

  const meshes: Array<{ mesh: THREE.Mesh; speed: number; radius: number; angle: number; y: number }> = [];

  geometries.forEach((geo, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: [0x7c3aed, 0x06b6d4, 0xa78bfa, 0xf0abfc, 0x22d3ee][i],
      roughness: 0.15,
      metalness: 0.8,
      wireframe: false,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: [0xa78bfa, 0x22d3ee, 0xf0abfc, 0x7c3aed, 0x06b6d4][i],
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });

    const mesh = new THREE.Mesh(geo, mat);
    const wire = new THREE.Mesh(geo, wireMat);
    mesh.add(wire);

    const radius = 12 + i * 5;
    const angle = (i / geometries.length) * Math.PI * 2;

    mesh.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle * 0.7) * 6,
      Math.sin(angle) * radius * 0.5,
    );

    group.add(mesh);
    meshes.push({ mesh, speed: 0.3 + Math.random() * 0.4, radius, angle, y: mesh.position.y });
  });

  // Ambient and point lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambient);

  const lights = [
    { color: 0x7c3aed, pos: [30, 20, 20] },
    { color: 0x06b6d4, pos: [-30, -20, 10] },
    { color: 0xf0abfc, pos: [0, 30, -10] },
  ];

  lights.forEach(({ color, pos }) => {
    const light = new THREE.PointLight(color, 3, 100);
    light.position.set(...(pos as [number, number, number]));
    scene.add(light);
  });

  // Background ring
  const ringGeo = new THREE.TorusGeometry(28, 0.4, 8, 80);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7c3aed,
    transparent: true,
    opacity: 0.15,
    wireframe: true,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI * 0.3;
  scene.add(ring);

  let animId: number;
  let t = 0;
  let mouseX = 0, mouseY = 0;

  const rect = canvas.getBoundingClientRect();
  const onMouseMove = (e: MouseEvent) => {
    mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    mouseY = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };
  canvas.addEventListener('mousemove', onMouseMove);

  const animate = () => {
    animId = requestAnimationFrame(animate);
    t += 0.01;

    meshes.forEach(({ mesh, speed, radius, angle, y }, i) => {
      const a = angle + t * speed * 0.4;
      mesh.position.x = Math.cos(a) * radius;
      mesh.position.z = Math.sin(a) * radius * 0.5;
      mesh.position.y = y + Math.sin(t * speed + i) * 3;
      mesh.rotation.x = t * speed * 0.5;
      mesh.rotation.y = t * speed * 0.7;
    });

    group.rotation.y += (mouseX * 0.3 - group.rotation.y) * 0.05;
    group.rotation.x += (-mouseY * 0.15 - group.rotation.x) * 0.05;

    ring.rotation.z = t * 0.08;
    ring.rotation.y = t * 0.04;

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
    canvas.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}
