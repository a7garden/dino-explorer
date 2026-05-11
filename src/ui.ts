import { Dinosaur } from './dinosaurs';
import { getInventory } from './inventory';

const uiOverlay = document.getElementById('ui-overlay')!;

export function setupUI(_dinosaurs: Dinosaur[]): void {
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
