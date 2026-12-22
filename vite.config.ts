import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

// Serves api/*.ts during `npm run dev`, so nobody needs the Vercel CLI locally.
function localApi(): Plugin {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const name = /^\/api\/([a-z]+)$/.exec(req.url ?? "")?.[1];
        if (!name || req.method !== "POST") return next();
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const reply: Response = await mod.POST(
            new Request(`http://localhost${req.url}`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: Buffer.concat(chunks),
            }),
          );
          res.statusCode = reply.status;
          res.setHeader("content-type", "application/json");
          res.end(await reply.text());
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ["LLM_", "GITHUB_"]));
  return { plugins: [react(), localApi()] };
});
