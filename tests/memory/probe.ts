import { createServer } from "node:http";
import process from "node:process";

const PORT = Number(process.env["BETTER_MEMORY_PROBE_PORT"]);
if (!(PORT && globalThis.gc)) {
  throw new Error("The memory probe requires its suite port and --expose-gc");
}

// This module is preloaded only by the isolated memory runner, never by Nuxt.
const server = createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/metrics") {
    response.writeHead(404).end();
    return;
  }
  globalThis.gc?.();
  globalThis.gc?.();
  response.setHeader("Content-Type", "application/json");
  response.end(
    JSON.stringify({
      memory: process.memoryUsage(),
      resources: process.getActiveResourcesInfo(),
    }),
  );
});
server.listen(PORT, "127.0.0.1");
server.unref();

const __close = () => {
  server.closeAllConnections();
  server.close();
};
process.once("SIGTERM", __close);
process.once("SIGINT", __close);
