import { buzz } from '../../feel/haptics.ts';
import { hop } from './art.ts';
import type { Box, Power } from './box.ts';
import { noise } from './sounds.ts';
import type { Happening, World } from './rules.ts';
import type { View } from './view.ts';

const INK: Readonly<Record<Power, string>> = {
  rocket: hop.rocket,
  spring: hop.coil,
  lantern: hop.lamp,
  moth: hop.moth,
};

function burst(view: View, x: number, y: number, ink: string, count: number): void {
  view.puffs.spray({ x, y, count, color: ink, speed: 260, size: 5, fall: 420 });
}

function landed(view: View, world: World, box: Box, streak: number, impact: number): void {
  view.wobbles.land(box, impact, world.course.boxes);
  view.hero.land(impact);
  const hard = Math.min(1, impact / 1300);
  view.puffs.spray({
    x: world.x,
    y: box.y,
    count: 7 + Math.min(streak, 6) + Math.round(hard * 8),
    color: hop.core,
    speed: 130 + hard * 140,
    size: 3.5,
    fall: 500,
  });
  noise.land(streak, hard);
  buzz(10 + Math.round(hard * 12));
  if (world.gear?.kind === 'spring') view.hero.launch();
  if (box.lives > 0) return;
  if (box.kind === 'burn') noise.burn();
  else {
    noise.crumble();
    buzz(30);
    burst(view, box.x, box.y - 6, hop.tray, 18);
  }
}

export function react(view: View, world: World, happening: Happening): void {
  if (happening.kind === 'land') {
    landed(view, world, happening.box, happening.streak, happening.impact);
  } else if (happening.kind === 'pad') {
    view.jolt(1);
    view.hero.launch();
    view.wobbles.ring(world.x, happening.box.y, hop.flareTop);
    burst(view, world.x, happening.box.y, hop.flareTop, 24);
    noise.pad();
    buzz(40);
  } else if (happening.kind === 'take') {
    const { kind, x, y } = happening.item;
    view.wobbles.ring(x, y, INK[kind]);
    burst(view, x, y, INK[kind], 22);
    noise.take(kind);
    buzz(22);
  } else if (happening.kind === 'ended') {
    view.wobbles.ring(world.x, world.y, INK[happening.power]);
    noise.ended();
  } else if (happening.kind === 'shatter') {
    view.jolt(0.7);
    view.wobbles.ring(world.x, world.y, hop.hot);
    burst(view, world.x, world.y, hop.hot, 26);
    noise.shatter();
    buzz(35);
  } else if (happening.kind === 'splash') {
    view.jolt(0.8);
    view.puffs.spray({ x: world.x, y: world.y, count: 24, color: hop.coldLight, speed: 190, size: 7, fall: -120 });
    noise.splash();
  } else {
    view.jolt(0.6);
    burst(view, world.x, world.floor + 12, hop.flame, 20);
    noise.fell();
  }
}
