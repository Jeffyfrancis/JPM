import { Plugin } from "vite";
import fs from "fs";
import path from "path";

const DB_DIR = path.resolve(__dirname, "../../Database");

const COLLECTIONS = [
  "projects", "timeEntries", "auditLog", "notifications",
  "comments", "milestones", "clients", "employees",
  "fileAttachments", "integrations", "counters", "favorites", "templates",
];

function readCollection(name: string): unknown {
  const filePath = path.join(DB_DIR, `${name}.json`);
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return ["integrations", "counters"].includes(name) ? {} : [];
  }
}

function writeCollection(name: string, data: unknown): void {
  const filePath = path.join(DB_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export function dbPlugin(): Plugin {
  return {
    name: "local-db",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/db")) return next();
        const collection = req.url.replace(/^\/api\/db\/?/, "").split("?")[0];
        if (!collection || !COLLECTIONS.includes(collection)) {
          res.statusCode = 404;
          return res.end(JSON.stringify({ error: "Unknown collection" }));
        }
        if (req.method === "GET") {
          res.setHeader("Content-Type", "application/json");
          return res.end(JSON.stringify(readCollection(collection)));
        }
        if (req.method === "PUT") {
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", () => {
            try {
              writeCollection(collection, JSON.parse(body));
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: true }));
            } catch {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: "Invalid JSON" }));
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
      });
    },
  };
}
