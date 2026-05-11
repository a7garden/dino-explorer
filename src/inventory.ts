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
