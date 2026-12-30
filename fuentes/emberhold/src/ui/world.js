import { W, H } from '../config.js';
import { LOW } from '../device.js';

const riverX = (y) => 635 + Math.sin(y * 0.021) * 36 - (y - 266) * 0.16;
const riverHalf = (y) => 75 * Math.min(1, 0.22 + Math.max(0, y - 262) / 230);

function vignette(scene) {
  if (!scene.textures.exists('vignette')) {
    const t = scene.textures.createCanvas('vignette', W, H), c = t.context;
    const g = c.createRadialGradient(W / 2, H * 0.52, 330, W / 2, H * 0.52, 800);
    g.addColorStop(0, 'rgba(6,2,10,0)'); g.addColorStop(1, 'rgba(6,2,10,.62)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); t.refresh();
  }
  return scene.add.image(0, 0, 'vignette').setOrigin(0);
}

// Capas del escenario con río animado (lava, agua, hielo o energía).
export function addWorld(scene, theme) {
  const sky = scene.add.image(0, 0, 'sky_' + theme).setOrigin(0).setDepth(-30);
  const far = scene.add.image(0, 0, 'far_' + theme).setOrigin(0).setDepth(-20);
  const ground = scene.add.image(0, 0, 'ground_' + theme).setOrigin(0).setDepth(-10);
  const shape = scene.make.graphics({ add: false });
  const left = [], right = [];
  for (let y = 270; y <= H + 12; y += 12) { const c = riverX(y) + 75, w = riverHalf(y) - 4; left.push({ x: c - w, y }); right.unshift({ x: c + w, y }); }
  shape.fillStyle(0xffffff).fillPoints([...left, ...right], true);
  const mask = shape.createGeometryMask();
  const flow = scene.add.tileSprite(360, 270, 480, H - 270, 'liquid_' + theme).setOrigin(0).setDepth(-9).setMask(mask);
  const foam = LOW ? null : scene.add.tileSprite(360, 270, 480, H - 270, 'liquid_' + theme).setOrigin(0).setDepth(-8).setMask(mask).setBlendMode('ADD').setAlpha(0.22).setTileScale(1.7);
  const fore = scene.add.image(0, H - 112, 'fore_' + theme).setOrigin(0).setDepth(900);
  const shade = vignette(scene).setDepth(950);
  const tick = (time, delta) => {
    flow.tilePositionY -= delta * 0.022;
    flow.tilePositionX = Math.sin(time / 1700) * 12;
    if (!foam) return;
    foam.tilePositionY -= delta * 0.012;
    foam.tilePositionX += delta * 0.006;
    foam.setAlpha(0.2 + Math.sin(time / 600) * 0.07);
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => { scene.events.off('update', tick); shape.destroy(); });
  return {
    far, shade,
    setTheme(t) {
      sky.setTexture('sky_' + t); far.setTexture('far_' + t); ground.setTexture('ground_' + t); fore.setTexture('fore_' + t);
      flow.setTexture('liquid_' + t); foam?.setTexture('liquid_' + t);
    },
  };
}
