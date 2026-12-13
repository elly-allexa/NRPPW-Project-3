import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { C } from "../site/js/config.js";
import {
  clamp,
  createBricks,
  overlaps,
  reflectBrick,
} from "../site/js/physics.js";

//a minimal drawing/storage harness executes the real model without a browser
function harness() {
  const stored = new Map(),
    listeners = {};

  const drawing = new Proxy(
    {
      measureText: () => ({
        actualBoundingBoxAscent: 28,
        actualBoundingBoxDescent: 8,
      }),
    },

    { get: (target, key) => (key in target ? target[key] : () => {}) },
  );

  const context = vm.createContext({
    C,
    clamp,
    createBricks,
    overlaps,
    reflectBrick,
    Set,
    Math,
    Number,
    document: {
      querySelector: () => ({ getContext: () => drawing }),
      addEventListener: () => {},
    },
    window: {
      addEventListener: (name, fn) => {
        listeners[name] = fn;
      },
    },
    localStorage: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, val) => stored.set(key, val),
    },
    requestAnimationFrame: () => {},
    console,
    setTimeout,
  });
  const source = readFileSync(
    new URL("../site/js/main.js", import.meta.url),
    "utf8",
  ).replace(/^import .*;\n/gm, "");
  vm.runInContext(source, context);

  return { run: (code) => vm.runInContext(code, context), stored, listeners };
}

//check the title-to-play transition and the constant-speed,  45-degree launch
test("starts at paddle center with 50 bricks and a 45 degree upward launch", () => {
  const h = harness();

  assert.equal(h.run("state"), "title");
  h.run("startGame()");
  assert.equal(h.run("bricks.length"), 50);
  assert.equal(h.run("state"), "playing");
  assert.ok(
    h.run("ball.vy<0 && Math.abs(Math.abs(ball.vx)-Math.abs(ball.vy))<1e-8"),
  );
  assert.ok(
    Math.abs(h.run("Math.hypot(ball.vx,ball.vy)") - C.INITIAL_SPEED) < 1e-8,
  );
  assert.equal(h.run("ball.x+ball.w/2"), h.run("paddle.x+paddle.w/2"));
});

//exercise actual update() state transitions rather than duplicating their logic
test("bottom exit loses; last brick wins and persists score exactly once", () => {
  const h = harness();

  h.run("startGame();ball.y=C.HEIGHT+1;ball.vy=20;update(C.STEP)");
  assert.equal(h.run("state"), "lost");
  h.run(`startGame();score=49;bricks.forEach((b,i)=>b.alive=i===0);
 ball.x=bricks[0].x+20;ball.y=bricks[0].y-ball.h-0.1;ball.vx=0;ball.vy=100;update(C.STEP)`);
  assert.equal(h.run("state"), "won");
  assert.equal(h.run("score"), 50);
  assert.equal(h.stored.get(C.BEST_KEY), "50");
  assert.equal(h.run("bricks[0].alive"), false);
});

//verify paddle bounds and wall rebounds in the actual game update
test("paddle remains inside canvas and side/top walls reflect", () => {
  const h = harness();

  h.run('startGame();paddle.x=0;keys.add("ArrowLeft");update(C.STEP)');
  assert.equal(h.run("paddle.x"), 0);
  h.run(
    "keys.clear();ball.x=-1;ball.y=0;ball.vx=-100;ball.vy=-100;update(C.STEP)",
  );
  assert.ok(h.run("ball.vx>0 && ball.vy>0 && ball.x>=0 && ball.y>=0"));
});
