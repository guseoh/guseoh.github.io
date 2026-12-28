// Checks and builds a commit the way `validate` does, before Developer Publishing
// Studio (studio.config.json) pushes it. Arguments: repository paths of the files
// being published. Exits with a non-zero code when they must not be published.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { scripts } = JSON.parse(readFileSync(path.join(rootDir, "package.json"), "utf8"));
const temporary = mkdtempSync(path.join(tmpdir(), "studio-verify-"));

try {
  const changed = path.join(temporary, "changed-files.txt");
  writeFileSync(changed, process.argv.slice(2).filter((file) => file.startsWith("src/content/blog/")).join("\n") + "\n");

  // The same PATH `npm run` sets up. npm itself may be missing when Studio is
  // started from a shortcut. Windows spells the variable "Path".
  const { PATH, Path, ...rest } = process.env;
  const env = {
    ...rest,
    PATH: [path.join(rootDir, "node_modules", ".bin"), path.dirname(process.execPath), PATH ?? Path].join(path.delimiter),
    CONTENT_CHECK_CHANGED_FILES_FILE: changed,
    IMAGE_AUDIT_STRICT: "1"
  };
  for (const name of ["content:check", "build"]) {
    const { status } = spawnSync(scripts[name], { cwd: rootDir, env, shell: true, stdio: ["ignore", "inherit", "inherit"] });
    if (status !== 0) {
      console.error(`[studio-verify] ${name} failed`);
      process.exitCode = 1;
      break;
    }
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
