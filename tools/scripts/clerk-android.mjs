import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const frontend = "clerk.trinityhealthsolution.com.et";
export const packageName = "com.unicef.trinityhealthsolution";
export const callback = "trinityhealth://sso-callback";

export function checkRelease(config, key, gradle) {
  if (
    config.android.package !== packageName ||
    !gradle.includes(`applicationId '${packageName}'`)
  )
    throw new Error(
      "Android package must match the production Clerk registration.",
    );
  if (`${config.scheme}://sso-callback` !== callback)
    throw new Error(
      "Update the Clerk redirect registration before changing the app scheme.",
    );
  // Clerk's publishable key identifies its Frontend API. Never log the input.
  const expected = Buffer.from(frontend + "$").toString("base64url");
  if (key !== "pk_live_" + expected)
    throw new Error("Set the mobile release publishable key for " + frontend);
}

export function hasCredentialLink(links, fingerprint) {
  const clean = (value) => value.replaceAll(":", "").toUpperCase();
  return (
    /^[A-F0-9]{64}$/.test(clean(fingerprint)) &&
    links.some(
      (link) =>
        link.relation?.includes("delegate_permission/common.get_login_creds") &&
        link.target?.namespace === "android_app" &&
        link.target.package_name === packageName &&
        link.target.sha256_cert_fingerprints?.some(
          (value) => clean(value) === clean(fingerprint),
        ),
    )
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const read = (path) =>
    readFileSync(new URL("../../apps/native/" + path, import.meta.url), "utf8");
  checkRelease(
    JSON.parse(read("app.json")).expo,
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    read("android/app/build.gradle"),
  );
  console.log(
    "Production Clerk domain, Android package and Expo scheme match.",
  );
  const fingerprint = process.argv[2];
  if (fingerprint) {
    const response = await fetch(
      "https://" + frontend + "/.well-known/assetlinks.json",
      { redirect: "error", signal: AbortSignal.timeout(15000) },
    );
    if (!response.ok || !hasCredentialLink(await response.json(), fingerprint))
      throw new Error(
        "No matching Android credential association. Check the production Clerk package and signing certificate.",
      );
    console.log("Android credential association verified.");
  }
}
