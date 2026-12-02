// Vite plugin: serves the /api/group/* routes of the "On mange quoi ?" POC from the dev and preview servers.
// Sessions live in memory and are mirrored to server/sessions.json so /stats survives a restart.
import fs from "node:fs";
import { Buffer } from "node:buffer";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createGroupStore, HttpError } from "./groupStore.js";

const SESSIONS_FILE = fileURLToPath(new URL("./sessions.json", import.meta.url));
const ROUTE = /\/api\/group(\/[^?]*)?(\?.*)?$/;
const MAX_BODY = 100_000;

// Private IPv4 addresses of this machine, so the invite link works for friends even when the host browses via localhost.
function lanAddresses() {
  const addresses = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) addresses.push(entry.address);
    }
  }
  const isPrivate = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  return addresses.sort((a, b) => Number(isPrivate(b)) - Number(isPrivate(a)));
}

function loadSessions() {
  try {
    return JSON.parse(fs.readFileSync(SESSIONS_FILE, "utf8"));
  } catch {
    return {};
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new HttpError(413, "Requête trop volumineuse"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new HttpError(400, "JSON invalide"));
      }
    });
    req.on("error", reject);
  });
}

export function groupApi() {
  const store = createGroupStore({
    initial: loadSessions(),
    onChange: (all) => fs.writeFile(SESSIONS_FILE, JSON.stringify(all, null, 2), () => {}),
  });

  async function route(method, path, query, body) {
    const parts = path.split("/").filter(Boolean); // ["sessions", "ABCD", "votes"]
    const [resource, code, action] = parts;
    if (resource === "stats" && method === "GET") return store.getStats();
    if (resource === "info" && method === "GET") return { addresses: lanAddresses() };
    if (resource !== "sessions") throw new HttpError(404, "Route inconnue");

    if (!code) {
      if (method === "POST") return store.createSession(body);
      throw new HttpError(405, "Méthode non autorisée");
    }
    if (!action) {
      if (method === "GET") return store.getState(code, query.get("pid"));
      throw new HttpError(405, "Méthode non autorisée");
    }
    if (method !== "POST") throw new HttpError(405, "Méthode non autorisée");
    switch (action) {
      case "join": return store.join(code, body.name);
      case "criteria": return store.setCriteria(code, body.pid, body);
      case "votes": return store.submitVotes(code, body.pid, body) ?? {};
      case "close": return store.close(code, body.pid) ?? {};
      case "survey": return store.submitSurvey(code, body.pid, body) ?? {};
      default: throw new HttpError(404, "Route inconnue");
    }
  }

  async function middleware(req, res, next) {
    const match = ROUTE.exec(req.url ?? "");
    if (!match) return next();
    const url = new URL(req.url, "http://localhost");
    try {
      const body = req.method === "POST" ? await readBody(req) : {};
      const result = await route(req.method, match[1] ?? "/", url.searchParams, body);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(result ?? {}));
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error("[group-api]", error);
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: status === 500 ? "Erreur serveur" : error.message }));
    }
  }

  return {
    name: "dailymeal-group-api",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
