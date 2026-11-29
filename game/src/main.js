// Ember Clash — boot and the loop: sizes the canvas, fits it to the
// window, listens for keys, runs a fixed 60 Hz step with an accumulator,
// drains sound events after each step, and draws. With a shot query in
// the URL it stages that scene once, draws once, and stops. It also
// exposes the world on the window for play-testing.
import { VIEW_W, VIEW_H } from './config.js';
import { Input } from './input.js';
import { World } from './world.js';
import { drawWorld } from './render.js';
import { Sound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
const sound = new Sound();
let world = new World((Date.now() % 2147483647) | 0);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'Enter') {
    if (world.screen === 'title') {
      world.startMatch();
      sound.ensure();
    } else if (world.screen === 'matchend') {
      world.toTitle();
    }
  }
  input.keyDown(e.code);
  sound.ensure();
});
window.addEventListener('keyup', (e) => input.keyUp(e.code));

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 1);
  world = stageShot(shot, seed);
  fitCanvas();
  drawWorld(ctx, world);
  document.title = `Ember Clash — ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += now - last;
    last = now;
    let steps = 0;
    while (acc >= 1000 / 60 && steps < 5) {
      world.step(input);
      sound.drain(world.soundEvents);
      input.endFrame();
      acc -= 1000 / 60;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    fitCanvas();
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  fitCanvas();
  requestAnimationFrame(frame);
}

window.__world = world;
window.__input = input;
