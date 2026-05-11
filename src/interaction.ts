import { Player } from './player';
import { Dinosaur } from './dinosaurs';
import { addToInventory } from './inventory';
import { renderInventory } from './ui';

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
        const dinoName = (nearbyDino as Dinosaur).name;
        prompt.textContent = `[E] ${dinoName} 수집`;
      } else {
        prompt.style.display = 'none';
      }
    }
  }

  function collectDino(dino: Dinosaur): void {
    dino.collected = true;
    dino.mesh.visible = false;
    addToInventory(dino);
    renderInventory(); // Update UI
    nearbyDino = null;
    prompt.style.display = 'none';
  }

  return { checkInteraction };
}