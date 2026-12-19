import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const backend = fileURLToPath(
  new URL("../../packages/backend/", import.meta.url),
);
const production = process.env.VERCEL_ENV === "production";
const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim().replace(/\/$/, "");

function buildWeb() {
  const env = { ...process.env };
  delete env.CONVEX_DEPLOY_KEY;
  execFileSync("pnpm", ["--filter", "web-app", "build"], {
    cwd: root,
    stdio: "inherit",
    env,
  });
}

async function checkQuery(path, args, valid) {
  const response = await fetch(new URL("/api/query", url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, args: [args], format: "convex_encoded_json" }),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || result.status !== "success" || !valid(result.value)) {
    const id =
      result.errorMessage?.match(/\[Request ID: [\da-f]+\]/i)?.[0] ?? "";
    throw new Error(
      `${path} failed ${id}. Check the Convex logs and deploy packages/backend to NEXT_PUBLIC_CONVEX_URL before releasing the web app.`,
    );
  }
}

if (process.argv[2] === "build-web") {
  // Convex supplies the actual target URL before pushing functions.
  if (!url || process.env.CONVEX_TARGET_URL !== url) {
    throw new Error(
      "Convex deploy target differs from NEXT_PUBLIC_CONVEX_URL.",
    );
  }
  buildWeb();
} else if (!production) {
  buildWeb();
} else {
  if (!url) throw new Error("Set NEXT_PUBLIC_CONVEX_URL for production.");
  if (process.env.CONVEX_DEPLOY_KEY) {
    if (!process.env.CONVEX_DEPLOY_KEY.startsWith("prod:")) {
      throw new Error(
        "Use a production Convex deploy key on Vercel production.",
      );
    }
    execFileSync(
      "pnpm",
      [
        "exec",
        "convex",
        "deploy",
        "--cmd",
        "node ../../tools/scripts/vercel-build.mjs build-web",
        "--cmd-url-env-var-name",
        "CONVEX_TARGET_URL",
      ],
      { cwd: backend, stdio: "inherit" },
    );
  }
  // Manually managed deployments must also serve the public queries.
  await Promise.all([
    checkQuery(
      "staff:myAccess",
      {},
      (value) => value?.status === "signedOut" && value.role === null,
    ),
    checkQuery(
      "nutrition:listApprovedInfantPlans",
      { ageBand: "under6m" },
      Array.isArray,
    ),
    checkQuery(
      "cookbook:foods",
      { paginationOpts: { numItems: 1, cursor: null } },
      (value) => Array.isArray(value?.page),
    ),
  ]);
  if (!process.env.CONVEX_DEPLOY_KEY) buildWeb();
}
