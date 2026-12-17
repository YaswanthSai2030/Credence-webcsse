import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const port = 3000;
const publicFolder = new URL("./public/", import.meta.url);

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, `http://${request.headers.host}`).pathname;
  const requestedFile = pathname === "/" ? "index.html" : pathname.slice(1);

  try {
    const filePath = new URL(requestedFile, publicFolder);
    const contents = await readFile(filePath);
    const extension = extname(requestedFile);

    const contentTypes = {
      ".html": "text/html",
      ".css": "text/css",
      ".js": "text/javascript"
    };

    response.writeHead(200, {
      "Content-Type": `${contentTypes[extension] || "application/octet-stream"}; charset=utf-8`
    });
    response.end(contents);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`Credence is running at http://localhost:${port}`);
});
