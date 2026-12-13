import { C } from "./config.js";
import { clamp, createBricks, overlaps, reflectBrick } from "./physics.js";

//canvas and context are browser drawing objects
const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const keys = new Set();

const paddle = {
  x: 0,
  y: C.HEIGHT - C.PADDLE_BOTTOM - C.PADDLE_H,
  w: C.PADDLE_W,
  h: C.PADDLE_H,
};

const ball = { x: 0, y: 0, w: C.BALL_SIZE, h: C.BALL_SIZE, vx: 0, vy: 0 };

let bricks = [],
  score = 0,
  state = "title",
  best = readBestScore();

let previousTime = null,
  accumulator = 0;

//read valid best score. bc it may happen that torage can be unavailable or data corrupted
function readBestScore() {
  try {
    const value = Number(localStorage.getItem(C.BEST_KEY));
    return Number.isInteger(value) && value >= 0 && value <= C.BRICK_COUNT
      ? value
      : 0;
  } catch {
    return 0;
  }
}

//persist improvements immediately, so losing or closing a tab does not erase it
function saveBestScore() {
  if (score <= best) return;

  best = score;

  try {
    localStorage.setItem(C.BEST_KEY, String(best));
  } catch {
    //actually gameplay still will work if browser policy blocks persistence
  }
}

//start a complete new round. equal component magnitudes give a 45-degree launch
function startGame() {
  bricks = createBricks();
  score = 0;
  paddle.x = (C.WIDTH - paddle.w) / 2;
  ball.x = paddle.x + (paddle.w - ball.w) / 2;
  ball.y = paddle.y - ball.h;
  const component = C.INITIAL_SPEED / Math.sqrt(2);
  ball.vx = (Math.random() < 0.5 ? -1 : 1) * component;
  ball.vy = -component;
  state = "playing";
  accumulator = 0;
}

//a fixed simulation step limits travel to under 2px at the maximum ball speed
function update(dt) {
  const direction =
    Number(keys.has("ArrowRight") || keys.has("KeyD")) -
    Number(keys.has("ArrowLeft") || keys.has("KeyA"));
  paddle.x = clamp(
    paddle.x + direction * C.PADDLE_SPEED * dt,
    0,
    C.WIDTH - paddle.w,
  );

  const old = { ...ball };
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  //reflect from left/right/top,the bottom is deliberately an exit, not a wall
  if (ball.x < 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
  }

  if (ball.x + ball.w > C.WIDTH) {
    ball.x = C.WIDTH - ball.w;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
  }

  //only a downward approach from above can rebound from the paddle's top
  if (ball.vy > 0 && old.y + old.h <= paddle.y && overlaps(ball, paddle)) {
    const speed = Math.hypot(ball.vx, ball.vy);

    const offset = clamp(
      (ball.x + ball.w / 2 - (paddle.x + paddle.w / 2)) / (paddle.w / 2),
      -1,
      1,
    );

    const angle = (offset * Math.PI) / 3;
    ball.y = paddle.y - ball.h;
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
  }

  //handle at most one brick contact per tiny step to avoid duplicating scores
  for (const brick of bricks) {
    if (!brick.alive || !overlaps(ball, brick)) continue;

    reflectBrick(ball, old, brick); //correcting the position/velocity at the impact
    brick.alive = false;
    score += 1;
    saveBestScore();

    if (score === C.BRICK_COUNT) state = "won";
    break;
  }
  if (state === "playing" && ball.y + ball.h > C.HEIGHT) state = "lost";
}

//draw a filled rectangle with light top/left and dark bottom/right bevels
//the center retains the exact required RGB coloras was stated in the task
function bevel(rect, color) {
  const { x, y, w, h } = rect,
    edge = Math.min(3, h / 4);

  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - edge, y + edge);
  ctx.lineTo(x + edge, y + edge);
  ctx.lineTo(x + edge, y + h - edge);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - edge, y + edge);
  ctx.lineTo(x + w - edge, y + h - edge);
  ctx.lineTo(x + edge, y + h - edge);
  ctx.closePath();
  ctx.fill();
}

//draw the requested fixed-position score labels with a top text baseline
function drawScores() {
  ctx.fillStyle = "#fff";
  ctx.font = "bold 18px Helvetica, Verdana, sans-serif";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 20, 20);
  ctx.textAlign = "right";
  ctx.fillText(`Best: ${best}`, C.WIDTH - 100, 20);
}

//center visible glyph bounds and place the subtitle 10px below the title
function titleScreen() {
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 36px Helvetica, Verdana, sans-serif";

  const title = ctx.measureText("BREAKOUT");

  const baseline =
    C.HEIGHT / 2 +
    (title.actualBoundingBoxAscent - title.actualBoundingBoxDescent) / 2;

  ctx.fillText("BREAKOUT", C.WIDTH / 2, baseline);

  const bottom = baseline + title.actualBoundingBoxDescent;

  ctx.font = "italic bold 18px Helvetica, Verdana, sans-serif";

  const subtitle = ctx.measureText("Press SPACE to begin");

  ctx.fillText(
    "Press SPACE to begin",
    C.WIDTH / 2,
    bottom + 10 + subtitle.actualBoundingBoxAscent,
  );
}

//rendering only reads model state, collision logic remains in update()
function draw() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);

  drawScores();

  if (state === "title") {
    titleScreen();
    return;
  }

  for (const brick of bricks) if (brick.alive) bevel(brick, brick.color);

  bevel(paddle, "#eeeeee");
  bevel(ball, "#ffffff");

  if (state === "lost" || state === "won") {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, C.HEIGHT / 2 - 45, C.WIDTH, 90);
    ctx.fillStyle = "#ffff00";
    ctx.font = "bold 40px Helvetica, Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    const text = state === "lost" ? "GAME OVER" : "YOU WIN";

    const bounds = ctx.measureText(text);

    const y =
      C.HEIGHT / 2 +
      (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2;

    ctx.fillText(text, C.WIDTH / 2, y);
  }
}

//requestAnimationFrame schedules painting; the accumulator decouples physics
//from monitor refresh rate. clamp gaps, so returning to a tab cannot teleport it
function frame(timestamp) {
  const elapsed =
    previousTime === null
      ? 0
      : Math.min((timestamp - previousTime) / 1000, 0.05);

  previousTime = timestamp;

  if (state === "playing") {
    accumulator += elapsed;

    while (accumulator >= C.STEP && state === "playing") {
      update(C.STEP);
      accumulator -= C.STEP;
    }
  } else accumulator = 0;

  draw(); //paint the current model after all necessary simulation steps
  requestAnimationFrame(frame); //request the next display frame
}

//register keyboard input and suppress page scrolling for game control keys
window.addEventListener("keydown", (event) => {
  if (
    !["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space"].includes(event.code)
  )
    return;

  event.preventDefault();
  keys.add(event.code);

  if (event.code === "Space" && !event.repeat && state !== "playing")
    startGame();
});

//release a key so movement stops when it is no longer held
window.addEventListener("keyup", (event) => keys.delete(event.code));

//clear held keys and timing after focus loss, avoiding stuck movement
window.addEventListener("blur", () => {
  keys.clear();
  previousTime = null;
});

//discard background-tab timing instead of simulating a long invisible interval
//visibilitychange also clears keys that may have been released while unfocused
document.addEventListener("visibilitychange", () => {
  previousTime = null;
  keys.clear();
  accumulator = 0;
});

//log one small table after the page is fully loaded for the browser experiment
window.addEventListener("load", () => {
  setTimeout(() => {
    const navigation = performance.getEntriesByType("navigation")[0];

    const resources = performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.startsWith(location.origin));
    console.table(
      [navigation, ...resources].filter(Boolean).map((entry) => ({
        file: new URL(entry.name).pathname,
        protocol: entry.nextHopProtocol,
        duration_ms: Number(entry.duration.toFixed(2)),
        transfer_bytes: entry.transferSize,
      })),
    );
    console.info("Navigation loadEventEnd (ms):", navigation?.loadEventEnd);
  }, 0); //read loadEventEnd only after the load handlers have finished
});

//begin rendering immediately; movement waits until the user presses SPACE button
requestAnimationFrame(frame);
