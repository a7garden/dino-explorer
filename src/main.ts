import { createScene } from './scene';
import { createPlayer, updatePlayer } from './player';
import { createDinosaurs, updateDinosaurs } from './dinosaurs';
import { createAnimals, updateAnimals } from './animals';
import { createEnvironment } from './environment';
import { setupInteraction } from './interaction';
import { setupUI } from './ui';

const container = document.getElementById('game-container')!;
const { scene, camera, renderer } = createScene(container);
const player = createPlayer(camera);
createEnvironment(scene);
const dinosaurs = createDinosaurs(scene);
createAnimals(scene).then(animals => {
  const { checkInteraction } = setupInteraction(player, dinosaurs);
  setupUI(dinosaurs);

  // Game loop
  let lastTime = 0;
  function animate(time: number) {
    const delta = (time - lastTime) / 1000;
    lastTime = time;

    updatePlayer(player, delta);
    updateDinosaurs(dinosaurs, player.camera.position, delta);
    updateAnimals(animals, player.camera.position, delta);
    checkInteraction();

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
});