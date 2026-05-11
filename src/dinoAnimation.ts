import * as THREE from 'three';

export interface LegJoints {
  frontLeft: THREE.Mesh | undefined;
  frontRight: THREE.Mesh | undefined;
  backLeft: THREE.Mesh | undefined;
  backRight: THREE.Mesh | undefined;
}

export interface DinoAnimationState {
  legJoints: LegJoints;
  body: THREE.Mesh | undefined;
  tail: THREE.Mesh | undefined;
  head: THREE.Mesh | undefined;
  walkPhase: number;
  isMoving: boolean;
  isFleeing: boolean;
  bodyBaseY: number; // Store initial body Y for consistent bounce
  meshRef: THREE.Group | undefined; // Reference to parent mesh for bounce
}

export function createDinoAnimationState(mesh: THREE.Group, _isBiped: boolean): DinoAnimationState {
  // Tag body parts for easier identification
  let body: THREE.Mesh | undefined;
  let tail: THREE.Mesh | undefined;
  let head: THREE.Mesh | undefined;
  const legs: THREE.Mesh[] = [];

  mesh.children.forEach(child => {
    if (!(child instanceof THREE.Mesh)) return;

    // Tag by name
    if (child.name === 'body') body = child;
    else if (child.name === 'tail') tail = child;
    else if (child.name === 'head') head = child;
    else if (child.name === 'leg') legs.push(child);
  });

  // Fallback: find by position if not tagged
  if (!body) {
    body = mesh.children.find(c => {
      if (!(c instanceof THREE.Mesh)) return false;
      const pos = c.position;
      // Body is the largest central mass
      return pos.y > 1.0 * (mesh.scale.y || 1) && Math.abs(pos.z) < 1.5;
    }) as THREE.Mesh | undefined;
  }

  if (!tail) {
    tail = mesh.children.find(c => {
      if (!(c instanceof THREE.Mesh)) return false;
      const pos = c.position;
      return pos.z < -1.5;
    }) as THREE.Mesh | undefined;
  }

  if (!head) {
    head = mesh.children.find(c => {
      if (!(c instanceof THREE.Mesh)) return false;
      const pos = c.position;
      return pos.z > 1.0 && pos.y > 1.0;
    }) as THREE.Mesh | undefined;
  }

  // Sort legs by position
  const sortedLegs = legs.sort((a, b) => {
    const zDiff = b.position.z - a.position.z;
    if (Math.abs(zDiff) > 0.5) return zDiff;
    return a.position.x - b.position.x;
  });

  const legJoints: LegJoints = {
    frontLeft: sortedLegs[0],
    frontRight: sortedLegs[1],
    backLeft: sortedLegs[2],
    backRight: sortedLegs[3]
  };

  return {
    legJoints,
    body,
    tail,
    head,
    walkPhase: 0,
    isMoving: false,
    isFleeing: false,
    bodyBaseY: body?.position.y ?? 1.0,
    meshRef: mesh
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
      animState.body.position.y = animState.bodyBaseY + Math.abs(Math.sin(animState.walkPhase * 2)) * bounceAmount;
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
      animState.body.position.y = animState.bodyBaseY;
    }

    if (animState.tail) {
      animState.tail.rotation.y *= 0.95;
    }

    if (animState.head) {
      animState.head.rotation.x *= 0.95;
    }
  }
}