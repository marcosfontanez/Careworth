// Render the studio shell into the existing standalone game pages, preserving page content.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { StudioFooter, StudioHeader } from "../src/components/studio-shell.mjs";

const dir = new URL("../public/games/", import.meta.url);
const header = renderToStaticMarkup(StudioHeader({ section: "Games" }));
const footer = renderToStaticMarkup(StudioFooter());
for (const name of await readdir(dir)) {
  if (!name.endsWith(".html")) continue;
  const file = new URL(name, dir);
  const source = await readFile(file, "utf8");
  const next = source
    .replace(/<header class="pv-header">[\s\S]*?<\/header>/, header)
    .replace(/<footer class="pv-footer">[\s\S]*?<\/footer>/, footer);
  if (!next.includes(header) || !next.includes(footer)) {
    throw new Error(`Missing studio header or footer in ${name}`);
  }
  if (next !== source) await writeFile(file, next);
}
