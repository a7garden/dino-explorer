import * as THREE from 'three';
import { getColliders, Collider, getTerrainHeight, isInWater } from './environment';

export interface Player {
  camera: THREE.Camera;
  velocity: THREE.Vector3;
  direction: THREE.Vector3;
  isLocked: boolean;
  position: THREE.Vector3;
  radius: number;
}

export function createPlayer(camera: THREE.Camera): Player {
  const player: Player = {
    camera,
    velocity: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    isLocked: false,
    position: camera.position.clone(),
    radius: 0.5
  };

  let yaw = 0;
  let pitch = 0;

  // Pointer lock
  document.addEventListener('click', () => {
    if (!player.isLocked) {
      document.body.requestPointerLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    player.isLocked = document.pointerLockElement !== null;
  });

  // Mouse movement
  document.addEventListener('mousemove', (e) => {
    if (!player.isLocked) return;

    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, pitch));

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  });

  // Keyboard state
  const keys: Record<string, boolean> = {};
  document.addEventListener('keydown', (e) => { keys[e.code] = true; });
  document.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Store keys reference for update
  (player as any).keys = keys;
  (player as any).yaw = () => yaw;

  return player;
}

function checkCollision(newPos: THREE.Vector3, colliders: Collider[], playerRadius: number): boolean {
  for (const collider of colliders) {
    const dist = newPos.distanceTo(collider.position);
    if (dist < collider.radius + playerRadius) {
      return true;
    }
  }
  return false;
}

export function updatePlayer(player: Player, delta: number): void {
  if (!player.isLocked) return;

  const keys = (player as any).keys;
  const speed = 5;

  player.direction.set(0, 0, 0);
  if (keys['KeyW']) player.direction.z -= 1;
  if (keys['KeyS']) player.direction.z += 1;
  if (keys['KeyA']) player.direction.x -= 1;
  if (keys['KeyD']) player.direction.x += 1;

  if (player.direction.length() > 0) {
    player.direction.normalize();
    player.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), (player as any).yaw());

    // Calculate new position
    const moveVector = player.direction.clone().multiplyScalar(speed * delta);
    const newPos = player.camera.position.clone().add(moveVector);

    // Check if new position is in water - don't allow
    if (isInWater(newPos.x, newPos.z)) {
      // Try sliding along water edge
      const slideX = new THREE.Vector3(newPos.x, player.camera.position.y, player.camera.position.z);
      const slideZ = new THREE.Vector3(player.camera.position.x, player.camera.position.y, newPos.z);

      if (!isInWater(slideX.x, slideX.z) && !checkCollision(slideX, getColliders(), player.radius)) {
        player.camera.position.x = slideX.x;
      } else if (!isInWater(slideZ.x, slideZ.z) && !checkCollision(slideZ, getColliders(), player.radius)) {
        player.camera.position.z = slideZ.z;
      }
    } else {
      // Check collision with objects
      const colliders = getColliders();
      if (!checkCollision(newPos, colliders, player.radius)) {
        player.camera.position.copy(newPos);
      } else {
        // Try sliding along obstacles
        const slideX = new THREE.Vector3(newPos.x, player.camera.position.y, player.camera.position.z);
        const slideZ = new THREE.Vector3(player.camera.position.x, player.camera.position.y, newPos.z);

        if (!checkCollision(slideX, colliders, player.radius) && !isInWater(slideX.x, slideX.z)) {
          player.camera.position.x = slideX.x;
        }
        if (!checkCollision(slideZ, colliders, player.radius) && !isInWater(slideZ.x, slideZ.z)) {
          player.camera.position.z = slideZ.z;
        }
      }
    }
  }

  // Follow terrain height
  const terrainY = getTerrainHeight(player.camera.position.x, player.camera.position.z);
  player.camera.position.y = terrainY + 1.6;
  player.position.copy(player.camera.position);
}