import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site is fully static; the Stellar reads happen client-side against a
// public RPC. No env vars, no server.
//
// "Get a pass" proves in the browser with Noir and Barretenberg, which ship
// WebAssembly and workers: keep them out of dependency pre-bundling, and build
// for targets with top-level await. That code is loaded only on demand.
export default defineConfig({
  plugins: [react()],
  define: { global: "globalThis" },
  optimizeDeps: {
    exclude: ["@aztec/bb.js", "@noir-lang/noir_js", "@noir-lang/acvm_js", "@noir-lang/noirc_abi"],
    esbuildOptions: { target: "esnext" },
  },
  worker: { format: "es" },
  build: {
    target: "esnext",
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        manualChunks: { stellar: ["@stellar/stellar-sdk"] },
      },
    },
  },
});
