import { execSync } from "node:child_process";

/** CLI tests run the compiled output, so always build it once up front. */
export default function setup(): void {
  execSync("npm run build", { stdio: "inherit" });
}
