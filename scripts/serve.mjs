import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

//dependency-free local development server; not the HTTP/2 experiment server
const root = fileURLToPath(new URL("../site/", import.meta.url));

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
};

//resolve only paths beneath site/, then return the correct MIME type for modules
http
  .createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );

      const filename = path.resolve(
        root,
        "." + (pathname.endsWith("/") ? pathname + "index.html" : pathname),
      );

      if (!filename.startsWith(root)) {
        res.writeHead(403);
        res.end();
        return;
      }

      const body = await readFile(filename);

      res.writeHead(200, {
        "Content-Type":
          types[path.extname(filename)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });

      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("Not found");
    }
  })
  .listen(5500, "127.0.0.1", () => console.log("Game: http://127.0.0.1:5500"));
