import { C } from "./config.js";

//create a fresh row-major grid; each brick owns geometry and an alive flag
export function createBricks() {
  const left = (C.WIDTH - (C.COLS * C.BRICK_W + (C.COLS - 1) * C.GAP_X)) / 2;

  return Array.from({ length: C.BRICK_COUNT }, (_, i) => ({
    x: left + (i % C.COLS) * (C.BRICK_W + C.GAP_X),
    y: C.BRICK_TOP + Math.floor(i / C.COLS) * (C.BRICK_H + C.GAP_Y),
    w: C.BRICK_W,
    h: C.BRICK_H,
    color: C.COLORS[Math.floor(i / C.COLS)],
    alive: true,
  }));
}

//axis-aligned bounding boxes overlap only when their areas intersect
export function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

//clamp a value to an inclusive interval - used for positions and rebound angles
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

//resolve the impacted brick face using the preceding position and penetration
//a simultaneous approach to two faces is defined here as a corner collision
export function reflectBrick(ball, old, brick) {
  const crossedX =
    (old.x + old.w <= brick.x && ball.vx > 0) ||
    (old.x >= brick.x + brick.w && ball.vx < 0);

  const crossedY =
    (old.y + old.h <= brick.y && ball.vy > 0) ||
    (old.y >= brick.y + brick.h && ball.vy < 0);

  const penX = Math.min(ball.x + ball.w - brick.x, brick.x + brick.w - ball.x);

  const penY = Math.min(ball.y + ball.h - brick.y, brick.y + brick.h - ball.y);

  const corner =
    (crossedX && crossedY) ||
    (!crossedX && !crossedY && Math.abs(penX - penY) < 0.1);

  const flipX = corner || crossedX || (!crossedY && penX < penY);

  const flipY = corner || !flipX;

  //move back outside the obstacle before the next simulation step
  if (flipX) {
    ball.x = ball.vx > 0 ? brick.x - ball.w : brick.x + brick.w;
    ball.vx *= -1;
  }

  if (flipY) {
    ball.y = ball.vy > 0 ? brick.y - ball.h : brick.y + brick.h;
    ball.vy *= -1;
  }

  if (corner) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const factor = Math.min(C.MAX_SPEED, speed * C.CORNER_FACTOR) / speed;
    ball.vx *= factor;
    ball.vy *= factor;
  }

  return corner;
}
