import { cp, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pdfjsEntry = fileURLToPath(import.meta.resolve("pdfjs-dist"));
const pdfjsRoot = dirname(dirname(pdfjsEntry));
const { version } = JSON.parse(
  await readFile(join(pdfjsRoot, "package.json"), "utf8"),
);

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));
const destination = join(publicDir, "pdfjs", version);

await mkdir(destination, { recursive: true });

for (const directory of ["wasm", "cmaps", "standard_fonts", "iccs"]) {
  await cp(join(pdfjsRoot, directory), join(destination, directory), {
    recursive: true,
  });
}