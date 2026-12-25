import fs from "node:fs";
import path from "node:path";

const serverDir = process.argv[2] || "/CyberChef-server";
const appFile = path.join(serverDir, "src", "app.mjs");

let src = fs.readFileSync(appFile, "utf8");

// 1. Make JSON / URL-encoded body limits configurable via BODY_LIMIT (default 50mb).
const jsonLimitRe = /express\.json\(\s*\{\s*limit\s*:\s*['"][^'"]+['"]\s*\}\s*\)/;
const urlLimitRe = /express\.urlencoded\(\s*\{\s*limit\s*:\s*['"][^'"]+['"]\s*,\s*extended\s*:\s*false\s*\}\s*\)/;

if (jsonLimitRe.test(src)) {
    src = src.replace(jsonLimitRe, "express.json({ limit: process.env.BODY_LIMIT || '50mb' })");
} else if (src.includes("express.json()")) {
    src = src.replace("express.json()", "express.json({ limit: process.env.BODY_LIMIT || '50mb' })");
} else {
    throw new Error(`Could not locate express.json(...) in ${appFile}`);
}

if (urlLimitRe.test(src)) {
    src = src.replace(urlLimitRe, "express.urlencoded({ limit: process.env.BODY_LIMIT || '50mb', extended: false })");
} else if (src.includes("express.urlencoded({ extended: false })")) {
    src = src.replace("express.urlencoded({ extended: false })", "express.urlencoded({ limit: process.env.BODY_LIMIT || '50mb', extended: false })");
}

// 2. Add a lightweight read-only /version route exposing exact pinned versions.
const versionHandler = `
const taServerPkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const taChefPkg = JSON.parse(fs.readFileSync(new URL("../node_modules/cyberchef/package.json", import.meta.url), "utf8"));
app.get("/version", (_req, res) => {
    res.json({
        cyberchef_version: taChefPkg.version || "",
        server_version: taServerPkg.version || "",
        body_limit: process.env.BODY_LIMIT || "50mb",
        managed_by: "trafficanalyzer"
    });
});
`;

if (!src.includes('app.get("/version"')) {
    const anchor = 'app.use("/health", healthRouter);';
    if (!src.includes(anchor)) {
        throw new Error(`Could not locate health route anchor in ${appFile}`);
    }
    src = src.replace(anchor, `${anchor}\n${versionHandler}`);
}

fs.writeFileSync(appFile, src, "utf8");
console.log("Patched", appFile, "successfully.");
