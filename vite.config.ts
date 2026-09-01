import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
// 学习资料源目录（与 fileTree.json 中的相对路径根一致）
const MATERIAL_DIR = path.join(rootDir, "src", "LearningMaterial");
// 部署/开发时统一的 URL 前缀
const SERVE_PREFIX = "/LearningMaterial";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".zip": "application/zip",
  ".rar": "application/vnd.rar",
  ".7z": "application/x-7z-compressed",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

function copyDirSync(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(from, to);
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

/**
 * 将 src/LearningMaterial 作为静态资源提供服务：
 * - dev：中间件直接从源目录读取，URL 前缀 /LearningMaterial/
 * - build：复制到构建输出目录（dist/client/LearningMaterial）,
 *   随 wrangler.json 的 assets 配置一并部署
 */
function learningMaterialPlugin(): Plugin {
  let outDir = path.join(rootDir, "dist");
  let isWorkerBuild = false;
  return {
    name: "serve-learning-material",
    configResolved(config) {
      outDir = path.isAbsolute(config.build.outDir)
        ? config.build.outDir
        : path.resolve(config.root, config.build.outDir);
      // cloudflare 插件会分别构建 worker（ssr=true）与 client，
      // 静态资源只需随 client 构建复制到 dist/client
      isWorkerBuild = Boolean(config.build.ssr);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (!url.startsWith(`${SERVE_PREFIX}/`)) return next();

        const relPath = decodeURIComponent(
          url.split("?")[0].slice(SERVE_PREFIX.length)
        );
        const filePath = path.normalize(path.join(MATERIAL_DIR, relPath));

        // 防止路径穿越
        if (!filePath.startsWith(MATERIAL_DIR + path.sep)) {
          res.statusCode = 403;
          res.end("Forbidden");
          return;
        }

        fs.stat(filePath, (err, stat) => {
          if (err || !stat.isFile()) {
            res.statusCode = 404;
            res.end("Not Found");
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader("Content-Type", MIME_TYPES[ext] ?? "application/octet-stream");
          res.setHeader("Content-Length", stat.size);
          fs.createReadStream(filePath).pipe(res);
        });
      });
    },
    closeBundle() {
      if (isWorkerBuild) return;
      const dest = path.join(outDir, "LearningMaterial");
      copyDirSync(MATERIAL_DIR, dest);
      console.log(`✅ LearningMaterial 已复制到 ${dest}`);
    },
  };
}

export default defineConfig({
	plugins: [react(), learningMaterialPlugin(), cloudflare()],
});
