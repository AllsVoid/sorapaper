import { readFileSync } from "node:fs";

const usage = `SoraPaper
  pnpm run cli <command> [options]
  npm run cli -- <command> [options]

  new          Create a post, moment, photo, project, shelf item or friend link
  doctor       Check content, routes and assets (--json for automation)
  upgrade      Compare site and template (--apply to write safe changes)
  --version    Show the local theme version

Run a command with --help for details.
Other site scripts: dev, check, test, build, preview.
Use pnpm run <script> or npm run <script>.
PowerShell: use npm.cmd run cli -- <command> [options].`;

// pnpm forwards the npm-style argument separator to the script.
const [command, ...args] = process.argv.slice(process.argv[2] === "--" ? 3 : 2);
try {
  switch (command) {
    case undefined:
    case "-h":
    case "--help":
      console.log(usage);
      break;
    case "-v":
    case "--version":
      console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
      break;
    case "new":
      (await import("./new.ts")).runNew(args);
      break;
    case "doctor":
      await (await import("./doctor.ts")).runDoctor(args);
      break;
    case "upgrade":
    case "upgrade:theme": {
      const { code, output } = (await import("./upgrade.ts")).upgrade(args);
      console.log(output);
      process.exitCode = code;
      break;
    }
    default:
      throw new Error("Unknown command: " + command + "\n" + usage);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
