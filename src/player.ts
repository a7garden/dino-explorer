import * as THREE from 'three';

export interface Player {
  camera: THREE.Camera;
  velocity: THREE.Vector3;
  direction: THREE.Vector3;
  isLocked: boolean;
}

export function createPlayer(camera: THREE.Camera): Player {
  const player: Player = {
    camera,
    velocity: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    isLocked: false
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
    player.camera.position.add(player.direction.multiplyScalar(speed * delta));
  }

  // Keep at ground level
  player.camera.position.y = 1.6;
}