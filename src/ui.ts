import { Dinosaur } from './dinosaurs';
import { getInventory } from './inventory';

const uiOverlay = document.getElementById('ui-overlay')!;

export function setupUI(_dinosaurs: Dinosaur[]): void {
  renderInventory();
  showPointerLockHint();
}

function showPointerLockHint(): void {
  const hint = document.createElement('div');
  hint.id = 'pointer-lock-hint';
  hint.className = 'pointer-lock-hint';
  hint.textContent = '클릭해서 게임 시작';
  hint.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(0,0,0,0.7);
    color: white;
    padding: 20px 40px;
    border-radius: 10px;
    font-size: 18px;
    z-index: 1000;
    cursor: pointer;
  `;
  document.body.appendChild(hint);

  const hideHint = () => {
    hint.style.display = 'none';
  };

  document.addEventListener('click', hideHint, { once: true });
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
