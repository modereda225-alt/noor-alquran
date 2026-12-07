import { mkdir, readdir, copyFile } from "node:fs/promises";
import { extname } from "node:path";
import { build as bundle } from "esbuild";

await mkdir("www", { recursive: true });
const rootFiles = await readdir(".");
const required = new Set(["index.html", "manifest.json", "sw.js"]);
for (const file of rootFiles) {
  if (required.has(file) || extname(file).toLowerCase() === ".mp3") {
    await copyFile(file, "www/" + file);
  }
}
console.log("Web app prepared in www/");

await mkdir("www/assets", { recursive: true });
await copyFile("assets/icon.svg", "www/assets/icon.svg");

await bundle({ entryPoints: ["src/admob.js"], bundle: true, format: "esm", platform: "browser", target: "es2020", outfile: "www/admob.js" });
console.log("AdMob JavaScript bundled in www/admob.js");
