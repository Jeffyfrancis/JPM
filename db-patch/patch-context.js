const fs = require("fs");
const file = process.argv[2];
let code = fs.readFileSync(file, "utf-8");

if (code.includes("loadCollection")) {
  console.log("ProjectContext.tsx already patched.");
  process.exit(0);
}

// 1. Add import after the React import line
code = code.replace(
  /import { createContext.*\n/,
  (m) => m + 'import { loadCollection, saveCollection } from "@/lib/storage";\n'
);

// 2. Detect simple collections from useState<T>(stored.current?.X || Y)
const stateRegex = /const \[(\w+), set\w+\] = useState<([^>]+)>\(stored\.current\?\.(\w+) \|\| (.+?)\);/g;
const collections = [];
let m;
while ((m = stateRegex.exec(code)) !== null) {
  collections.push({ varName: m[1], type: m[2], storageKey: m[3], isIntegrations: false });
}

// 3. Detect the integrations collection (uses a separate `initialIntegrations` variable)
const hasIntegrations = /useState<IntegrationConfig>\(initialIntegrations\)/.test(code);
if (hasIntegrations) {
  collections.push({
    varName: "integrations",
    type: "IntegrationConfig",
    storageKey: "integrations",
    isIntegrations: true,
  });
}

// 4. Strip the STORAGE_KEY constant
code = code.replace(/const STORAGE_KEY = .*\n/, "");

// 5. Strip loadFromStorage / saveToStorage function bodies
code = code.replace(/function loadFromStorage\(\)[\s\S]*?^}/m, "");
code = code.replace(/function saveToStorage\(data: StoredData\)[\s\S]*?^}/m, "");

// 6. Replace the `stored` + `counters` refs combo with clean refs.
//    Handles: const stored = useRef(loadFromStorage());
//             const counters = useRef(stored.current?.counters || { ... });
let storedReplaced = false;
code = code.replace(
  /const stored = useRef\(loadFromStorage\(\)\);\s*const counters = useRef\(\s*stored\.current\?\.counters \|\| (\{[\s\S]*?\})\s*\);/,
  (_, counterInit) => {
    storedReplaced = true;
    return `const counters = useRef(${counterInit});\n  const initialLoadDone = useRef(false);`;
  }
);

// Fallback if the combo regex didn't match exactly
if (!storedReplaced) {
  code = code.replace(/const stored = useRef\(loadFromStorage\(\)\);\s*/, "");
  code = code.replace(/stored\.current\?\.counters \|\| /, "");
  if (!/initialLoadDone/.test(code)) {
    code = code.replace(
      /(const counters = useRef\(\s*\{[\s\S]*?\}\s*\);)/,
      "$1\n  const initialLoadDone = useRef(false);"
    );
  }
}

// 7. Remove any remaining `...(stored.current?.X || {})` / `|| []` spreads
//    (e.g. inside initialIntegrations)
code = code.replace(/\s*\.\.\.\(stored\.current\?\.\w+(\?\.\w+)? \|\| \{\}\),?/g, "");
code = code.replace(/\s*\.\.\.\(stored\.current\?\.\w+(\?\.\w+)? \|\| \[\]\),?/g, "");

// 8. Simple state init cleanup: useState<T>(stored.current?.X || Y) -> useState<T>(Y)
code = code.replace(/useState<([^>]+)>\(stored\.current\?\.\w+ \|\| (.+?)\)/g, "useState<$1>($2)");

// 9. Catch any leftover stored.current?.X references -> undefined
code = code.replace(/stored\.current\?\.\w+(\?\.\w+)*/g, "undefined");

// 10. Replace the saveToStorage useEffect with load + per-collection save effects
const saveEffectRegex = /useEffect\(\(\) => \{[\s\S]*?saveToStorage\(data\);[\s\S]*?\}, \[.*?\]\);/;

if (saveEffectRegex.test(code) && collections.length > 0) {
  const vars = collections.map((_, i) => `v${i}`).join(", ");
  const loads = collections
    .map((c) => {
      const type = c.isIntegrations ? `Partial<${c.type}>` : c.type;
      return `      loadCollection<${type}>("${c.storageKey}")`;
    })
    .join(",\n");
  const sets = collections
    .map((c, i) => {
      const setter = "set" + c.varName.charAt(0).toUpperCase() + c.varName.slice(1);
      if (c.isIntegrations) {
        return (
          `      if (v${i} && Object.keys(v${i}).length > 0) {\n` +
          `        ${setter}({\n` +
          `          ...defaultIntegrationConfig,\n` +
          `          ...v${i},\n` +
          `          telegram: { ...defaultTelegramConfig, ...(v${i}.telegram || {}) },\n` +
          `        });\n` +
          `      }`
        );
      }
      return `      ${setter}(v${i});`;
    })
    .join("\n");
  const saves = collections
    .map(
      (c) =>
        `  useEffect(() => { if (initialLoadDone.current) saveCollection("${c.storageKey}", ${c.varName}); }, [${c.varName}]);`
    )
    .join("\n");

  const replacement =
    `useEffect(() => {\n` +
    `    async function load() {\n` +
    `      const [${vars}] = await Promise.all([\n` +
    `${loads}\n` +
    `      ]);\n` +
    `${sets}\n` +
    `      const ctrs = await loadCollection("counters");\n` +
    `      if (ctrs?.project) counters.current = ctrs;\n` +
    `      initialLoadDone.current = true;\n` +
    `    }\n` +
    `    load();\n` +
    `  }, []);\n\n` +
    `${saves}`;

  code = code.replace(saveEffectRegex, replacement);
}

// 11. Update nextId to persist counters on each increment
code = code.replace(
  /const nextId = \(prefix: string, key: keyof typeof counters\.current\) => \{[\s\S]*?return id;\s*\};/,
  `const nextId = (prefix: string, key: keyof typeof counters.current) => {
    const id = \`\${prefix}-\${String(counters.current[key]).padStart(3, "0")}\`;
    counters.current[key]++;
    saveCollection("counters", counters.current);
    return id;
  };`
);

fs.writeFileSync(file, code, "utf-8");
console.log("ProjectContext.tsx patched.");
