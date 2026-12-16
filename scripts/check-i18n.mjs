import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const i18nRoot = join(root, "i18n");
const locales = ["pt-br", "nl", "ko", "de", "th", "es", "fr", "it", "ja", "ar"];
const expectedFiles = new Set(["en.json", ...locales.map((locale) => `${locale}.json`)]);
const sourceFiles = [];
const errors = [];

function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(path);
    } else if (entry.name === "en.json") {
      sourceFiles.push(path);
    }
  }
}

function placeholders(value) {
  if (typeof value !== "string") return [];
  const tokens = [];
  for (const match of value.matchAll(/\{\{([A-Za-z_][\w.-]*)\}\}|\{([A-Za-z_][\w.-]*)\}/g)) {
    tokens.push(match[1] ? `{{${match[1]}}}` : `{${match[2]}}`);
  }
  for (const match of value.matchAll(/\{([A-Za-z_][\w.-]*)\s*,\s*(plural|select|selectordinal)\s*,/g)) {
    tokens.push(`{${match[1]},${match[2]}}`);
  }
  for (const match of value.matchAll(/%\([^)]+\)[a-zA-Z]|%[sdif]/g)) {
    tokens.push(match[0]);
  }
  return tokens.sort();
}

function compare(source, target, path, locale) {
  if (Array.isArray(source)) {
    if (!Array.isArray(target)) {
      errors.push(`${locale} ${path}: expected array`);
      return;
    }
    if (source.length !== target.length) {
      errors.push(`${locale} ${path}: array length ${target.length}, expected ${source.length}`);
      return;
    }
    source.forEach((value, index) => compare(value, target[index], `${path}[${index}]`, locale));
    return;
  }

  if (source !== null && typeof source === "object") {
    if (target === null || typeof target !== "object" || Array.isArray(target)) {
      errors.push(`${locale} ${path}: expected object`);
      return;
    }
    const sourceKeys = Object.keys(source).sort();
    const targetKeys = Object.keys(target).sort();
    if (JSON.stringify(sourceKeys) !== JSON.stringify(targetKeys)) {
      const missing = sourceKeys.filter((key) => !(key in target));
      const extra = targetKeys.filter((key) => !(key in source));
      errors.push(`${locale} ${path}: missing [${missing.join(", ")}], extra [${extra.join(", ")}]`);
      return;
    }
    for (const key of sourceKeys) {
      compare(source[key], target[key], `${path}.${key}`, locale);
    }
    return;
  }

  if (typeof source !== typeof target) {
    errors.push(`${locale} ${path}: type ${typeof target}, expected ${typeof source}`);
    return;
  }

  if (typeof source === "string") {
    const protectedScalar =
      source === "" ||
      /^\$\.pricing\.(?:groups\[\d+\]\.name|plans\[\d+\]\.group)$/.test(path);
    if (protectedScalar && source !== target) {
      errors.push(
        `${locale} ${path}: protected value ${JSON.stringify(target)}, expected ${JSON.stringify(source)}`,
      );
    }

    const sourcePlaceholders = placeholders(source);
    const targetPlaceholders = placeholders(target);
    if (JSON.stringify(sourcePlaceholders) !== JSON.stringify(targetPlaceholders)) {
      errors.push(
        `${locale} ${path}: placeholders [${targetPlaceholders.join(", ")}], expected [${sourcePlaceholders.join(", ")}]`,
      );
    }
  } else if (source !== target) {
    errors.push(`${locale} ${path}: scalar ${JSON.stringify(target)}, expected ${JSON.stringify(source)}`);
  }
}

function ignoredLingualPaths(value, path = []) {
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => ignoredLingualPaths(child, [...path, index]));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => ignoredLingualPaths(child, [...path, key]));
  }
  // @lingual/i18n-check treats an intentionally empty string as a missing
  // translation. The structural comparison above validates and protects those
  // fields, so exclude them (and non-string configuration values) here.
  return typeof value === "string" && value !== "" ? [] : [path.join(".")];
}

walk(i18nRoot);
sourceFiles.sort();

for (const sourceFile of sourceFiles) {
  const directory = dirname(sourceFile);
  const jsonFiles = readdirSync(directory).filter((name) => name.endsWith(".json"));
  const unexpected = jsonFiles.filter((name) => !expectedFiles.has(name));
  if (unexpected.length) {
    errors.push(`${relative(root, directory)}: unexpected locale files ${unexpected.join(", ")}`);
  }

  const source = JSON.parse(readFileSync(sourceFile, "utf8"));
  for (const locale of locales) {
    const targetFile = join(directory, `${locale}.json`);
    if (!existsSync(targetFile)) {
      errors.push(`${relative(root, targetFile)}: missing file`);
      continue;
    }
    try {
      compare(source, JSON.parse(readFileSync(targetFile, "utf8")), "$", locale);
    } catch (error) {
      errors.push(`${relative(root, targetFile)}: invalid JSON (${error.message})`);
    }
  }
}

if (errors.length) {
  console.error(`Structural checks failed with ${errors.length} error(s):`);
  errors.slice(0, 100).forEach((error) => console.error(`- ${error}`));
  if (errors.length > 100) console.error(`- …and ${errors.length - 100} more`);
  process.exit(1);
}

for (const sourceFile of sourceFiles) {
  const directory = dirname(sourceFile);
  const source = JSON.parse(readFileSync(sourceFile, "utf8"));
  const ignoredScalarKeys = ignoredLingualPaths(source);
  const args = [
    "--source",
    "en",
    "--locales",
    directory,
    "--format",
    "next-intl",
    "--only",
    "invalidKeys",
    "missingKeys",
    "--reporter",
    "summary",
  ];
  if (ignoredScalarKeys.length) {
    args.push("--ignore", ...ignoredScalarKeys);
  }
  const childDirectories = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `**/${entry.name}/**`);
  if (childDirectories.length) {
    // Each source directory is checked separately below. Prevent the checker
    // from recursively re-checking nested locale sets with the parent's ignore
    // list.
    args.push("--exclude", ...childDirectories);
  }
  const result = spawnSync(
    join(root, "node_modules", ".bin", "i18n-check"),
    args,
    { cwd: root, encoding: "utf8" },
  );

  if (result.status !== 0) {
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    console.error(`@lingual/i18n-check failed in ${relative(root, directory)}`);
    process.exit(result.status ?? 1);
  }
}

console.log(
  `Validated ${sourceFiles.length} English sources and ${sourceFiles.length * locales.length} translations: locale files, JSON shape, scalar types, placeholders, missing keys, and invalid keys all pass.`,
);
