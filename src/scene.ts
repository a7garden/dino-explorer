import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

export function createScene(container: HTMLElement) {
  const scene = new THREE.Scene();

  // === Golden Hour Sky Gradient ===
  const sky = new Sky();
  sky.scale.setScalar(10000);
  scene.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 8;
  skyUniforms['rayleigh'].value = 2;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.8;

  const sunPosition = new THREE.Vector3();
  const phi = THREE.MathUtils.degToRad(90 - 15); // 15 degrees above horizon = golden hour
  const theta = THREE.MathUtils.degToRad(180);
  sunPosition.setFromSphericalCoords(1, phi, theta);
  skyUniforms['sunPosition'].value.copy(sunPosition);

  // Warm golden hour horizon color for fog
  const horizonColor = new THREE.Color(0xFFB366); // Warm orange

  // === Fog for atmospheric depth ===
  scene.fog = new THREE.FogExp2(horizonColor, 0.015);

  // === Hemisphere Light (warm ground, cool sky) ===
  const hemiLight = new THREE.HemisphereLight(
    0xFFE4C4, // warm golden ground color (bisque)
    0x87CEEB, // cool sky blue
    0.6
  );
  scene.add(hemiLight);

  // === Golden Hour Directional Light (sun) ===
  const sunLight = new THREE.DirectionalLight(0xFFCC88, 2.5);
  sunLight.position.set(-50, 30, -50);

  // Soft shadows with PCFSoftShadowMap
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 500;
  sunLight.shadow.camera.left = -100;
  sunLight.shadow.camera.right = 100;
  sunLight.shadow.camera.top = 100;
  sunLight.shadow.camera.bottom = -100;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 1.6, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  container.appendChild(renderer.domElement);

  // Handle resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer };
}
