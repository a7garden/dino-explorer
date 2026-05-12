import * as THREE from 'three';
import { DinoAI, DinoState, DinoTypeConfig, DINO_CONFIGS, createDinoAI, updateDinoAI } from './dinoAI';
import { DinoAnimationState, createDinoAnimationState, updateDinoAnimation } from './dinoAnimation';
import { getTerrainHeight } from './environment';

export interface Dinosaur {
  mesh: THREE.Group;
  name: string;
  emoji: string;
  collected: boolean;
  position: THREE.Vector3;
  ai: DinoAI;
  config: DinoTypeConfig;
  animState: DinoAnimationState;
  origin: THREE.Vector3;
}

const DINOSAUR_DATA = [
  { name: '티라노사우루스', emoji: '🦖', scale: 2.0, color: 0x7CB342 },
  { name: '브라키오사우루스', emoji: '🦕', scale: 1.3, color: 0x66BB6A },
  { name: '트리케라톱스', emoji: '🦏', scale: 1.2, color: 0xFFB74D },
  { name: '스tegodon', emoji: '🦣', scale: 1.2, color: 0x90A4AE },
  { name: '파키케팔로사우루스', emoji: '🦎', scale: 1.2, color: 0xBA68C8 },
  { name: '아프로사우루스', emoji: '🦕', scale: 1.0, color: 0x81D4FA }
];

function createBoxLimb(width: number, height: number, depth: number, color: number): THREE.Mesh {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'leg';
  mesh.position.y = -height / 2; // Position so bottom is at y=0
  return mesh;
}

function createTRex(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.7).getHex();
  const lightColor = new THREE.Color(color).multiplyScalar(1.1).getHex();

  // Large body
  const bodyGeo = new THREE.BoxGeometry(1.4 * scale, 1.2 * scale, 2.5 * scale);
  const bodyMat = new THREE.MeshLambertMaterial({ color: lightColor });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.3 * scale;
  body.name = 'body';
  group.add(body);

  // Smaller lower belly
  const bellyGeo = new THREE.BoxGeometry(0.9 * scale, 0.5 * scale, 1.8 * scale);
  const belly = new THREE.Mesh(bellyGeo, bodyMat);
  belly.position.set(0, 0.7 * scale, 0);
  group.add(belly);

  // Big head
  const headGeo = new THREE.BoxGeometry(1.0 * scale, 0.8 * scale, 1.2 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.7 * scale, 1.5 * scale);
  head.name = 'head';
  group.add(head);

  // Snout
  const snoutGeo = new THREE.BoxGeometry(0.6 * scale, 0.4 * scale, 0.7 * scale);
  const snout = new THREE.Mesh(snoutGeo, bodyMat);
  snout.position.set(0, 1.4 * scale, 2.0 * scale);
  group.add(snout);

  // Jaw
  const jawGeo = new THREE.BoxGeometry(0.5 * scale, 0.2 * scale, 0.6 * scale);
  const jaw = new THREE.Mesh(jawGeo, new THREE.MeshLambertMaterial({ color: darkColor }));
  jaw.position.set(0, 1.15 * scale, 1.9 * scale);
  group.add(jaw);

  // Tiny arms
  [-0.55, 0.55].forEach(x => {
    const armGeo = new THREE.BoxGeometry(0.12 * scale, 0.35 * scale, 0.1 * scale);
    const arm = new THREE.Mesh(armGeo, new THREE.MeshLambertMaterial({ color: darkColor }));
    arm.position.set(x * scale, 0.95 * scale, 1.0 * scale);
    arm.rotation.z = x > 0 ? -0.5 : 0.5;
    group.add(arm);
  });

  // Legs - big thighs
  const legY = 0.5 * scale;
  const thigh1 = createBoxLimb(0.4 * scale, 0.9 * scale, 0.4 * scale, darkColor);
  thigh1.position.set(-0.5 * scale, legY, 0.7 * scale);
  group.add(thigh1);

  const thigh2 = createBoxLimb(0.4 * scale, 0.9 * scale, 0.4 * scale, darkColor);
  thigh2.position.set(0.5 * scale, legY, 0.7 * scale);
  group.add(thigh2);

  const shin1 = createBoxLimb(0.25 * scale, 0.7 * scale, 0.25 * scale, darkColor);
  shin1.position.set(-0.5 * scale, 0.25 * scale, 0.7 * scale);
  group.add(shin1);

  const shin2 = createBoxLimb(0.25 * scale, 0.7 * scale, 0.25 * scale, darkColor);
  shin2.position.set(0.5 * scale, 0.25 * scale, 0.7 * scale);
  group.add(shin2);

  // Back legs (smaller)
  const backLeg1 = createBoxLimb(0.3 * scale, 0.6 * scale, 0.3 * scale, darkColor);
  backLeg1.position.set(-0.45 * scale, 0.4 * scale, -0.8 * scale);
  group.add(backLeg1);

  const backLeg2 = createBoxLimb(0.3 * scale, 0.6 * scale, 0.3 * scale, darkColor);
  backLeg2.position.set(0.45 * scale, 0.4 * scale, -0.8 * scale);
  group.add(backLeg2);

  // Tail - thick
  const tailGeo = new THREE.CylinderGeometry(0.35 * scale, 0.18 * scale, 2.5 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.15;
  tail.position.set(0, 1.0 * scale, -2.0 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createBrachiosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Massive body
  const bodyGeo = new THREE.SphereGeometry(1.3 * scale, 7, 5);
  bodyGeo.scale(1.3, 0.9, 1.8);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 2.0 * scale;
  body.name = 'body';
  group.add(body);

  // Lower body / belly to connect with legs
  const bellyGeo = new THREE.CylinderGeometry(0.9 * scale, 0.7 * scale, 1.2 * scale, 6);
  const belly = new THREE.Mesh(bellyGeo, bodyMat);
  belly.position.y = 1.0 * scale;
  group.add(belly);

  // Long neck - multiple segments
  const neckSegments = 4;
  for (let i = 0; i < neckSegments; i++) {
    const segScale = 1.0 - (i * 0.12);
    const segGeo = new THREE.CylinderGeometry(0.32 * scale * segScale, 0.38 * scale * segScale, 0.6 * scale, 6);
    const seg = new THREE.Mesh(segGeo, bodyMat);
    seg.position.set(0, 2.6 * scale + (i * 0.5 * scale), 0.6 * scale);
    seg.rotation.x = -0.2;
    group.add(seg);
  }

  // Head
  const headGeo = new THREE.BoxGeometry(0.5 * scale, 0.5 * scale, 0.7 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 4.8 * scale, 0.7 * scale);
  head.name = 'head';
  group.add(head);

  // Four pillar legs - positioned to reach ground
  const legY = 0.6 * scale;
  const legPositions = [
    [-0.7 * scale, legY, 0.8 * scale],
    [0.7 * scale, legY, 0.8 * scale],
    [-0.65 * scale, legY, -0.8 * scale],
    [0.65 * scale, legY, -0.8 * scale]
  ];

  legPositions.forEach(pos => {
    const leg = createBoxLimb(0.35 * scale, 1.2 * scale, 0.35 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail
  const tailGeo = new THREE.CylinderGeometry(0.22 * scale, 0.1 * scale, 2.5 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.2;
  tail.position.set(0, 1.5 * scale, -2.2 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createTriceratops(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.75).getHex();

  // Heavy body
  const bodyGeo = new THREE.SphereGeometry(1.1 * scale, 7, 5);
  bodyGeo.scale(1.4, 0.9, 1.6);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.2 * scale;
  body.name = 'body';
  group.add(body);

  // Lower belly to connect to legs
  const bellyGeo = new THREE.CylinderGeometry(0.7 * scale, 0.5 * scale, 0.9 * scale, 6);
  const belly = new THREE.Mesh(bellyGeo, bodyMat);
  belly.position.y = 0.55 * scale;
  group.add(belly);

  // Frill (neck shield)
  const frillGeo = new THREE.CylinderGeometry(0.9 * scale, 1.0 * scale, 0.12 * scale, 8);
  const frillMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.85).getHex() });
  const frill = new THREE.Mesh(frillGeo, frillMat);
  frill.rotation.x = Math.PI / 2;
  frill.position.set(0, 1.6 * scale, -0.5 * scale);
  group.add(frill);

  // Head
  const headGeo = new THREE.BoxGeometry(0.9 * scale, 0.7 * scale, 1.1 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.25 * scale, 0.9 * scale);
  head.name = 'head';
  group.add(head);

  // Beak
  const beakGeo = new THREE.BoxGeometry(0.5 * scale, 0.25 * scale, 0.4 * scale);
  const beak = new THREE.Mesh(beakGeo, bodyMat);
  beak.position.set(0, 1.0 * scale, 1.5 * scale);
  group.add(beak);

  // Horns
  const hornGeo = new THREE.ConeGeometry(0.1 * scale, 0.7 * scale, 6);

  // Two brow horns
  [-0.35, 0.35].forEach(x => {
    const horn = new THREE.Mesh(hornGeo, new THREE.MeshLambertMaterial({ color: 0xFFF8E1 }));
    horn.position.set(x * scale, 1.8 * scale, 1.1 * scale);
    horn.rotation.x = -0.2;
    group.add(horn);
  });

  // Nose horn
  const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.4 * scale, 6), new THREE.MeshLambertMaterial({ color: 0xFFF8E1 }));
  noseHorn.position.set(0, 1.4 * scale, 1.6 * scale);
  noseHorn.rotation.x = -0.3;
  group.add(noseHorn);

  // Four sturdy legs - positioned lower
  const legY = 0.5 * scale;
  const legPositions = [
    [-0.6 * scale, legY, 0.7 * scale],
    [0.6 * scale, legY, 0.7 * scale],
    [-0.55 * scale, legY, -0.6 * scale],
    [0.55 * scale, legY, -0.6 * scale]
  ];

  legPositions.forEach(pos => {
    const leg = createBoxLimb(0.3 * scale, 0.8 * scale, 0.3 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Short tail
  const tailGeo = new THREE.CylinderGeometry(0.18 * scale, 0.12 * scale, 1.2 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.9 * scale, -1.5 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createStegodon(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Massive body
  const bodyGeo = new THREE.SphereGeometry(1.2 * scale, 7, 5);
  bodyGeo.scale(1.5, 0.95, 1.8);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.6 * scale;
  body.name = 'body';
  group.add(body);

  // Lower belly to connect body to legs
  const bellyGeo = new THREE.CylinderGeometry(0.8 * scale, 0.6 * scale, 1.0 * scale, 6);
  const belly = new THREE.Mesh(bellyGeo, bodyMat);
  belly.position.y = 0.7 * scale;
  group.add(belly);

  // Head
  const headGeo = new THREE.BoxGeometry(0.9 * scale, 0.8 * scale, 1.2 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.5 * scale, 1.2 * scale);
  head.name = 'head';
  group.add(head);

  // Big ears
  [-0.85, 0.85].forEach(x => {
    const earGeo = new THREE.CylinderGeometry(0.5 * scale, 0.6 * scale, 0.1 * scale, 8);
    const ear = new THREE.Mesh(earGeo, new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(1.1).getHex() }));
    ear.rotation.z = Math.PI / 2;
    ear.position.set(x * scale, 1.7 * scale, 0.4 * scale);
    group.add(ear);
  });

  // Tusks
  [-0.4, 0.4].forEach(x => {
    const tuskGeo = new THREE.CylinderGeometry(0.06 * scale, 0.03 * scale, 1.6 * scale, 6);
    const tusk = new THREE.Mesh(tuskGeo, new THREE.MeshLambertMaterial({ color: 0xF5F5DC }));
    tusk.position.set(x * scale, 1.1 * scale, 1.6 * scale);
    tusk.rotation.x = 0.5;
    tusk.rotation.z = x > 0 ? 0.2 : -0.2;
    group.add(tusk);
  });

  // Four massive legs - positioned lower to reach ground
  const legY = 0.5 * scale;
  const legPositions = [
    [-0.65 * scale, legY, 0.8 * scale],
    [0.65 * scale, legY, 0.8 * scale],
    [-0.6 * scale, legY, -0.7 * scale],
    [0.6 * scale, legY, -0.7 * scale]
  ];

  legPositions.forEach(pos => {
    const leg = createBoxLimb(0.35 * scale, 1.1 * scale, 0.35 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail
  const tailGeo = new THREE.CylinderGeometry(0.18 * scale, 0.1 * scale, 1.6 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 1.2 * scale, -1.8 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createPachycephalosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Round body
  const bodyGeo = new THREE.SphereGeometry(0.95 * scale, 7, 5);
  bodyGeo.scale(1.2, 0.9, 1.5);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.1 * scale;
  body.name = 'body';
  group.add(body);

  // Thick skull dome
  const domeGeo = new THREE.SphereGeometry(0.55 * scale, 7, 5);
  const domeMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(1.2).getHex() });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.set(0, 1.6 * scale, 0.5 * scale);
  dome.scale.set(1, 0.75, 1);
  group.add(dome);

  // Face
  const faceGeo = new THREE.BoxGeometry(0.5 * scale, 0.4 * scale, 0.6 * scale);
  const face = new THREE.Mesh(faceGeo, bodyMat);
  face.position.set(0, 1.15 * scale, 1.0 * scale);
  face.name = 'head';
  group.add(face);

  // Back legs (stronger for bipedal)
  const legY = 0.5 * scale;
  const backLeg1 = createBoxLimb(0.35 * scale, 0.95 * scale, 0.35 * scale, darkColor);
  backLeg1.position.set(-0.4 * scale, legY, -0.4 * scale);
  group.add(backLeg1);

  const backLeg2 = createBoxLimb(0.35 * scale, 0.95 * scale, 0.35 * scale, darkColor);
  backLeg2.position.set(0.4 * scale, legY, -0.4 * scale);
  group.add(backLeg2);

  // Front legs (smaller)
  const frontLeg1 = createBoxLimb(0.22 * scale, 0.6 * scale, 0.22 * scale, darkColor);
  frontLeg1.position.set(-0.35 * scale, 0.35 * scale, 0.5 * scale);
  group.add(frontLeg1);

  const frontLeg2 = createBoxLimb(0.22 * scale, 0.6 * scale, 0.22 * scale, darkColor);
  frontLeg2.position.set(0.35 * scale, 0.35 * scale, 0.5 * scale);
  group.add(frontLeg2);

  // Thick tail
  const tailGeo = new THREE.CylinderGeometry(0.28 * scale, 0.15 * scale, 1.8 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.15;
  tail.position.set(0, 0.85 * scale, -1.5 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createAphrosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Smaller elongated body
  const bodyGeo = new THREE.SphereGeometry(0.9 * scale, 7, 5);
  bodyGeo.scale(1.2, 0.85, 1.6);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.3 * scale;
  body.name = 'body';
  group.add(body);

  // Lower belly to connect to legs
  const bellyGeo = new THREE.CylinderGeometry(0.55 * scale, 0.4 * scale, 0.7 * scale, 6);
  const belly = new THREE.Mesh(bellyGeo, bodyMat);
  belly.position.y = 0.5 * scale;
  group.add(belly);

  // Medium neck - 3 segments
  const neckSegments = 3;
  for (let i = 0; i < neckSegments; i++) {
    const segScale = 1.0 - (i * 0.1);
    const segGeo = new THREE.CylinderGeometry(0.24 * scale * segScale, 0.3 * scale * segScale, 0.5 * scale, 6);
    const seg = new THREE.Mesh(segGeo, bodyMat);
    seg.position.set(0, 2.0 * scale + (i * 0.45 * scale), 0.5 * scale);
    seg.rotation.x = -0.15;
    group.add(seg);
  }

  // Head
  const headGeo = new THREE.BoxGeometry(0.4 * scale, 0.45 * scale, 0.6 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 3.3 * scale, 0.55 * scale);
  head.name = 'head';
  group.add(head);

  // Four slender legs - positioned lower
  const legY = 0.45 * scale;
  const legPositions = [
    [-0.5 * scale, legY, 0.6 * scale],
    [0.5 * scale, legY, 0.6 * scale],
    [-0.45 * scale, legY, -0.5 * scale],
    [0.45 * scale, legY, -0.5 * scale]
  ];

  legPositions.forEach(pos => {
    const leg = createBoxLimb(0.2 * scale, 0.9 * scale, 0.2 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail
  const tailGeo = new THREE.CylinderGeometry(0.15 * scale, 0.08 * scale, 1.6 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.15;
  tail.position.set(0, 1.0 * scale, -1.5 * scale);
  tail.name = 'tail';
  group.add(tail);

  return group;
}

function createLowPolyDino(dinoType: string, color: number, scale: number): THREE.Group {
  switch (dinoType) {
    case '티라노사우루스':
      return createTRex(color, scale);
    case '브라키오사우루스':
      return createBrachiosaurus(color, scale);
    case '트리케라톱스':
      return createTriceratops(color, scale);
    case '스tegodon':
      return createStegodon(color, scale);
    case '파키케팔로사우루스':
      return createPachycephalosaurus(color, scale);
    case '아프로사우루스':
      return createAphrosaurus(color, scale);
    default:
      return createTRex(color, scale);
  }
}

export function createDinosaurs(scene: THREE.Scene): Dinosaur[] {
  const dinosaurs: Dinosaur[] = [];
  const area = 150;

  DINOSAUR_DATA.forEach((data) => {
    const mesh = createLowPolyDino(data.name, data.color, data.scale);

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

export function updateDinosaurs(dinosaurs: Dinosaur[], playerPos: THREE.Vector3, delta: number): void {
  dinosaurs.forEach(dino => {
    if (dino.collected) return;

    const { targetPos, isFleeing } = updateDinoAI(dino.ai, dino.config, dino.position, playerPos, delta);

    if (targetPos) {
      const direction = new THREE.Vector3().subVectors(targetPos, dino.position);
      direction.y = 0;
      const distance = direction.length();

      if (distance > 0.5) {
        direction.normalize();
        dino.position.add(direction.multiplyScalar(dino.config.speed * delta));
        dino.mesh.position.copy(dino.position);
        dino.mesh.rotation.y = Math.atan2(direction.x, direction.z);
        updateDinoAnimation(dino.animState, true, isFleeing, dino.config.speed, delta);
      } else {
        dino.ai.state = DinoState.IDLE;
        dino.ai.waitTimer = dino.config.idleDuration;
        updateDinoAnimation(dino.animState, false, isFleeing, dino.config.speed, delta);
      }
    } else {
      updateDinoAnimation(dino.animState, false, isFleeing, dino.config.speed, delta);
    }

    // Snap to terrain height to prevent floating/sinking
    const terrainY = getTerrainHeight(dino.position.x, dino.position.z);
    dino.position.y = terrainY;
    dino.mesh.position.y = terrainY;
  });
}