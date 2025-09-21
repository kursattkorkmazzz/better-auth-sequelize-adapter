import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/sequelize-adapter.ts"],
  outDir: "dist",
  format: ["esm", "cjs"],
  target: "es2016",
  legacyOutput: true,
  dts: true,
  splitting: false,
  clean: true,
  shims: true,
});
