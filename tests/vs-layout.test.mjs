import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const read = path => readFileSync(path, "utf8");
const chrome = process.env.CHROME_BIN || "/usr/bin/google-chrome";

// Render the actual component without a Next server, router, or remote API.
function renderFixture(dir) {
  const files = [
    "lib/locales.ts", "lib/i18n.ts", "lib/geography.ts", "lib/matchups.ts",
    "components/CountryFlag.tsx", "components/CompanyLogo.tsx", "components/VsCustomBuilder.tsx",
  ];
  for (const fileName of files) {
    const source = read("src/" + fileName)
      .replaceAll("@/lib/", "./")
      .replace('"next/navigation"', '"./navigation"');
    const { outputText } = ts.transpileModule(source, { fileName, compilerOptions: {
      target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS, esModuleInterop: true,
    } });
    writeFileSync(join(dir, fileName.split("/").pop().replace(/\.tsx?$/, ".js")), outputText);
  }
  writeFileSync(join(dir, "package.json"), '{"type":"commonjs"}');
  writeFileSync(join(dir, "navigation.js"), "exports.useRouter = () => ({})");
  const Builder = createRequire(import.meta.url)(join(dir, "VsCustomBuilder.js")).default;
  return (lang, countries, companies) => renderToStaticMarkup(createElement(Builder, { lang, countries, companies }));
}

test("VS picker fits mobile and desktop in both themes", {skip: !existsSync(chrome) && "Requires Chrome"}, t => {
  const dir = mkdtempSync(resolve(".vs-layout-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const render = renderFixture(dir);
  const countries = [{code:"USA",name:"United States"}, {code:"CHN",name:"China"}];
  const companies = [{symbol:"BRK-B",name:"Berkshire Hathaway Inc."}, {symbol:"NVDA",name:"NVIDIA"}];
  const ko = render("ko", countries, companies);
  assert.match(ko, /미국/);
  assert.match(ko, /중국/);
  assert.equal((ko.match(/<option[^>]*disabled/g) ?? []).length, 2);
  const css = ["globals", "atlas"].map(name => read("src/app/" + name + ".css")).join("\n")
    .replace(/^@import.*$/gm, "");
  const frames = [];
  for (const [lang, body] of [["ko",ko], ["en",render("en", [], companies)]]) {
    for (const width of [320, 390, 761, 1280]) {
      for (const theme of ["light", "dark"]) {
        const page = '<!doctype html><html lang="'+lang+'" data-theme="'+theme+'"><meta charset="utf-8">' +
          '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
          '<style>'+css+'</style><main class="container"><section class="vs-hub-hero">'+body+'</section></main>';
        frames.push('<iframe width="'+width+'" height="600" srcdoc="'+page.replaceAll("&","&amp;").replaceAll('"',"&quot;")+'"></iframe>');
      }
    }
  }
  const probe = () => {
    const results = Array.from(document.querySelectorAll("iframe"), frame => {
      const d = frame.contentDocument;
      const rect = el => el.getBoundingClientRect();
      const width = d.documentElement.clientWidth;
      const [first, second] = [...d.querySelectorAll(".match-picker")].map(rect);
      const go = d.querySelector(".match-go");
      const controls = [...d.querySelectorAll("select, button, a")];
      const fits = d.documentElement.scrollWidth === width &&
        controls.every(el => rect(el).height >= 44 && rect(el).left >= 0 && rect(el).right <= width) &&
        (width < 761 ? second.top >= first.bottom && rect(go).top >= second.bottom : first.right <= second.left && second.right <= rect(go).left);
      const style = frame.contentWindow.getComputedStyle(go);
      return [width, d.documentElement.lang, d.documentElement.dataset.theme, fits, style.color, style.backgroundColor];
    });
    document.body.textContent = JSON.stringify(results);
  };
  const page = join(dir, "index.html");
  writeFileSync(page, '<!doctype html><meta charset="utf-8"><body>'+frames.join("")+'<script>window.onload = '+probe.toString()+'</script>');
  const html = execFileSync(chrome, ["--headless", "--disable-gpu", "--user-data-dir="+join(dir,"profile"),
    "--dump-dom", pathToFileURL(page).href], {timeout: 20000, encoding: "utf8", maxBuffer: 8000000, stdio:["ignore","pipe","pipe"]});
  const results = JSON.parse(html.match(/<body>(\[.*\])<\/body>/)?.[1] ?? "[]");
  assert.equal(results.length, frames.length);
  for (const row of results) {
    assert.ok(row[3], JSON.stringify(row));
    assert.notEqual(row[4], row[5]);
  }
});
