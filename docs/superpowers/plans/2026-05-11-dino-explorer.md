# Dino Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a 3D low-poly dinosaur collection game where player explores a vast field in first-person and collects dinosaurs into inventory.

**Architecture:** Single-page Vite + TypeScript + Three.js application. Three.js handles 3D rendering, custom player controller for first-person movement, proximity-based interaction system for dinosaur collection, simple DOM-based UI for inventory display.

**Tech Stack:** Vite 5, TypeScript, Three.js r160+, vanilla CSS

---

## File Structure

```
dino-explorer/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.ts           # Entry point, game loop
│   ├── scene.ts          # Three.js scene, camera, renderer setup
│   ├── player.ts         # First-person controls (WASD + mouse look)
│   ├── dinosaurs.ts      # Dinosaur data, low-poly mesh creation
│   ├── environment.ts    # Ground, trees, rocks, lake
│   ├── interaction.ts   # Proximity detection & collection system
│   ├── inventory.ts      # Inventory state management
│   └── ui.ts             # HUD, inventory display, interaction prompts
└── public/
    └── (empty - using CDN Three.js via importmap)
```

---

## Task Breakdown

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "dino-explorer",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "three": "^0.160.0"
  },
  "devDependencies": {
    "@types/three": "^0.160.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create vite.config.ts**

```ts
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    port: 3000,
    open: true
  }
})
```

- [ ] **Step 4: Create index.html**

```html
<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dino Explorer</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { overflow: hidden; background: #87CEEB; }
      #game-container { width: 100vw; height: 100vh; }
      #ui-overlay {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 12px;
        padding: 16px 24px;
        background: rgba(255,255,255,0.85);
        border-radius: 16px;
        backdrop-filter: blur(8px);
        font-family: system-ui, sans-serif;
        z-index: 100;
      }
      #interaction-prompt {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 12px 24px;
        background: rgba(0,0,0,0.7);
        color: white;
        border-radius: 8px;
        font-family: system-ui, sans-serif;
        display: none;
        z-index: 100;
      }
      #crosshair {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 20px;
        height: 20px;
        border: 2px solid rgba(255,255,255,0.7);
        border-radius: 50%;
        z-index: 100;
        pointer-events: none;
      }
      #instructions {
        position: fixed;
        top: 20px;
        left: 20px;
        padding: 12px 16px;
        background: rgba(255,255,255,0.85);
        border-radius: 8px;
        font-family: system-ui, sans-serif;
        font-size: 14px;
        z-index: 100;
      }
      .inventory-slot {
        width: 64px;
        height: 64px;
        background: #f0f0f0;
        border: 2px solid #ddd;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32px;
      }
      .inventory-slot.filled {
        background: #e8f5e9;
        border-color: #81c784;
      }
    </style>
  </head>
  <body>
    <div id="game-container"></div>
    <div id="ui-overlay"></div>
    <div id="interaction-prompt">[E] 공룡 수집</div>
    <div id="crosshair"></div>
    <div id="instructions">
      <strong>조작법</strong><br>
      WASD - 이동<br>
      마우스 - 시점<br>
      E - 수집
    </div>
    <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.160.0/build/three.module.js"
      }
    }
    </script>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Create src/main.ts**

```ts
import * as THREE from 'three';
import { createScene } from './scene';
import { createPlayer, updatePlayer } from './player';
import { createDinosaurs } from './dinosaurs';
import { createEnvironment } from './environment';
import { setupInteraction } from './interaction';
import { setupUI } from './ui';

const container = document.getElementById('game-container')!;
const { scene, camera, renderer } = createScene(container);
const player = createPlayer(camera);
createEnvironment(scene);
const dinosaurs = createDinosaurs(scene);
const { checkInteraction } = setupInteraction(player, dinosaurs);
setupUI(dinosaurs);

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
requestAnimationFrame(animate);
```

---

### Task 2: Scene Setup (scene.ts)

**Files:**
- Create: `src/scene.ts`

- [ ] **Step 1: Create scene.ts**

```ts
import * as THREE from 'three';

export function createScene(container: HTMLElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);
  scene.fog = new THREE.Fog(0x87CEEB, 100, 500);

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
  container.appendChild(renderer.domElement);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(50, 100, 50);
  directionalLight.castShadow = true;
  scene.add(directionalLight);

  // Handle resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer };
}
```

---

### Task 3: Player Controls (player.ts)

**Files:**
- Create: `src/player.ts`

- [ ] **Step 1: Create player.ts**

```ts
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
```

---

### Task 4: Dinosaur Creation (dinosaurs.ts)

**Files:**
- Create: `src/dinosaurs.ts`

- [ ] **Step 1: Create dinosaurs.ts**

```ts
import * as THREE from 'three';

export interface Dinosaur {
  mesh: THREE.Group;
  name: string;
  emoji: string;
  collected: boolean;
  position: THREE.Vector3;
}

const DINOSAUR_DATA = [
  { name: '티라노사우루스', emoji: '🦖', scale: 2.5, color: 0x7CB342 },
  { name: '브라키오사우루스', emoji: '🦕', scale: 3.0, color: 0x66BB6A },
  { name: '트리케라톱스', emoji: '🦏', scale: 2.0, color: 0xFFB74D },
  { name: '스tegodon', emoji: '🦣', scale: 2.8, color: 0x90A4AE },
  { name: '파키케팔로사우루스', emoji: '🦎', scale: 1.5, color: 0xBA68C8 },
  { name: '아프로사우루스', emoji: '🦕', scale: 2.2, color: 0x81D4FA }
];

function createLowPolyDino(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();

  // Body
  const bodyGeo = new THREE.BoxGeometry(1.5 * scale, 1 * scale, 2.5 * scale);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.8 * scale;
  group.add(body);

  // Head
  const headGeo = new THREE.BoxGeometry(0.8 * scale, 0.7 * scale, 1 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.3 * scale, 1.3 * scale);
  group.add(head);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.3 * scale, 0.8 * scale, 0.3 * scale);
  const legMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.8) });

  const positions = [
    [-0.5 * scale, 0.4 * scale, 0.8 * scale],
    [0.5 * scale, 0.4 * scale, 0.8 * scale],
    [-0.5 * scale, 0.4 * scale, -0.8 * scale],
    [0.5 * scale, 0.4 * scale, -0.8 * scale]
  ];
  positions.forEach(pos => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail
  const tailGeo = new THREE.BoxGeometry(0.4 * scale, 0.3 * scale, 1.5 * scale);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.position.set(0, 0.9 * scale, -1.8 * scale);
  group.add(tail);

  return group;
}

export function createDinosaurs(scene: THREE.Scene): Dinosaur[] {
  const dinosaurs: Dinosaur[] = [];
  const area = 150;

  DINOSAUR_DATA.forEach((data, i) => {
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

    dinosaurs.push({
      mesh,
      name: data.name,
      emoji: data.emoji,
      collected: false,
      position: mesh.position.clone()
    });
  });

  return dinosaurs;
}
```

---

### Task 5: Environment Creation (environment.ts)

**Files:**
- Create: `src/environment.ts`

- [ ] **Step 1: Create environment.ts**

```ts
import * as THREE from 'three';

export function createEnvironment(scene: THREE.Scene): void {
  // Ground
  const groundGeo = new THREE.PlaneGeometry(500, 500, 50, 50);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x90C695 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Add slight terrain variation
  const vertices = groundGeo.attributes.position.array as Float32Array;
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i + 2] += Math.random() * 0.3;
  }
  groundGeo.computeVertexNormals();

  // Trees
  for (let i = 0; i < 40; i++) {
    const tree = createTree();
    const x = (Math.random() - 0.5) * 200;
    const z = (Math.random() - 0.5) * 200;
    tree.position.set(x, 0, z);
    scene.add(tree);
  }

  // Rocks
  for (let i = 0; i < 30; i++) {
    const rock = createRock();
    const x = (Math.random() - 0.5) * 180;
    const z = (Math.random() - 0.5) * 180;
    rock.position.set(x, 0, z);
    scene.add(rock);
  }

  // Lake
  const lakeGeo = new THREE.CircleGeometry(15, 32);
  const lakeMat = new THREE.MeshLambertMaterial({
    color: 0x4FC3F7,
    transparent: true,
    opacity: 0.8
  });
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(30, 0.1, -20);
  scene.add(lake);

  // Mountains in distance
  for (let i = 0; i < 5; i++) {
    const mountain = createMountain();
    const angle = (i / 5) * Math.PI * 2;
    const distance = 200 + Math.random() * 50;
    mountain.position.set(
      Math.cos(angle) * distance,
      0,
      Math.sin(angle) * distance
    );
    scene.add(mountain);
  }
}

function createTree(): THREE.Group {
  const group = new THREE.Group();

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 2, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8D6E63 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1;
  group.add(trunk);

  // Foliage
  const foliageGeo = new THREE.ConeGeometry(2, 4, 6);
  const foliageMat = new THREE.MeshLambertMaterial({ color: 0x66BB6A });
  const foliage = new THREE.Mesh(foliageGeo, foliageMat);
  foliage.position.y = 4;
  group.add(foliage);

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}

function createRock(): THREE.Group {
  const group = new THREE.Group();

  const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x9E9E9E });
  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.position.y = 0.5;
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.scale.set(
    0.8 + Math.random() * 0.8,
    0.5 + Math.random() * 0.5,
    0.8 + Math.random() * 0.8
  );
  group.add(rock);

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}

function createMountain(): THREE.Group {
  const group = new THREE.Group();

  const mountainGeo = new THREE.ConeGeometry(40, 60, 5);
  const mountainMat = new THREE.MeshLambertMaterial({ color: 0x78909C });
  const mountain = new THREE.Mesh(mountainGeo, mountainMat);
  mountain.position.y = 20;
  group.add(mountain);

  // Snow cap
  const snowGeo = new THREE.ConeGeometry(15, 15, 5);
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
  const snow = new THREE.Mesh(snowGeo, snowMat);
  snow.position.y = 45;
  group.add(snow);

  return group;
}
```

---

### Task 6: Interaction System (interaction.ts)

**Files:**
- Create: `src/interaction.ts`

- [ ] **Step 1: Create interaction.ts**

```ts
import * as THREE from 'three';
import { Player } from './player';
import { Dinosaur } from './dinosaurs';
import { addToInventory } from './inventory';
import { showPrompt, hidePrompt } from './ui';

export function setupInteraction(player: Player, dinosaurs: Dinosaur[]) {
  const prompt = document.getElementById('interaction-prompt')!;
  let nearbyDino: Dinosaur | null = null;

  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && nearbyDino && !nearbyDino.collected) {
      collectDino(nearbyDino);
    }
  });

  function checkInteraction(): void {
    const playerPos = player.camera.position;
    let closest: Dinosaur | null = null;
    let closestDist = Infinity;

    dinosaurs.forEach(dino => {
      if (dino.collected) return;
      const dist = playerPos.distanceTo(dino.position);
      if (dist < 5 && dist < closestDist) {
        closest = dino;
        closestDist = dist;
      }
    });

    if (closest !== nearbyDino) {
      nearbyDino = closest;
      if (nearbyDino) {
        prompt.style.display = 'block';
        prompt.textContent = `[E] ${nearbyDino.name} 수집`;
      } else {
        prompt.style.display = 'none';
      }
    }
  }

  function collectDino(dino: Dinosaur): void {
    dino.collected = true;
    dino.mesh.visible = false;
    addToInventory(dino);
    nearbyDino = null;
    prompt.style.display = 'none';
  }

  return { checkInteraction };
}
```

---

### Task 7: Inventory System (inventory.ts)

**Files:**
- Create: `src/inventory.ts`

- [ ] **Step 1: Create inventory.ts**

```ts
import { Dinosaur } from './dinosaurs';

const MAX_SLOTS = 8;
let collectedDinos: Dinosaur[] = [];

export function addToInventory(dino: Dinosaur): void {
  if (collectedDinos.length >= MAX_SLOTS) return;
  collectedDinos.push(dino);
}

export function getInventory(): Dinosaur[] {
  return [...collectedDinos];
}
```

---

### Task 8: UI System (ui.ts)

**Files:**
- Create: `src/ui.ts`

- [ ] **Step 1: Create ui.ts**

```ts
import { Dinosaur } from './dinosaurs';
import { Dinosaur as DinosaurData } from './dinosaurs';
import { getInventory } from './inventory';

const uiOverlay = document.getElementById('ui-overlay')!;

export function setupUI(dinosaurs: DinosaurData[]): void {
  renderInventory();
}

export function renderInventory(): void {
  const inventory = getInventory();
  uiOverlay.innerHTML = '';

  inventory.forEach(dino => {
    const slot = document.createElement('div');
    slot.className = 'inventory-slot filled';
    slot.textContent = dino.emoji;
    slot.title = dino.name;
    uiOverlay.appendChild(slot);
  });

  // Empty slots
  for (let i = inventory.length; i < 8; i++) {
    const slot = document.createElement('div');
    slot.className = 'inventory-slot';
    uiOverlay.appendChild(slot);
  }
}

export function showPrompt(message: string): void {
  const prompt = document.getElementById('interaction-prompt')!;
  prompt.textContent = message;
  prompt.style.display = 'block';
}

export function hidePrompt(): void {
  const prompt = document.getElementById('interaction-prompt')!;
  prompt.style.display = 'none';
}
```

---

## Spec Coverage Check

| Spec Section | Tasks |
|--------------|-------|
| 1인칭 탐험 | Task 1 (index.html pointer lock), Task 3 (player.ts) |
| 공룡 수집 | Task 4 (dinosaurs.ts), Task 6 (interaction.ts), Task 7 (inventory.ts) |
| 파스텔 몽환 분위기 | Task 1 (pastel colors), Task 5 (environment.ts with fog) |
| 공룡 6종 | Task 4 (DINOSAUR_DATA with 6 types) |
| 식물/환경 | Task 5 (trees, rocks, lake) |
| WASD + 마우스 | Task 3 (player.ts) |
| E 키 수집 | Task 6 (interaction.ts) |
| 인벤토리 UI | Task 1 (index.html UI), Task 8 (ui.ts) |

---

## Dependencies

- `three` ^0.160.0
- Vite 5.x
- TypeScript 5.x