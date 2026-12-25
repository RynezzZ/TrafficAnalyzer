import fs from "node:fs";
import path from "node:path";

const chefPkg = JSON.parse(fs.readFileSync(path.resolve("/CyberChef-server/node_modules/cyberchef/package.json"), "utf8"));
const expected = (process.env.CYBERCHEF_EXPECTED_VERSION || "").trim();

console.log("Installed cyberchef version:", chefPkg.version);
if (expected && chefPkg.version !== expected) {
    throw new Error(`Expected cyberchef@${expected}, got ${chefPkg.version}`);
}

// 1. Verify patched Express app module imports cleanly (checks BODY_LIMIT + /version patch + ESM deps).
const appMod = await import("/CyberChef-server/src/app.mjs");
if (!appMod?.default) {
    throw new Error("Patched src/app.mjs did not export default Express app");
}

// 2. Verify cyberchef bake works with the exact AES Decrypt dialect expected for this version.
const { bake } = await import("/CyberChef-server/node_modules/cyberchef/src/node/index.mjs");
const [maj, min] = chefPkg.version.split(".").map(Number);
const isModern = maj > 11 || (maj === 11 && min >= 1);

const keyOpt = { option: "UTF8", string: "0123456789abcdef" };
const emptyOpt = { option: "Hex", string: "" };
const aesArgs = isModern
    ? [keyOpt, emptyOpt, 16, "ECB", "Hex", "Raw", emptyOpt, emptyOpt, "Off"]
    : [keyOpt, emptyOpt, "ECB", "Hex", "Raw", emptyOpt, emptyOpt];

const dish = await bake("b5e083242ca26c5e8111c259c53ab778", [{ op: "AES Decrypt", args: aesArgs }]);
const out = String(dish.value);
if (out !== "ping") {
    throw new Error(`AES Decrypt smoke test failed: got ${JSON.stringify(out)}, want "ping"`);
}
console.log(`Smoke test PASSED (${isModern ? ">=11.1 9-arg" : "<=11.0 7-arg"} AES Decrypt => "ping").`);
