import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import omdb from "./netlify/functions/omdb.js";

// Runs the Netlify function inside `npm run dev`, so no extra tools are needed locally
const localApi = (mode) => {
  const use = (server) => {
    process.env.OMDB_API_KEY ||= loadEnv(mode, process.cwd(), "OMDB_").OMDB_API_KEY || "";
    server.middlewares.use("/api/omdb", async (req, res) => {
      const out = await omdb(new Request(new URL(req.originalUrl, "http://localhost")));
      res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
    });
  };
  return { name: "local-api", configureServer: use, configurePreviewServer: use };
};

export default defineConfig(({ mode }) => ({ plugins: [react(), tailwindcss(), localApi(mode)] }));
