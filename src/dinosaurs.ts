import * as THREE from 'three';
import { DinoAI, DinoState, DinoTypeConfig, DINO_CONFIGS, createDinoAI, updateDinoAI } from './dinoAI';
import { DinoAnimationState, createDinoAnimationState, updateDinoAnimation } from './dinoAnimation';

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
  { name: '티라노사우루스', emoji: '🦖', scale: 2.5, color: 0x7CB342 },
  { name: '브라키오사우루스', emoji: '🦕', scale: 3.0, color: 0x66BB6A },
  { name: '트리케라톱스', emoji: '🦏', scale: 2.0, color: 0xFFB74D },
  { name: '스tegodon', emoji: '🦣', scale: 2.8, color: 0x90A4AE },
  { name: '파키케팔로사우루스', emoji: '🦎', scale: 1.5, color: 0xBA68C8 },
  { name: '아프로사우루스', emoji: '🦕', scale: 2.2, color: 0x81D4FA }
];

function createLimb(radiusTop: number, radiusBottom: number, height: number, color: number, segments: number = 6): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'leg'; // Tag for animation system
  return mesh;
}

function createTRex(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.75).getHex();
  const lightColor = new THREE.Color(color).multiplyScalar(1.1).getHex();

  // Body - oval shape using scaled box
  const bodyGeo = new THREE.BoxGeometry(1.4 * scale, 1.1 * scale, 2.8 * scale);
  const bodyMat = new THREE.MeshLambertMaterial({ color: lightColor });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.4 * scale;
  body.name = 'body';
  group.add(body);

  // Belly - lighter underside
  const bellyGeo = new THREE.BoxGeometry(1.0 * scale, 0.6 * scale, 2.2 * scale);
  const bellyMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(1.2).getHex() });
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.9 * scale, 0.2 * scale);
  group.add(belly);

  // Head - large and massive
  const headGeo = new THREE.BoxGeometry(1.1 * scale, 0.9 * scale, 1.3 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.5 * scale, 1.6 * scale);
  group.add(head);

  // Snout
  const snoutGeo = new THREE.BoxGeometry(0.7 * scale, 0.5 * scale, 0.8 * scale);
  const snout = new THREE.Mesh(snoutGeo, bodyMat);
  snout.position.set(0, 1.25 * scale, 2.2 * scale);
  group.add(snout);

  // Lower jaw
  const jawGeo = new THREE.BoxGeometry(0.5 * scale, 0.25 * scale, 0.7 * scale);
  const jawMat = new THREE.MeshLambertMaterial({ color: darkColor });
  const jaw = new THREE.Mesh(jawGeo, jawMat);
  jaw.position.set(0, 1.0 * scale, 2.15 * scale);
  group.add(jaw);

  // Eye ridges
  const eyeGeo = new THREE.SphereGeometry(0.12 * scale, 6, 4);
  const eyeMat = new THREE.MeshLambertMaterial({ color: darkColor });
  [-0.45, 0.45].forEach(x => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(x * scale, 1.85 * scale, 1.8 * scale);
    group.add(eye);
  });

  // Small arms
  const armGeo = new THREE.CylinderGeometry(0.08 * scale, 0.1 * scale, 0.5 * scale, 5);
  const armMat = new THREE.MeshLambertMaterial({ color: darkColor });
  [-0.65, 0.65].forEach(x => {
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.rotation.z = Math.PI / 4;
    arm.position.set(x * scale, 1.0 * scale, 1.0 * scale);
    group.add(arm);
  });

  // Legs - thicker at top for thighs
  const legY = 0.5 * scale;
  const legPositions = [
    [-0.55 * scale, legY, 0.9 * scale],
    [0.55 * scale, legY, 0.9 * scale],
    [-0.5 * scale, legY, -0.9 * scale],
    [0.5 * scale, legY, -0.9 * scale]
  ];
  legPositions.forEach((pos, i) => {
    const isThigh = i < 2;
    const leg = createLimb(
      isThigh ? 0.22 * scale : 0.15 * scale,
      isThigh ? 0.18 * scale : 0.12 * scale,
      0.9 * scale,
      darkColor
    );
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail - thick and long
  const tailGeo = new THREE.CylinderGeometry(0.35 * scale, 0.2 * scale, 2.2 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 1.0 * scale, -2.1 * scale);
  group.add(tail);

  return group;
}

function createBrachiosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Body - massive oval
  const bodyGeo = new THREE.SphereGeometry(1.3 * scale, 8, 6);
  bodyGeo.scale(1.2, 0.9, 1.6);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.8 * scale;
  group.add(body);

  // Neck - vertical cylinder segments
  const neckSegments = 4;
  for (let i = 0; i < neckSegments; i++) {
    const segScale = 1 - (i * 0.12);
    const segHeight = 0.55 * scale;
    const segGeo = new THREE.CylinderGeometry(0.28 * scale * segScale, 0.32 * scale * segScale, segHeight, 6);
    const seg = new THREE.Mesh(segGeo, bodyMat);
    seg.position.set(0, 2.5 * scale + (i * segHeight * 0.85), 0.7 * scale);
    seg.rotation.x = -0.15;
    group.add(seg);
  }

  // Head - small relative to body
  const headGeo = new THREE.BoxGeometry(0.45 * scale, 0.5 * scale, 0.6 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 4.6 * scale, 0.85 * scale);
  group.add(head);

  // Legs - four thick pillars
  const legY = 0.55 * scale;
  const legPositions = [
    [-0.7 * scale, legY, 0.8 * scale],
    [0.7 * scale, legY, 0.8 * scale],
    [-0.65 * scale, legY, -0.7 * scale],
    [0.65 * scale, legY, -0.7 * scale]
  ];
  legPositions.forEach(pos => {
    const leg = createLimb(0.22 * scale, 0.18 * scale, 1.1 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail - long and tapering
  const tailGeo = new THREE.CylinderGeometry(0.2 * scale, 0.08 * scale, 2.0 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.2;
  tail.position.set(0, 1.4 * scale, -2.0 * scale);
  group.add(tail);

  return group;
}

function createTriceratops(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.75).getHex();

  // Body - heavy and round
  const bodyGeo = new THREE.SphereGeometry(1.1 * scale, 8, 6);
  bodyGeo.scale(1.3, 0.85, 1.5);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.2 * scale;
  group.add(body);

  // Frill - large flat disc at back of head
  const frillGeo = new THREE.CylinderGeometry(0.9 * scale, 1.0 * scale, 0.15 * scale, 8);
  const frillMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.9).getHex() });
  const frill = new THREE.Mesh(frillGeo, frillMat);
  frill.rotation.x = Math.PI / 2;
  frill.position.set(0, 1.5 * scale, -0.6 * scale);
  group.add(frill);

  // Head - boxy with beak
  const headGeo = new THREE.BoxGeometry(0.9 * scale, 0.7 * scale, 1.0 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.2 * scale, 0.8 * scale);
  group.add(head);

  // Beak
  const beakGeo = new THREE.BoxGeometry(0.5 * scale, 0.3 * scale, 0.4 * scale);
  const beak = new THREE.Mesh(beakGeo, bodyMat);
  beak.position.set(0, 1.0 * scale, 1.4 * scale);
  group.add(beak);

  // Horns - three cones
  const hornGeo = new THREE.ConeGeometry(0.1 * scale, 0.6 * scale, 6);
  const hornMat = new THREE.MeshLambertMaterial({ color: 0xFFF8E1 });

  // Two brow horns
  [-0.35, 0.35].forEach(x => {
    const horn = new THREE.Mesh(hornGeo, hornMat);
    horn.position.set(x * scale, 1.7 * scale, 1.0 * scale);
    horn.rotation.x = -0.3;
    group.add(horn);
  });

  // One nose horn
  const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.35 * scale, 6), hornMat);
  noseHorn.position.set(0, 1.35 * scale, 1.5 * scale);
  noseHorn.rotation.x = -0.4;
  group.add(noseHorn);

  // Legs - four sturdy
  const legY = 0.5 * scale;
  const legPositions = [
    [-0.6 * scale, legY, 0.7 * scale],
    [0.6 * scale, legY, 0.7 * scale],
    [-0.55 * scale, legY, -0.6 * scale],
    [0.55 * scale, legY, -0.6 * scale]
  ];
  legPositions.forEach(pos => {
    const leg = createLimb(0.2 * scale, 0.18 * scale, 0.8 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail - short
  const tailGeo = new THREE.CylinderGeometry(0.18 * scale, 0.12 * scale, 1.0 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 1.0 * scale, -1.4 * scale);
  group.add(tail);

  return group;
}

function createStegodon(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Body - massive and rounded
  const bodyGeo = new THREE.SphereGeometry(1.2 * scale, 8, 6);
  bodyGeo.scale(1.4, 0.9, 1.7);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.5 * scale;
  group.add(body);

  // Head - elongated
  const headGeo = new THREE.BoxGeometry(0.8 * scale, 0.7 * scale, 1.2 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.4 * scale, 1.1 * scale);
  group.add(head);

  // Large ears - flat discs on sides
  const earGeo = new THREE.CylinderGeometry(0.5 * scale, 0.6 * scale, 0.1 * scale, 8);
  const earMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(1.1).getHex() });
  [-0.75, 0.75].forEach(x => {
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(x * scale, 1.6 * scale, 0.3 * scale);
    group.add(ear);
  });

  // Tusks - long curved cylinders
  const tuskGeo = new THREE.CylinderGeometry(0.06 * scale, 0.04 * scale, 1.8 * scale, 6);
  const tuskMat = new THREE.MeshLambertMaterial({ color: 0xF5F5DC });
  [-0.35, 0.35].forEach(x => {
    const tusk = new THREE.Mesh(tuskGeo, tuskMat);
    tusk.position.set(x * scale, 1.0 * scale, 1.5 * scale);
    tusk.rotation.x = 0.4;
    tusk.rotation.z = x > 0 ? 0.15 : -0.15;
    group.add(tusk);
  });

  // Legs - four massive pillars
  const legY = 0.5 * scale;
  const legPositions = [
    [-0.65 * scale, legY, 0.8 * scale],
    [0.65 * scale, legY, 0.8 * scale],
    [-0.6 * scale, legY, -0.7 * scale],
    [0.6 * scale, legY, -0.7 * scale]
  ];
  legPositions.forEach(pos => {
    const leg = createLimb(0.22 * scale, 0.2 * scale, 1.0 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail - medium length
  const tailGeo = new THREE.CylinderGeometry(0.15 * scale, 0.1 * scale, 1.4 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 1.1 * scale, -1.6 * scale);
  group.add(tail);

  return group;
}

function createPachycephalosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Body - compact and round
  const bodyGeo = new THREE.SphereGeometry(0.95 * scale, 8, 6);
  bodyGeo.scale(1.2, 0.9, 1.4);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.2 * scale;
  group.add(body);

  // Thick skull dome
  const domeGeo = new THREE.SphereGeometry(0.55 * scale, 8, 6);
  const domeMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(1.15).getHex() });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.set(0, 1.55 * scale, 0.6 * scale);
  dome.scale.set(1, 0.8, 1);
  group.add(dome);

  // Face - small
  const faceGeo = new THREE.BoxGeometry(0.5 * scale, 0.4 * scale, 0.6 * scale);
  const face = new THREE.Mesh(faceGeo, bodyMat);
  face.position.set(0, 1.2 * scale, 1.1 * scale);
  group.add(face);

  // Eye bumps
  const eyeGeo = new THREE.SphereGeometry(0.1 * scale, 6, 4);
  const eyeMat = new THREE.MeshLambertMaterial({ color: darkColor });
  [-0.22, 0.22].forEach(x => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(x * scale, 1.35 * scale, 1.2 * scale);
    group.add(eye);
  });

  // Legs - bipedal, stronger back legs
  const legY = 0.5 * scale;

  // Back legs (thicker)
  [-0.45, 0.45].forEach(x => {
    const leg = createLimb(0.2 * scale, 0.15 * scale, 0.95 * scale, darkColor);
    leg.position.set(x * scale, legY, -0.5 * scale);
    group.add(leg);
  });

  // Front legs (smaller)
  [-0.35, 0.35].forEach(x => {
    const leg = createLimb(0.12 * scale, 0.1 * scale, 0.6 * scale, darkColor);
    leg.position.set(x * scale, 0.3 * scale, 0.6 * scale);
    group.add(leg);
  });

  // Tail - thick base
  const tailGeo = new THREE.CylinderGeometry(0.28 * scale, 0.15 * scale, 1.8 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.15;
  tail.position.set(0, 0.9 * scale, -1.4 * scale);
  group.add(tail);

  return group;
}

function createAphrosaurus(color: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const darkColor = new THREE.Color(color).multiplyScalar(0.8).getHex();

  // Body - smaller and more elongated
  const bodyGeo = new THREE.SphereGeometry(0.9 * scale, 8, 6);
  bodyGeo.scale(1.1, 0.8, 1.4);
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.4 * scale;
  group.add(body);

  // Neck - medium length segments
  const neckSegments = 3;
  for (let i = 0; i < neckSegments; i++) {
    const segScale = 1 - (i * 0.1);
    const segHeight = 0.45 * scale;
    const segGeo = new THREE.CylinderGeometry(0.22 * scale * segScale, 0.26 * scale * segScale, segHeight, 6);
    const seg = new THREE.Mesh(segGeo, bodyMat);
    seg.position.set(0, 2.0 * scale + (i * segHeight * 0.8), 0.5 * scale);
    seg.rotation.x = -0.1;
    group.add(seg);
  }

  // Head - small
  const headGeo = new THREE.BoxGeometry(0.35 * scale, 0.4 * scale, 0.5 * scale);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 3.3 * scale, 0.65 * scale);
  group.add(head);

  // Legs - four slender
  const legY = 0.45 * scale;
  const legPositions = [
    [-0.5 * scale, legY, 0.6 * scale],
    [0.5 * scale, legY, 0.6 * scale],
    [-0.45 * scale, legY, -0.5 * scale],
    [0.45 * scale, legY, -0.5 * scale]
  ];
  legPositions.forEach(pos => {
    const leg = createLimb(0.15 * scale, 0.12 * scale, 0.85 * scale, darkColor);
    leg.position.set(pos[0], pos[1], pos[2]);
    group.add(leg);
  });

  // Tail - medium
  const tailGeo = new THREE.CylinderGeometry(0.15 * scale, 0.08 * scale, 1.5 * scale, 6);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.1;
  tail.position.set(0, 1.1 * scale, -1.3 * scale);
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
      // Fallback to a generic bipedal dinosaur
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
  });
}