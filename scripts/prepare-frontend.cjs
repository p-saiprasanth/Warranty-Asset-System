"use strict";
// Root source files are canonical; CRA expects src/ and public/.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const groups = {
  src: ["App.js", "App.css", "App.test.js", "Dashboard.js", "Login.js", "Register.js", "index.js", "index.css", "reportWebVitals.js", "setupTests.js", "logo.svg", "config.js", "warrantyStatus.js"],
  public: ["index.html", "favicon.ico", "logo192.png", "logo512.png", "manifest.json", "robots.txt"],
};
for (const [dir, names] of Object.entries(groups)) {
  const target = path.join(root, dir);
  fs.mkdirSync(target, { recursive: true });
  for (const name of names) fs.copyFileSync(path.join(root, name), path.join(target, name));
}
console.log("Prepared CRA src/ and public/ from the root source files.");
