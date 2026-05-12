import * as THREE from 'three';
import { getColliders, Collider, getTerrainHeight } from './environment';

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

    // Calculate target XZ position
    const targetX = player.camera.position.x + player.direction.x * speed * delta;
    const targetZ = player.camera.position.z + player.direction.z * speed * delta;

    // Get terrain height at target position
    const targetTerrainY = getTerrainHeight(targetX, targetZ);

    // Create target position using terrain height at destination
    const newPos = new THREE.Vector3(targetX, targetTerrainY, targetZ);

    // Check collision with objects (terrain is handled separately)
    const colliders = getColliders();
    if (!checkCollision(newPos, colliders, player.radius)) {
      player.camera.position.x = targetX;
      player.camera.position.z = targetZ;
    } else {
      // Try sliding along obstacles
      const slideX = new THREE.Vector3(targetX, targetTerrainY, player.camera.position.z);
      const slideZ = new THREE.Vector3(player.camera.position.x, targetTerrainY, targetZ);

      if (!checkCollision(slideX, colliders, player.radius)) {
        player.camera.position.x = targetX;
      } else if (!checkCollision(slideZ, colliders, player.radius)) {
        player.camera.position.z = targetZ;
      }
    }
  }

  // Follow terrain height with smooth interpolation
  const terrainY = getTerrainHeight(player.camera.position.x, player.camera.position.z);
  const targetY = terrainY + 1.6;
  // Use minimum to prevent going below terrain
  const newY = Math.max(player.camera.position.y, targetY);
  player.camera.position.y += (newY - player.camera.position.y) * 0.2;
  player.position.copy(player.camera.position);
}