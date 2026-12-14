# NRPPW Project 3 — Breakout and HTTP/2 tasks

Native HTML5 Canvas game, CSS and JavaScript ES modules.

## Run

With current Node.js installed, from the project root:

```text
npm run dev
```

Open http://127.0.0.1:5500. No npm install is required. Move with left/right arrows or A/D. SPACE starts a round and restarts after its conclusion. A round has one life. Loss ends the round, and clearing all 50 bricks wins.

```text
npm test
npm run check
```

## Implemented game behaviour

The game is implemented directly with HTML5 Canvas, CSS and native JavaScript ES modules. No game engine, animation framework, external game library or image-based sprites are used.

1. Fixed-size Canvas. The drawing area is 960 × 640 pixels. Both the HTML drawing-buffer size and CSS display size are fixed; resizing the browser window does not resize the game. The white border is outside this drawing area.
2. Black background. The Canvas background is black and is repainted black before each frame.
3. White border. The Canvas has a visible 5-pixel solid white border.
4. Initial screen. Immediately after page loading, BREAKOUT is displayed horizontally and vertically centered, in white, bold 36px Helvetica/Verdana. Below it, Press SPACE to begin is horizontally centered in white, bold italic 18px Helvetica/Verdana, with a 10-pixel vertical gap between the visible text bounds. The requested font families are specified, with a generic sans-serif fallback if neither is installed.
5. Starting the game. Gameplay begins when the player presses SPACE. SPACE also starts a new round after a loss or a win.
6. Brick grid. Each new round creates exactly 50 bricks, arranged in 5 rows and 10 columns.
7. Initial ball position and direction. The ball starts immediately above the center of the paddle. It randomly travels up-left or up-right at 45 degrees, with an initial speed of 280 pixels per second. Its initial horizontal and vertical speed components have equal absolute values.
8. Keyboard controls. The paddle is controlled using Left/Right Arrow or A/D. Its movement is restricted to the Canvas boundaries.
9. Layout, speed and rebounds. Bricks occupy the upper area; the paddle and initial ball position are near the bottom. The ball maintains a constant speed until its first brick collision. Collisions with walls, bricks and the paddle change its direction. In this implementation, corner collisions reflect both velocity components and increase speed by 5%, up to a maximum of 420 pixels per second; ordinary collisions preserve speed magnitude. Paddle rebound direction depends on the impact position. The chosen paddle width and bounded speed are intended to keep the game playable.
10. Symbolic constants. The brick count, initial speed, dimensions, spacing, colors and other parameters are defined as named constants in site/js/config.js. Each round uses the same brick count and initial speed.
11. Brick shape, spacing and colors. Bricks are horizontal rectangles of 60 × 22 pixels, drawn using Canvas primitives. The horizontal gap between brick edges is 30 pixels and the vertical gap is 15 pixels, satisfying the required minimum distances. Their main faces use the following exact RGB values, ordered from top to bottom:

    | Row | Color        | RGB           |
    | --- | ------------ | ------------- |
    | 1   | Brown        | 153, 51, 0    |
    | 2   | Red          | 255, 0, 0     |
    | 3   | Pink         | 255, 153, 204 |
    | 4   | Green        | 0, 255, 0     |
    | 5   | Light yellow | 255, 255, 153 |

12. Ball appearance. The ball is a small 10 × 10 pixel white square.
13. Paddle appearance. The paddle is a horizontal 110 × 14 pixel light-grey rectangle, larger than the required minimum of 25 × 10 pixels.
14. Canvas-drawn objects. Bricks, the ball and the paddle are drawn through the Canvas API; JPG/PNG images are not used to represent them.
15. Shaded edges / 3D effect. All bricks, the paddle and the ball have light top/left edges and dark bottom/right edges, drawn using filled Canvas polygons. The specified brick RGB colors are retained on their main faces; shading modifies the edge appearance.
16. Game over. When the ball crosses the bottom boundary, the round ends and GAME OVER is displayed horizontally and vertically centered, in yellow, bold 40px Helvetica/Verdana. Movement stops.
17. Winning. Destroying all 50 bricks ends the round and displays YOU WIN, centered and styled in the same way as the game-over message.
18. Collision detection and brick removal. The simulation checks the ball against the walls, paddle and active bricks at fixed 1/240-second steps. requestAnimationFrame draws the resulting state. Brick contact removes that brick, corrects the ball's position and velocity, and adds exactly one point. Removed bricks cannot score again. Small simulation steps reduce tunnelling; this is discrete collision detection, not an analytical continuous-collision solver.
19. Optional sound. Sound effects are not implemented. They are optional and do not affect the required gameplay functionality.
20. Scoring. The current score is the number of destroyed bricks, from 0 to 50. The player has one ball per round and aims to clear the grid without losing it.
21. Persistent best score. The best achieved score is saved immediately when improved using HTML5 Web Storage (localStorage). It survives page reloads and normal browser restarts for the same origin unless browser data is cleared or storage is unavailable. It is local to the browser/origin, not a server-wide leaderboard.
22. Required score positions. The current score is drawn at (20, 20), with top baseline and left alignment. The best-score text is drawn at (Canvas width − 100, 20), with top baseline and right alignment. For this Canvas, the best-score anchor is (860, 20).

## Source code and comments

The application includes one HTML5 page, a separate CSS file and separate JavaScript modules. Comments explain the game objects, state, functions and important function calls. Input, simulation and rendering are separated. The frame accumulator accounts for elapsed time so game speed is not defined as a fixed number of pixels per display frame.

## Optional features not implemented

Optional sound effects are not implemented.

## Verification

The project includes six automated tests covering brick-grid geometry,
row colors and spacing, the initial launch, face and corner reflections,
the speed limit, paddle and wall boundaries, win/loss transitions and
best-score updates.

Run the checks using:

    npm test
    npm run check

The model tests use a mock Canvas environment. Rendering and playability
are checked separately in the browser.

The HTTP experiment is documented using two HAR files and two Network
screenshots in the evidence directory. Each capture contains five
successful requests. The observed protocols are HTTP/1.1 and HTTP/2,
and the resource contents are identical between the captures.

## HTTP experiment

The game was served by a local Windows nginx server over HTTPS:

https://localhost:8443/lab3/

### Server configuration

- nginx installation: `C:\nginx\nginx-1.30.9`.
- Game files: `html/lab3/` inside the nginx installation.
- Active configuration: `conf/nginx.conf`.
- A self-signed certificate was generated using OpenSSL for
  `localhost` and `127.0.0.1`.
- HTTPS was configured on port `8443`.
- The configuration was validated using `nginx.exe -t`.

Certificate paths in the configuration are relative to the
configuration directory:

    ssl_certificate certs/localhost.crt;
    ssl_certificate_key certs/localhost.key;

The private key is not included in the repository.

### Comparison procedure

The same game files, nginx server and HTTPS URL were used for both
captures. HTTP/2 support was switched using:

- `http2 on;` for the HTTP/2 capture;
- `http2 off;` for the HTTP/1.1 capture.

The server configuration was validated and applied after changing
the protocol setting. Fresh browser connections were used for the
comparison.

Browser cache was disabled, network throttling was set to
“No throttling” and gzip compression was disabled in nginx.
The captures were recorded without browser-extension resources.

The Protocol column in Chrome DevTools was used to verify the
negotiated protocol for the HTML document and its CSS/JavaScript
resources.

## Measurement results

The experiment used Google Chrome in Incognito mode and the same local
nginx server, HTTPS URL and game files for both protocol configurations.
Browser cache was disabled, no network throttling was applied, and gzip
compression was disabled in nginx.

Each submitted HAR contains one page load consisting of five successful
requests: the HTML document, styles.css, main.js, config.js and physics.js.
The response contents are identical between the two captures.

These are single-run observations, not medians.

| Condition / metric                    | HTTP/1.1                       | HTTP/2        |
| ------------------------------------- | ------------------------------ | ------------- |
| Browser                               | Chrome 158.0.8127.108 (64-bit) | Same version  |
| Server                                | nginx 1.30.9                   | nginx 1.30.9  |
| URL                                   | https://localhost:8443/lab3/   | Same URL      |
| Browser mode                          | Incognito                      | Incognito     |
| Cache                                 | Disabled                       | Disabled      |
| Body compression                      | Off                            | Off           |
| Network throttling                    | No throttling                  | No throttling |
| Page loads in submitted capture       | 1                              | 1             |
| Successful requests                   | 5                              | 5             |
| Protocol shown in DevTools            | http/1.1                       | h2            |
| Protocol recorded in HAR              | HTTP/1.1                       | http/2.0      |
| Load time, rounded in DevTools        | 66 ms                          | 26 ms         |
| DOMContentLoaded, rounded in DevTools | 66 ms                          | 26 ms         |
| Finish, shown in DevTools             | 65 ms                          | 25 ms         |
| Transferred size, shown in DevTools   | 14.3 kB                        | 13.7 kB       |

### Evidence

- [HTTP/2 HAR](evidence/http2.har)
- [HTTP/1.1 HAR](evidence/no_http2.har)
- [HTTP/2 Network screenshot](evidence/http2.jpg)
- [HTTP/1.1 Network screenshot](evidence/no_http2.jpg)

## Written answers

### Another HTTP/2 advantage and how to demonstrate it

An important HTTP/2 advantage is multiplexing: multiple independent
request/response streams can share one TCP connection. This can reduce
the need for additional connections and improve loading of pages
containing multiple resources.

It can be demonstrated by loading multiple same-origin resources under
controlled network conditions and comparing the request waterfall and
connection IDs. Multiple HTTP/2 requests can use the same connection.

HTTP/2 also uses HPACK header compression. Header compression and binary
framing are different from gzip or Brotli compression of response bodies.

HTTP/2 Server Push is a historical feature that modern Chrome no longer
supports; it was not used in this experiment.

### Discussion of measured results

In the submitted captures, HTTP/2 completed the page load in approximately
26 ms, while HTTP/1.1 took approximately 66 ms. Both configurations
successfully delivered the same five resources with identical contents.

The total transferred size was 13,661 bytes for HTTP/2 and 14,262 bytes
for HTTP/1.1, according to the HAR transfer-size fields. Since the resource
contents were identical, this difference concerns transfer overhead
rather than smaller game files. HTTP/2 header compression can contribute
to reduced overhead.

The lower HTTP/2 loading time in this pair of captures is consistent with
its potential performance benefits. However, one capture per protocol
cannot establish that the entire difference was caused by the protocol.
Connection establishment and reuse, TLS negotiation, browser scheduling
and background system activity may affect the results.

The application contains only a few small resources and was served over
localhost, where network latency is very low. Therefore, the experiment
confirms successful operation with both protocols and reports the observed
timings; it does not demonstrate a universal or statistically established
performance improvement.

The browser certificate warning is expected because the local experiment
uses a self-signed certificate. The connection still uses HTTPS, but the
certificate is not automatically trusted by the browser.
