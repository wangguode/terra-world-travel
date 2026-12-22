// SI units. Top-down, frictionless planar motion; positive y is up.
export const setup = {
  hz: 120, duration: 1, radius: 0.035, mass: 1, impulse: 1, restitution: 0.7,
  barrier: { x: 0.55, y: 0, width: 0.05, height: 0.20 },
  target: { x: 0.966, y: 0.259, radius: 0.065 },
};

export function forecast(angle: number) {
  const distance = setup.impulse / setup.mass * setup.duration;
  const radians = angle * Math.PI / 180;
  return { x: distance * Math.cos(radians), y: distance * Math.sin(radians) };
}

export async function push(angle: number) {
  const { Body, Box, Sphere, Vec3, World } = await import("cannon-es");
  const { hz, duration, radius, mass, barrier, target, restitution } = setup;
  const predicted = forecast(angle);
  const world = new World();
  world.defaultContactMaterial.friction = 0;
  world.defaultContactMaterial.restitution = restitution;
  const ball = new Body({ mass, shape: new Sphere(radius), linearDamping: 0 });
  const wall = new Body({ mass: 0, position: new Vec3(barrier.x, barrier.y, 0),
    shape: new Box(new Vec3(barrier.width / 2, barrier.height / 2, radius * 2)) });
  world.addBody(wall);
  world.addBody(ball);
  const trace = [{ x: 0, y: 0 }];
  let contactStep: number | null = null;
  ball.addEventListener("collide", () => { contactStep ??= trace.length; });
  const radians = angle * Math.PI / 180;
  ball.applyImpulse(new Vec3(Math.cos(radians), Math.sin(radians), 0).scale(setup.impulse));
  for (let i = 0; i < hz * duration; i++) {
    world.step(1 / hz);
    trace.push({ x: ball.position.x, y: ball.position.y });
  }
  const end = trace[trace.length - 1];
  return { schema: "terra.push.v1", engine: "cannon-es 0.20.0", setup, angle, trace, predicted, contactStep,
    errorM: Math.hypot(end.x - predicted.x, end.y - predicted.y),
    hit: Math.hypot(end.x - target.x, end.y - target.y) <= target.radius };
}
