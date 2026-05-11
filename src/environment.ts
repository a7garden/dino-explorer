import * as THREE from 'three';

// Collision data for environmental objects
export interface Collider {
  position: THREE.Vector3;
  radius: number;
}

const colliders: Collider[] = [];

export function createEnvironment(scene: THREE.Scene): void {
  // Create terrain with hills
  const terrain = createTerrain();
  scene.add(terrain);

  // Ground layer (grass)
  const groundGeo = new THREE.PlaneGeometry(500, 500, 100, 100);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x7CB342 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // Add varied trees in clumps
  createTreeClusters(scene, 25);

  // Add varied rocks
  createRockClusters(scene, 35);

  // Add grass patches (clusters of grass blades)
  createGrassPatches(scene, 60);

  // Add flowers in clusters
  createFlowerClusters(scene, 40);

  // Add bushes
  createBushes(scene, 25);

  // Add water features (stream and pond)
  createWaterFeatures(scene);

  // Mountains in distance
  createMountains(scene, 6);

  // Add stones/pebbles
  createPebbles(scene, 50);
}

// Export colliders for collision system
export function getColliders(): Collider[] {
  return colliders;
}

export function addCollider(position: THREE.Vector3, radius: number): void {
  colliders.push({ position, radius });
}

export function clearColliders(): void {
  colliders.length = 0;
}

// Calculate terrain height at given x,z position (matches terrain generation)
export function getTerrainHeight(x: number, z: number): number {
  let height = 0;
  height += Math.sin(x * 0.02) * 3;
  height += Math.sin(z * 0.03) * 2;
  height += Math.sin(x * 0.05 + z * 0.04) * 1.5;

  // Flatten near pond
  const distFromCenter = Math.sqrt(x * x + z * z);
  if (distFromCenter < 50) {
    height *= 0.3;
  }

  return height;
}

// Check if position is in water
export function isInWater(x: number, z: number): boolean {
  // Main pond at (25, -15) with radius 18
  const pondDist = Math.sqrt((x - 25) ** 2 + (z + 15) ** 2);
  if (pondDist < 18) return true;

  // Small pond at (-80, -70) with radius 8
  const smallPondDist = Math.sqrt((x + 80) ** 2 + (z + 70) ** 2);
  if (smallPondDist < 8) return true;

  // Stream path check (simplified)
  // Stream goes from (25,-15) to (-40,10)
  // Check distance to line segment
  const streamPoints = [
    { x: 25, z: -15 },
    { x: 15, z: -10 },
    { x: 0, z: -5 },
    { x: -20, z: 0 },
    { x: -40, z: 10 }
  ];

  for (let i = 0; i < streamPoints.length - 1; i++) {
    const p1 = streamPoints[i];
    const p2 = streamPoints[i + 1];
    const dist = pointToLineDistance(x, z, p1.x, p1.z, p2.x, p2.z);
    if (dist < 3) return true; // stream width is 3
  }

  return false;
}

function pointToLineDistance(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const A = px - x1;
  const B = pz - z1;
  const C = x2 - x1;
  const D = z2 - z1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;
  if (lenSq !== 0) param = dot / lenSq;

  let xx, zz;
  if (param < 0) {
    xx = x1;
    zz = z1;
  } else if (param > 1) {
    xx = x2;
    zz = z2;
  } else {
    xx = x1 + param * C;
    zz = z1 + param * D;
  }

  return Math.sqrt((px - xx) ** 2 + (pz - zz) ** 2);
}

function createTerrain(): THREE.Group {
  const group = new THREE.Group();

  // Main terrain - larger hills using noise-like displacement
  const terrainGeo = new THREE.PlaneGeometry(400, 400, 80, 80);
  const positions = terrainGeo.attributes.position.array as Float32Array;

  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const z = positions[i + 1];

    // Create gentle rolling hills using combined sine waves
    let height = 0;
    height += Math.sin(x * 0.02) * 3;
    height += Math.sin(z * 0.03) * 2;
    height += Math.sin(x * 0.05 + z * 0.04) * 1.5;

    // Lower terrain near center for pond area
    const distFromCenter = Math.sqrt(x * x + z * z);
    if (distFromCenter < 50) {
      height *= 0.3;
    }

    positions[i + 2] = height;
  }

  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshLambertMaterial({
    color: 0x689F38,
    flatShading: true
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  group.add(terrain);

  return group;
}

function createTreeClusters(scene: THREE.Scene, count: number): void {
  const treeTypes = [
    { trunkColor: 0x6D4C41, foliageColor: 0x43A047, trunkScale: 1, foliageScale: 1 },
    { trunkColor: 0x5D4037, foliageColor: 0x66BB6A, trunkScale: 0.8, foliageScale: 0.9 },
    { trunkColor: 0x795548, foliageColor: 0x2E7D32, trunkScale: 1.2, foliageScale: 1.3 },
    { trunkColor: 0x8D6E63, foliageColor: 0x81C784, trunkScale: 0.7, foliageScale: 0.8 },
  ];

  for (let i = 0; i < count; i++) {
    const clumpSize = 2 + Math.floor(Math.random() * 3);
    const centerX = (Math.random() - 0.5) * 280;
    const centerZ = (Math.random() - 0.5) * 280;

    for (let j = 0; j < clumpSize; j++) {
      const type = treeTypes[Math.floor(Math.random() * treeTypes.length)];
      const tree = createTree(type);

      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 8;
      tree.position.set(
        centerX + Math.cos(angle) * radius,
        0,
        centerZ + Math.sin(angle) * radius
      );

      tree.rotation.y = Math.random() * Math.PI * 2;
      const scaleVariation = 0.8 + Math.random() * 0.4;
      tree.scale.multiplyScalar(scaleVariation);

      scene.add(tree);

      // Add collision for tree trunk
      const trunkRadius = 0.5 * type.trunkScale * scaleVariation;
      addCollider(tree.position.clone(), trunkRadius);
    }
  }
}

function createTree(type: { trunkColor: number; foliageColor: number; trunkScale: number; foliageScale: number }): THREE.Group {
  const group = new THREE.Group();

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.25 * type.trunkScale, 0.45 * type.trunkScale, 2.5 * type.trunkScale, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: type.trunkColor });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.25 * type.trunkScale;
  trunk.castShadow = true;
  group.add(trunk);

  // Foliage - icosahedron for rounder low-poly look
  const foliageGeo = new THREE.IcosahedronGeometry(2 * type.foliageScale, 0);
  const foliageMat = new THREE.MeshLambertMaterial({ color: type.foliageColor, flatShading: true });
  const foliage = new THREE.Mesh(foliageGeo, foliageMat);
  foliage.position.y = 4 * type.foliageScale;
  foliage.scale.y = 1.2;
  foliage.castShadow = true;
  group.add(foliage);

  return group;
}

function createRockClusters(scene: THREE.Scene, count: number): void {
  for (let i = 0; i < count; i++) {
    const clumpSize = 1 + Math.floor(Math.random() * 3);
    const centerX = (Math.random() - 0.5) * 260;
    const centerZ = (Math.random() - 0.5) * 260;

    for (let j = 0; j < clumpSize; j++) {
      const rock = createRock();

      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 4;
      rock.position.set(
        centerX + Math.cos(angle) * radius,
        0,
        centerZ + Math.sin(angle) * radius
      );

      scene.add(rock);

      // Add collision for larger rocks
      const rockSize = rock.scale.x * rock.scale.y * rock.scale.z;
      if (rockSize > 0.5) {
        addCollider(rock.position.clone(), 1.0);
      }
    }
  }
}

function createRock(): THREE.Group {
  const group = new THREE.Group();

  const rockTypes = [
    { geo: new THREE.DodecahedronGeometry(1.2, 0), color: 0x78909C },
    { geo: new THREE.OctahedronGeometry(1.0, 0), color: 0x8D8D8D },
    { geo: new THREE.TetrahedronGeometry(1.3, 0), color: 0xA1887F },
  ];

  const type = rockTypes[Math.floor(Math.random() * rockTypes.length)];
  const rockMat = new THREE.MeshLambertMaterial({ color: type.color, flatShading: true });
  const rock = new THREE.Mesh(type.geo, rockMat);

  rock.position.y = 0.4 + Math.random() * 0.3;
  rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  rock.scale.set(
    0.6 + Math.random() * 0.8,
    0.4 + Math.random() * 0.5,
    0.6 + Math.random() * 0.8
  );
  rock.castShadow = true;
  rock.receiveShadow = true;
  group.add(rock);

  return group;
}

function createGrassPatches(scene: THREE.Scene, count: number): void {
  const grassColors = [0x7CB342, 0x8BC34A, 0x689F38, 0x9CCC65];

  for (let i = 0; i < count; i++) {
    const patch = new THREE.Group();
    const clusterSize = 5 + Math.floor(Math.random() * 8);

    for (let j = 0; j < clusterSize; j++) {
      const bladeGeo = new THREE.ConeGeometry(0.15, 1 + Math.random() * 1.5, 4);
      const bladeMat = new THREE.MeshLambertMaterial({
        color: grassColors[Math.floor(Math.random() * grassColors.length)]
      });
      const blade = new THREE.Mesh(bladeGeo, bladeMat);

      blade.position.set(
        (Math.random() - 0.5) * 2,
        0.5,
        (Math.random() - 0.5) * 2
      );
      blade.rotation.set(
        (Math.random() - 0.5) * 0.3,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.3
      );
      patch.add(blade);
    }

    patch.position.set(
      (Math.random() - 0.5) * 300,
      0,
      (Math.random() - 0.5) * 300
    );
    scene.add(patch);
  }
}

function createFlowerClusters(scene: THREE.Scene, count: number): void {
  const flowerColors = [
    0xE91E63, 0xFF9800, 0x9C27B0, 0xFFEB3B,
    0xF44336, 0x03A9F4, 0xE1BEE7,
  ];

  for (let i = 0; i < count; i++) {
    const cluster = new THREE.Group();
    const clusterSize = 4 + Math.floor(Math.random() * 8);

    const centerX = (Math.random() - 0.5) * 280;
    const centerZ = (Math.random() - 0.5) * 280;

    for (let j = 0; j < clusterSize; j++) {
      const flower = createFlower(flowerColors[Math.floor(Math.random() * flowerColors.length)]);
      flower.position.set(
        (Math.random() - 0.5) * 3,
        0.15,
        (Math.random() - 0.5) * 3
      );
      flower.rotation.y = Math.random() * Math.PI * 2;
      cluster.add(flower);
    }

    cluster.position.set(centerX, 0, centerZ);
    scene.add(cluster);
  }
}

function createFlower(color: number): THREE.Group {
  const group = new THREE.Group();

  // Stem
  const stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4);
  const stemMat = new THREE.MeshLambertMaterial({ color: 0x33691E });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = 0.2;
  group.add(stem);

  // Flower head
  const headGeo = new THREE.IcosahedronGeometry(0.15, 0);
  const headMat = new THREE.MeshLambertMaterial({ color });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 0.45;
  group.add(head);

  return group;
}

function createBushes(scene: THREE.Scene, count: number): void {
  const bushColors = [0x558B2F, 0x689F38, 0x7CB342, 0x8BC34A];

  for (let i = 0; i < count; i++) {
    const bush = new THREE.Group();
    const clusterSize = 2 + Math.floor(Math.random() * 3);

    for (let j = 0; j < clusterSize; j++) {
      const bushGeo = new THREE.IcosahedronGeometry(0.6 + Math.random() * 0.4, 0);
      const bushMat = new THREE.MeshLambertMaterial({
        color: bushColors[Math.floor(Math.random() * bushColors.length)],
        flatShading: true
      });
      const bushPart = new THREE.Mesh(bushGeo, bushMat);

      bushPart.position.set(
        (Math.random() - 0.5) * 1.5,
        0.4 + Math.random() * 0.2,
        (Math.random() - 0.5) * 1.5
      );
      bushPart.castShadow = true;
      bush.add(bushPart);
    }

    bush.position.set(
      (Math.random() - 0.5) * 250,
      0,
      (Math.random() - 0.5) * 250
    );
    scene.add(bush);

    // Add collision for bushes
    addCollider(bush.position.clone(), 1.2);
  }
}

function createWaterFeatures(scene: THREE.Scene): void {
  // Main pond - brighter, more transparent
  const pondGeo = new THREE.CircleGeometry(18, 32);
  const pondMat = new THREE.MeshLambertMaterial({
    color: 0x29B6F6,
    transparent: true,
    opacity: 0.65
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(25, 0.1, -15);
  scene.add(pond);

  // Pond edge rocks
  const rockCount = 20;
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2;
    const radius = 17 + Math.random() * 2;
    const rockGeo = new THREE.DodecahedronGeometry(0.5 + Math.random() * 0.5, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x78909C, flatShading: true });
    const rock = new THREE.Mesh(rockGeo, rockMat);

    rock.position.set(
      25 + Math.cos(angle) * radius,
      0.2,
      -15 + Math.sin(angle) * radius
    );
    rock.rotation.set(Math.random(), Math.random(), Math.random());
    rock.scale.y = 0.6;
    rock.castShadow = true;
    scene.add(rock);
  }

  // Stream/creek - flat water path using ribbon-like segments
  const streamPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(25, 0.1, -15),
    new THREE.Vector3(15, 0.1, -10),
    new THREE.Vector3(0, 0.1, -5),
    new THREE.Vector3(-20, 0.1, 0),
    new THREE.Vector3(-40, 0.1, 10),
  ]);

  const streamPoints = streamPath.getPoints(30);
  const streamWidth = 3;

  for (let i = 0; i < streamPoints.length - 1; i++) {
    const p1 = streamPoints[i];
    const p2 = streamPoints[i + 1];
    const direction = new THREE.Vector3().subVectors(p2, p1).normalize();
    const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x);

    const vertices = new Float32Array([
      p1.x + perpendicular.x * streamWidth, 0.1, p1.z + perpendicular.z * streamWidth,
      p1.x - perpendicular.x * streamWidth, 0.1, p1.z - perpendicular.z * streamWidth,
      p2.x + perpendicular.x * streamWidth, 0.1, p2.z + perpendicular.z * streamWidth,
      p2.x - perpendicular.x * streamWidth, 0.1, p2.z - perpendicular.z * streamWidth,
    ]);

    const indices = [0, 2, 1, 1, 2, 3];

    const streamSegmentGeo = new THREE.BufferGeometry();
    streamSegmentGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    streamSegmentGeo.setIndex(indices);

    const streamMat = new THREE.MeshLambertMaterial({
      color: 0x29B6F6,
      transparent: true,
      opacity: 0.65
    });

    const streamSegment = new THREE.Mesh(streamSegmentGeo, streamMat);
    scene.add(streamSegment);
  }

  // Small pond near mountains - brighter
  const smallPondGeo = new THREE.CircleGeometry(8, 24);
  const smallPondMat = new THREE.MeshLambertMaterial({
    color: 0x29B6F6,
    transparent: true,
    opacity: 0.65
  });
  const smallPond = new THREE.Mesh(smallPondGeo, smallPondMat);
  smallPond.rotation.x = -Math.PI / 2;
  smallPond.position.set(-80, 0.1, -70);
  scene.add(smallPond);
}

function createMountains(scene: THREE.Scene, count: number): void {
  for (let i = 0; i < count; i++) {
    const mountain = createMountain();

    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const distance = 180 + Math.random() * 60;
    const height = -20 + Math.random() * 40;

    mountain.position.set(
      Math.cos(angle) * distance,
      height,
      Math.sin(angle) * distance
    );

    mountain.scale.set(
      0.8 + Math.random() * 0.6,
      0.7 + Math.random() * 0.8,
      0.8 + Math.random() * 0.6
    );

    scene.add(mountain);
  }
}

function createMountain(): THREE.Group {
  const group = new THREE.Group();

  // Mountain body
  const mountainGeo = new THREE.ConeGeometry(35, 55, 6);
  const mountainMat = new THREE.MeshLambertMaterial({ color: 0x607D8B, flatShading: true });
  const mountain = new THREE.Mesh(mountainGeo, mountainMat);
  mountain.position.y = 25;
  group.add(mountain);

  // Rocky section
  const rockGeo = new THREE.ConeGeometry(25, 20, 5);
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x78909C, flatShading: true });
  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.position.y = 5;
  group.add(rock);

  // Snow cap
  const snowGeo = new THREE.ConeGeometry(12, 18, 5);
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xECEFF1 });
  const snow = new THREE.Mesh(snowGeo, snowMat);
  snow.position.y = 48;
  group.add(snow);

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
    }
  });

  return group;
}

function createPebbles(scene: THREE.Scene, count: number): void {
  const pebbleColors = [0x9E9E9E, 0xBDBDBD, 0x757575, 0x8D8D8D];

  for (let i = 0; i < count; i++) {
    const pebbleGeo = new THREE.DodecahedronGeometry(0.15 + Math.random() * 0.2, 0);
    const pebbleMat = new THREE.MeshLambertMaterial({
      color: pebbleColors[Math.floor(Math.random() * pebbleColors.length)]
    });
    const pebble = new THREE.Mesh(pebbleGeo, pebbleMat);

    pebble.position.set(
      (Math.random() - 0.5) * 300,
      0.08,
      (Math.random() - 0.5) * 300
    );
    pebble.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    pebble.receiveShadow = true;
    scene.add(pebble);
  }
}