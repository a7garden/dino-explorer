import * as THREE from 'three';

export enum DinoState {
  WANDER = 'WANDER',
  IDLE = 'IDLE',
  FLEE = 'FLEE'
}

export interface DinoAI {
  state: DinoState;
  target: THREE.Vector3;
  waitTimer: number;
  fleeTarget: THREE.Vector3;
}

export interface DinoTypeConfig {
  speed: number;
  fleeThreshold: number;  // distance to trigger flee (0 = never flees)
  idleDuration: number;    // seconds to stay idle
  wanderRadius: number;    // max distance from origin
}

export const DINO_CONFIGS: Record<string, DinoTypeConfig> = {
  '티라노사우루스': { speed: 2.5, fleeThreshold: 0, idleDuration: 3, wanderRadius: 30 },
  '브라키오사우루스': { speed: 2, fleeThreshold: 0, idleDuration: 4, wanderRadius: 25 },
  '트리케라톱스': { speed: 3, fleeThreshold: 0, idleDuration: 3, wanderRadius: 20 },
  '스tegodon': { speed: 2, fleeThreshold: 0, idleDuration: 5, wanderRadius: 20 },
  '파키케팔로사우루스': { speed: 3.5, fleeThreshold: 20, idleDuration: 2, wanderRadius: 15 },
  '아프로사우루스': { speed: 4, fleeThreshold: 25, idleDuration: 2, wanderRadius: 20 }
};

export function createDinoAI(origin: THREE.Vector3): DinoAI {
  return {
    state: DinoState.WANDER,
    target: getRandomTarget(origin, 20),
    waitTimer: 0,
    fleeTarget: new THREE.Vector3()
  };
}

export function updateDinoAI(
  ai: DinoAI,
  config: DinoTypeConfig,
  position: THREE.Vector3,
  playerPos: THREE.Vector3,
  delta: number
): { targetPos: THREE.Vector3 | null, isFleeing: boolean } {
  const distToPlayer = position.distanceTo(playerPos);

  // State transitions
  switch (ai.state) {
    case DinoState.WANDER:
      if (config.fleeThreshold > 0 && distToPlayer < config.fleeThreshold) {
        ai.state = DinoState.FLEE;
        ai.fleeTarget = getFleeDirection(position, playerPos);
      }
      break;

    case DinoState.IDLE:
      ai.waitTimer -= delta;
      if (ai.waitTimer <= 0) {
        ai.state = DinoState.WANDER;
        ai.target = getRandomTarget(position, config.wanderRadius);
      }
      if (config.fleeThreshold > 0 && distToPlayer < config.fleeThreshold) {
        ai.state = DinoState.FLEE;
        ai.fleeTarget = getFleeDirection(position, playerPos);
      }
      break;

    case DinoState.FLEE:
      if (distToPlayer > config.fleeThreshold * 2) {
        ai.state = DinoState.IDLE;
        ai.waitTimer = config.idleDuration;
      }
      break;
  }

  // Behavior based on state
  switch (ai.state) {
    case DinoState.WANDER:
      return { targetPos: ai.target, isFleeing: false };

    case DinoState.IDLE:
      return { targetPos: null, isFleeing: false };

    case DinoState.FLEE:
      return { targetPos: ai.fleeTarget, isFleeing: true };
  }
}

function getRandomTarget(origin: THREE.Vector3, radius: number): THREE.Vector3 {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.random() * radius;
  return new THREE.Vector3(
    origin.x + Math.cos(angle) * distance,
    0,
    origin.z + Math.sin(angle) * distance
  );
}

function getFleeDirection(position: THREE.Vector3, threatPos: THREE.Vector3): THREE.Vector3 {
  const direction = new THREE.Vector3().subVectors(position, threatPos).normalize();
  const fleeTarget = position.clone().add(direction.multiplyScalar(30));
  return fleeTarget;
}