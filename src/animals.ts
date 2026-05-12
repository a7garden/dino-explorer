import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { getTerrainHeight } from './environment';

export interface Animal {
  mesh: THREE.Object3D;
  name: string;
  emoji: string;
  position: THREE.Vector3;
  origin: THREE.Vector3;
  state: 'idle' | 'walk' | 'run';
  animTime: number;
  velocity: THREE.Vector3;
}

const ANIMAL_DATA = [
  { name: 'Chicken', emoji: '🐔', scale: 0.3, color: 0xFFFFFF },
  { name: 'Deer', emoji: '🦌', scale: 0.8, color: 0x8B4513 },
  { name: 'Dog', emoji: '🐕', scale: 0.6, color: 0x8B4513 },
  { name: 'Horse', emoji: '🐴', scale: 1.0, color: 0x4A3728 },
  { name: 'Kitty', emoji: '🐱', scale: 0.4, color: 0xFFA500 },
  { name: 'Pinguin', emoji: '🐧', scale: 0.5, color: 0x2F2F2F },
  { name: 'Tiger', emoji: '🐯', scale: 0.9, color: 0xFF8C00 },
];

let texture: THREE.Texture | null = null;

function getTexture(): THREE.Texture {
  if (!texture) {
    const loader = new THREE.TextureLoader();
    texture = loader.load('/ithappy/Animals_FREE/Textures/Texture.png');
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

export async function createAnimals(scene: THREE.Scene): Promise<Animal[]> {
  const animals: Animal[] = [];
  const loader = new FBXLoader();
  const tex = getTexture();
  let loadedCount = 0;

  for (const data of ANIMAL_DATA) {
    try {
      const fbx = await loader.loadAsync(`/ithappy/Animals_FREE/Meshes/${data.name}_001.fbx`);

      // Apply texture and color
      fbx.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.material instanceof THREE.Material) {
            child.material = new THREE.MeshStandardMaterial({
              map: tex,
              color: data.color,
              roughness: 0.8,
              metalness: 0.1,
            });
          }
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      // Random position
      const x = (Math.random() - 0.5) * 150;
      const z = (Math.random() - 0.5) * 150;
      fbx.position.set(x, 0, z);
      fbx.rotation.y = Math.random() * Math.PI * 2;
      fbx.scale.setScalar(data.scale);

      scene.add(fbx);
      loadedCount++;

      animals.push({
        mesh: fbx,
        name: data.name,
        emoji: data.emoji,
        position: fbx.position.clone(),
        origin: new THREE.Vector3(x, 0, z),
        state: 'idle',
        animTime: 0,
        velocity: new THREE.Vector3(),
      });
    } catch (e) {
      console.error(`Failed to load ${data.name}:`, e);
    }
  }

  console.log(`Animals: loaded ${loadedCount}/${ANIMAL_DATA.length}`);
  return animals;
}

export function updateAnimals(animals: Animal[], playerPos: THREE.Vector3, delta: number): void {
  animals.forEach(animal => {
    animal.animTime += delta;

    const toPlayer = new THREE.Vector3().subVectors(playerPos, animal.position);
    toPlayer.y = 0;
    const dist = toPlayer.length();

    // Flee behavior when player is close
    if (dist < 15) {
      animal.state = 'run';
      const fleeDir = toPlayer.normalize().multiplyScalar(-1);
      animal.velocity.copy(fleeDir).multiplyScalar(8);
    } else if (dist < 30) {
      animal.state = 'walk';
      const wanderDir = new THREE.Vector3(
        Math.sin(animal.animTime * 0.5 + animal.origin.x),
        0,
        Math.cos(animal.animTime * 0.5 + animal.origin.z)
      );
      animal.velocity.copy(wanderDir).multiplyScalar(2);
    } else {
      animal.state = 'idle';
      animal.velocity.set(0, 0, 0);
    }

    // Apply movement
    if (animal.velocity.length() > 0) {
      animal.position.add(animal.velocity.clone().multiplyScalar(delta));
      animal.mesh.position.copy(animal.position);
      animal.mesh.rotation.y = Math.atan2(animal.velocity.x, animal.velocity.z);
    }

    // Snap to terrain height to prevent floating/sinking
    const terrainY = getTerrainHeight(animal.position.x, animal.position.z);
    animal.position.y = terrainY;

    // Idle bobbing animation (applied after terrain snap)
    if (animal.state === 'idle') {
      const bob = Math.sin(animal.animTime * 2) * 0.05;
      animal.mesh.position.y = terrainY + bob;
    } else {
      animal.mesh.position.y = terrainY;
    }
  });
}