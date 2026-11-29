// Map distances are metres and simulation time is measured in seconds.
const MAX_FORWARD_SPEED = 6;
const MAX_REVERSE_SPEED = 2.4;
const PARKING_SPEED = 0.45;
const PARKING_RADIUS = 3.1;

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function approach(value, target, change) {
  return value + clamp(target - value, -change, change);
}

function angleDifference(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

export function createDrive(road, roadHalfWidth, spawn, lab, dock, studio) {
  const segments = [];
  let total = 0;
  for (let i = 1; i < road.length; i += 1) {
    const [x, z] = road[i - 1];
    const dx = road[i][0] - x;
    const dz = road[i][1] - z;
    const length = Math.hypot(dx, dz);
    if (!length) continue;
    segments.push({ x, z, dx, dz, length, start: total });
    total += length;
  }

  // Project onto the nearest road segment, including its two endpoints.
  function nearest(x, z) {
    let best = null;
    for (const segment of segments) {
      const t = clamp(((x - segment.x) * segment.dx + (z - segment.z) * segment.dz) /
        (segment.length * segment.length), 0, 1);
      const px = segment.x + t * segment.dx;
      const pz = segment.z + t * segment.dz;
      const distance = Math.hypot(x - px, z - pz);
      if (!best || distance < best.distance) {
        best = { x: px, z: pz, distance, along: segment.start + t * segment.length };
      }
    }
    return best;
  }

  function pointAt(distance) {
    const along = clamp(distance, 0, total);
    const segment = segments.find(part => along <= part.start + part.length) || segments.at(-1);
    const t = (along - segment.start) / segment.length;
    return { x: segment.x + segment.dx * t, z: segment.z + segment.dz * t };
  }

  const car = { x: spawn.x, z: spawn.z, heading: spawn.heading, speed: 0, steering: 0 };
  const labDistance = nearest(lab.x, lab.z).along;
  const dockDistance = nearest(dock.x, dock.z).along;
  const studioDistance = nearest(studio.x, studio.z).along;
  const clearance = roadHalfWidth - 0.5;
  let assistDelay = 0;
  let routeDirection = 1;

  function reset() {
    Object.assign(car, { x: spawn.x, z: spawn.z, heading: spawn.heading, speed: 0, steering: 0 });
    assistDelay = 0;
    routeDirection = 1;
  }

  function stop() {
    car.speed = 0;
    car.steering = 0;
  }

  function location() {
    const along = nearest(car.x, car.z).along;
    let station = '';
    if (along <= labDistance + PARKING_RADIUS) station = 'lab';
    else if (Math.abs(along - dockDistance) <= PARKING_RADIUS) station = 'pier';
    else if (along >= studioDistance - PARKING_RADIUS) station = 'investing';
    const progress = clamp((along - labDistance) / (studioDistance - labDistance), 0, 1);
    const next = routeDirection > 0
      ? (along < dockDistance ? 'pier' : 'investing')
      : (along > dockDistance ? 'pier' : 'lab');
    return { station, next, progress, parked: Boolean(station) && Math.abs(car.speed) < PARKING_SPEED };
  }

  function step(input, dt) {
    const before = nearest(car.x, car.z);
    const throttle = Number(input.forward) - Number(input.reverse);
    const turn = Number(input.right) - Number(input.left);
    // The pier is a through stop. Leaving either side of its bay gradually
    // restores cruising speed before the bridge or the return leg to the lab.
    const bayDistance = Math.min(Math.abs(before.along - dockDistance), Math.max(0, studioDistance - before.along));
    const forwardLimit = clamp(1.9 + (bayDistance - 2) * 0.85, 1.9, MAX_FORWARD_SPEED);
    const target = throttle >= 0 ? throttle * forwardLimit : throttle * MAX_REVERSE_SPEED;
    let acceleration = throttle ? 4.6 : 5.2;
    if (input.brake || throttle * car.speed < 0) acceleration = 13;
    car.speed = approach(car.speed, input.brake ? 0 : target, acceleration * dt);

    car.steering = approach(car.steering, turn, dt * 5);
    const turnRate = (0.55 + Math.min(1, Math.abs(car.speed) / 3)) * 1.15;
    if (Math.abs(car.speed) > 0.015) {
      car.heading += car.steering * Math.sign(car.speed) * turnRate * dt;
    }

    // Keep the gentle bends approachable with one throttle key. Manual steering
    // takes precedence, including when the player chooses to turn around.
    assistDelay = turn ? 0.48 : Math.max(0, assistDelay - dt);
    if (!assistDelay && throttle && Math.abs(car.speed) > 0.25) {
      const back = pointAt(before.along - 0.6);
      const front = pointAt(before.along + 0.6);
      const alignment = (front.x - back.x) * Math.cos(car.heading) + (front.z - back.z) * Math.sin(car.heading);
      const direction = Math.sign(alignment * car.speed);
      const ahead = pointAt(before.along + direction * 3);
      const deltaX = ahead.x - car.x;
      const deltaZ = ahead.z - car.z;
      const travelHeading = Math.atan2(deltaZ, deltaX);
      const angle = angleDifference(travelHeading + (car.speed < 0 ? Math.PI : 0), car.heading);
      if (Math.abs(angle) < 1.25 && Math.hypot(deltaX, deltaZ) > 0.12) {
        car.heading += clamp(angle * 3.2, -1.2, 1.2) * dt;
      }
    }

    const dx = Math.cos(car.heading) * car.speed * dt;
    const dz = Math.sin(car.heading) * car.speed * dt;
    let x = car.x + dx;
    let z = car.z + dz;
    const edge = nearest(x, z);
    if (edge.distance > clearance) {
      const ratio = clearance / edge.distance;
      x = edge.x + (x - edge.x) * ratio;
      z = edge.z + (z - edge.z) * ratio;
    }
    // Leave room for the bumpers before the painted ends of the road.
    const bumper = 1.05;
    if (edge.along <= bumper || edge.along >= total - bumper) {
      const atStart = edge.along <= bumper;
      const end = atStart ? segments[0] : segments.at(-1);
      const limit = pointAt(atStart ? bumper : total - bumper);
      const excess = ((x - limit.x) * end.dx + (z - limit.z) * end.dz) / (end.length * end.length);
      if (atStart ? excess < 0 : excess > 0) {
        x -= excess * end.dx;
        z -= excess * end.dz;
      }
    }
    const actualSpeed = Math.hypot(x - car.x, z - car.z) / dt;
    car.speed = Math.sign(car.speed) * Math.min(Math.abs(car.speed), actualSpeed);
    if (Math.abs(edge.along - before.along) > 0.0001) routeDirection = Math.sign(edge.along - before.along);
    car.x = x;
    car.z = z;
  }
  return { car, step, reset, stop, location };
}
