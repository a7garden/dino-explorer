# Dino AI & Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add complex FSM-based AI and walking animation to dinosaurs - leg movement, body bounce, tail sway, with WANDER/IDLE/FLEE states and per-species behavior.

**Architecture:** Extend Dinosaur interface with AI state machine. Each dinosaur has its own update loop handling state transitions and animation. Animation uses procedural bone-style rotation on leg joints.

**Tech Stack:** Three.js, TypeScript, existing Vite project

---

## File Structure

```
src/
├── dinosaurs.ts          # Modify: Add AI state machine, animation data
├── dinoAI.ts             # Create: FSM states, transition logic, movement
└── dinoAnimation.ts      # Create: Procedural leg animation, body bounce, tail sway
```

---

## Task Breakdown

### Task 1: Dino AI State Machine (dinoAI.ts)

**Files:**
- Create: `src/dinoAI.ts`

- [ ] **Step 1: Create dinoAI.ts with FSM states and transitions**

```ts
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
```

---

### Task 2: Dino Animation System (dinoAnimation.ts)

**Files:**
- Create: `src/dinoAnimation.ts`

- [ ] **Step 1: Create dinoAnimation.ts with procedural animation**

```ts
import * as THREE from 'three';

export interface LegJoints {
  frontLeft: THREE.Mesh;
  frontRight: THREE.Mesh;
  backLeft: THREE.Mesh;
  backRight: THREE.Mesh;
}

export interface DinoAnimationState {
  legJoints: LegJoints;
  body: THREE.Mesh;
  tail: THREE.Mesh;
  head: THREE.Mesh;
  walkPhase: number;
  isMoving: boolean;
  isFleeing: boolean;
}

export function createDinoAnimationState(mesh: THREE.Group, isBiped: boolean): DinoAnimationState {
  const body = mesh.children.find(c => c.position.y > 0.5 * (mesh.scale.y || 1)) as THREE.Mesh;

  // Find legs by position
  const legs: THREE.Mesh[] = [];
  mesh.children.forEach(child => {
    if (child instanceof THREE.Mesh) {
      const pos = child.position;
      // Legs are below body and at various Z positions
      if (child.geometry.type === 'BoxGeometry') {
        const dims = child.geometry.parameters;
        if (dims.height && dims.height > 0.5 && dims.width < dims.height) {
          legs.push(child);
        }
      }
    }
  });

  // Sort legs: front-left, front-right, back-left, back-right
  const sortedLegs = legs.sort((a, b) => {
    const zDiff = b.position.z - a.position.z;
    if (Math.abs(zDiff) > 0.5) return zDiff;
    return a.position.x - b.position.x;
  });

  // Take first 4 legs
  const legJoints: LegJoints = {
    frontLeft: sortedLegs[0] || legs[0],
    frontRight: sortedLegs[1] || legs[1],
    backLeft: sortedLegs[2] || legs[2],
    backRight: sortedLegs[3] || legs[3]
  };

  const tail = mesh.children.find(c =>
    c.position.z < -1 && Math.abs(c.position.y - 0.9 * (mesh.scale.y || 1)) < 0.3
  );

  const head = mesh.children.find(c =>
    c.position.z > 1 && c.position.y > 1 * (mesh.scale.y || 1)
  );

  return {
    legJoints,
    body,
    tail,
    head,
    walkPhase: 0,
    isMoving: false,
    isFleeing: false
  };
}

export function updateDinoAnimation(
  animState: DinoAnimationState,
  isMoving: boolean,
  isFleeing: boolean,
  speed: number,
  delta: number
): void {
  animState.isMoving = isMoving;
  animState.isFleeing = isFleeing;

  if (!animState.legJoints.frontLeft) return;

  const walkSpeed = isFleeing ? speed * 1.8 : speed;
  const bounceAmount = isFleeing ? 0.15 : 0.08;

  if (isMoving) {
    // Update walk phase
    animState.walkPhase += delta * walkSpeed * 2;

    // Animate legs in pairs (diagonal pairs for quadrupeds)
    const legSwing = Math.sin(animState.walkPhase) * 0.4;
    const legSwingAlt = Math.sin(animState.walkPhase + Math.PI) * 0.4;

    // Front left + back right move together
    if (animState.legJoints.frontLeft) {
      animState.legJoints.frontLeft.rotation.x = legSwing;
    }
    if (animState.legJoints.backRight) {
      animState.legJoints.backRight.rotation.x = legSwing;
    }

    // Front right + back left move together
    if (animState.legJoints.frontRight) {
      animState.legJoints.frontRight.rotation.x = legSwingAlt;
    }
    if (animState.legJoints.backLeft) {
      animState.legJoints.backLeft.rotation.x = legSwingAlt;
    }

    // Body bounce
    if (animState.body) {
      animState.body.position.y = 0.8 * (animState.body.parent?.scale.y || 1) +
        Math.abs(Math.sin(animState.walkPhase * 2)) * bounceAmount;
    }

    // Tail sway
    if (animState.tail) {
      animState.tail.rotation.y = Math.sin(animState.walkPhase * 0.8) * 0.3;
    }

    // Head bob
    if (animState.head) {
      animState.head.rotation.x = Math.sin(animState.walkPhase) * 0.1;
    }
  } else {
    // Reset to neutral positions
    const legs = animState.legJoints;
    if (legs.frontLeft) legs.frontLeft.rotation.x *= 0.9;
    if (legs.frontRight) legs.frontRight.rotation.x *= 0.9;
    if (legs.backLeft) legs.backLeft.rotation.x *= 0.9;
    if (legs.backRight) legs.backRight.rotation.x *= 0.9;

    if (animState.body) {
      const baseY = 0.8 * (animState.body.parent?.scale.y || 1);
      animState.body.position.y = baseY;
    }

    if (animState.tail) {
      animState.tail.rotation.y *= 0.95;
    }

    if (animState.head) {
      animState.head.rotation.x *= 0.95;
    }
  }
}
```

---

### Task 3: Integrate AI & Animation into dinosaurs.ts

**Files:**
- Modify: `src/dinosaurs.ts`

- [ ] **Step 1: Update Dinosaur interface to include AI and animation**

```ts
import * as THREE from 'three';
import { DinoAI, DinoState, DinoTypeConfig, DINO_CONFIGS, createDinoAI, updateDinoAI } from './dinoAI';
import { DinoAnimationState, createDinoAnimationState, updateDinoAnimation } from './dinoAnimation';

export interface Dinosaur {
  mesh: THREE.Group;
  name: string;
  emoji: string;
  collected: boolean;
  position: THREE.Vector3;
  // AI
  ai: DinoAI;
  config: DinoTypeConfig;
  animState: DinoAnimationState;
  origin: THREE.Vector3;  // spawn position for wander radius
}
```

- [ ] **Step 2: Update createDinosaurs to initialize AI and animation**

```ts
export function createDinosaurs(scene: THREE.Scene): Dinosaur[] {
  const dinosaurs: Dinosaur[] = [];
  const area = 150;

  DINOSAUR_DATA.forEach((data) => {
    const mesh = createLowPolyDino(data.color, data.scale);

    // Random position
    const x = (Math.random() - 0.5) * area;
    const z = (Math.random() - 0.5) * area;
    mesh.position.set(x, 0, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;

    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    scene.add(mesh);

    // Create AI and animation state
    const origin = new THREE.Vector3(x, 0, z);
    const ai = createDinoAI(origin);
    const config = DINO_CONFIGS[data.name] || { speed: 3, fleeThreshold: 0, idleDuration: 3, wanderRadius: 20 };
    const animState = createDinoAnimationState(mesh, data.name === '티라노사우루스');

    dinosaurs.push({
      mesh,
      name: data.name,
      emoji: data.emoji,
      collected: false,
      position: mesh.position.clone(),
      ai,
      config,
      animState,
      origin
    });
  });

  return dinosaurs;
}
```

- [ ] **Step 3: Add updateDinosaurs function to main.ts call signature**

```ts
export function updateDinosaurs(dinosaurs: Dinosaur[], playerPos: THREE.Vector3, delta: number): void {
  dinosaurs.forEach(dino => {
    if (dino.collected) return;

    const { targetPos, isFleeing } = updateDinoAI(dino.ai, dino.config, dino.position, playerPos, delta);

    if (targetPos) {
      // Move towards target
      const direction = new THREE.Vector3().subVectors(targetPos, dino.position);
      direction.y = 0;
      const distance = direction.length();

      if (distance > 0.5) {
        direction.normalize();
        dino.position.add(direction.multiplyScalar(dino.config.speed * delta));
        dino.mesh.position.copy(dino.position);

        // Face movement direction
        dino.mesh.rotation.y = Math.atan2(direction.x, direction.z);

        updateDinoAnimation(dino.animState, true, isFleeing, dino.config.speed, delta);
      } else {
        // Reached target - go to idle
        dino.ai.state = DinoState.IDLE;
        dino.ai.waitTimer = dino.config.idleDuration;
        updateDinoAnimation(dino.animState, false, isFleeing, dino.config.speed, delta);
      }
    } else {
      updateDinoAnimation(dino.animState, false, isFleeing, dino.config.speed, delta);
    }
  });
}
```

- [ ] **Step 4: Update main.ts to call updateDinosaurs in game loop**

Find in main.ts:
```ts
// Game loop
let lastTime = 0;
function animate(time: number) {
  const delta = (time - lastTime) / 1000;
  lastTime = time;

  updatePlayer(player, delta);
  checkInteraction();

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
```

Change to:
```ts
// Game loop
let lastTime = 0;
function animate(time: number) {
  const delta = (time - lastTime) / 1000;
  lastTime = time;

  updatePlayer(player, delta);
  updateDinosaurs(dinosaurs, player.camera.position, delta);  // ADD THIS LINE
  checkInteraction();

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
```

Also update the import in main.ts to include `updateDinosaurs`.

---

## Spec Coverage Check

| Spec Section | Tasks |
|--------------|-------|
| FSM states (WANDER/IDLE/FLEE) | Task 1 (dinoAI.ts) |
| State transitions | Task 1 |
| Per-species behavior (fleeThreshold) | Task 1 (DINO_CONFIGS) |
| Leg animation (paired movement) | Task 2 (dinoAnimation.ts) |
| Body bounce | Task 2 |
| Tail sway | Task 2 |
| Head bob | Task 2 |
| Flee speed boost | Task 2 |
| Integration into main.ts | Task 3 |

---

## Dependencies

No new dependencies - uses existing Three.js and TypeScript setup.