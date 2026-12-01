import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from 'path'


  const root = resolve(__dirname, 'src')
  const outDir = resolve(__dirname, 'dist')
  // https://vite.dev/config/
  export default defineConfig(({ mode }) => ({
    plugins: [react(), { name: "competition-page-title", transformIndexHtml(html) { return (mode === "competition" || mode === "app-competition") ? html.replace("Contest · UPlate", "Campus Competition · UPlate").replace('content="UPlate Contest"', 'content="Join your campus competition on UPlate. Track meals, hit your goals, and compete for prizes."') : html; } }],
    root,
    envDir: resolve(__dirname),
    publicDir: resolve(__dirname, 'public'),
    resolve: {
      alias: {
        "@": resolve(__dirname, "./src"),
      },
    },
    base: mode === 'app-contest' ? '/contest/' : mode === 'app-competition' ? '/competition/' : '/',
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        input: {
          index: resolve(root, 'index.html'),
          
        },
      },
    },
}));
