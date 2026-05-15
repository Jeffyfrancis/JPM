const fs = require("fs");
const file = process.argv[2];
let code = fs.readFileSync(file, "utf-8");

if (code.includes("dbPlugin")) {
  console.log("vite.config.ts already patched.");
  process.exit(0);
}

// Add import
code = code.replace(
  /import { componentTagger }.*\n/,
  (m) => m + 'import { dbPlugin } from "./vite-db-plugin";\n'
);

// Add plugin
code = code.replace(
  /plugins:\s*\[react\(\),/,
  "plugins: [react(), dbPlugin(),"
);

fs.writeFileSync(file, code, "utf-8");
console.log("vite.config.ts patched.");
