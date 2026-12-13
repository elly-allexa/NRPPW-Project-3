import test from "node:test";
import assert from "node:assert/strict";
import { C } from "../site/js/config.js";
import { createBricks, overlaps, reflectBrick } from "../site/js/physics.js";

//verify the assignment's grid geometry and exact row colors
test("50 bricks, 5 rows, 10 columns, minimum gaps and colors", () => {
  const bricks = createBricks();

  assert.equal(bricks.length, 50);
  assert.equal(C.ROWS * C.COLS, C.BRICK_COUNT);

  for (let row = 0; row < 5; row++) {
    const group = bricks.slice(row * 10, row * 10 + 10);

    for (const brick of group) assert.equal(brick.color, C.COLORS[row]);

    for (let col = 1; col < 10; col++)
      assert.ok(group[col].x - (group[col - 1].x + group[col - 1].w) >= 30);

    if (row)
      assert.ok(group[0].y - (bricks[(row - 1) * 10].y + C.BRICK_H) >= 15);
  }
});

//test face reflection without changing the speed magnitude
test("top face reflects vertical velocity and preserves speed", () => {
  const brick = { x: 100, y: 100, w: 60, h: 22 };
  const old = { x: 120, y: 89, w: 10, h: 10 };
  const ball = { ...old, y: 91, vx: 50, vy: 200 };

  assert.ok(overlaps(ball, brick));
  assert.equal(reflectBrick(ball, old, brick), false);
  assert.equal(ball.vx, 50);
  assert.equal(ball.vy, -200);
  assert.equal(ball.y, 90);
});

//a corner changes both components and increases speed within a fixed cap
test("corner reflection changes speed and respects its cap", () => {
  const brick = { x: 100, y: 100, w: 60, h: 22 };
  const old = { x: 89, y: 89, w: 10, h: 10 };
  const ball = { ...old, x: 91, y: 91, vx: 200, vy: 200 };
  const before = Math.hypot(ball.vx, ball.vy);

  assert.equal(reflectBrick(ball, old, brick), true);
  assert.ok(ball.vx < 0 && ball.vy < 0);
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - before * 1.05) < 1e-8);
  ball.x = 91;
  ball.y = 91;
  ball.vx = 1000;
  ball.vy = 1000;
  reflectBrick(ball, old, brick);
  assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - C.MAX_SPEED) < 1e-8);
});
