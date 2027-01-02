const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { pipeline } = require("stream");

const RESTART_DELAY = 2000;
const STOP_TIMEOUT = 20000;
const DOWNLOAD_TIMEOUT = 60000;
const DOWNLOAD_ATTEMPTS = 3;
const MIN_BINARY_SIZE = 100000;

const platformMap = {
  linux: "tct-linux",
  win32: "tct-windows.exe",
  darwin: "tct-macos"
};

const binaryName = platformMap[process.platform] || "tct-linux";
const programPath = path.join(__dirname, binaryName);

const RELEASES = "https://github.com/i-tct/tct/releases";
// TCT's own copy of the releases, asked when GitHub fails. What comes from there needs TCT's signature too.
const COPY = "https://t-ct.org/api/apps/tct/releases";
// Every release from 1.4.0 on has the fingerprints of its programs under TCT's signature.
const SIGNED_LIST = "tct-release.json";
const FIRST_SIGNED = [1, 4, 0];
const RELEASE_KEY = "BBqjulm0rnx1ImfV2j6WReK1WTH/vlJsY77LubhcrNT0JiTcdigeKLaWVB52YCFuw3jtkuWUts2iE3Rscgz/pF0=";
const CONFIG_TEMPLATE_URL = "https://gist.githubusercontent.com/i-tct/1433de6fbe3a14f2178e5429b46c31c0/raw";

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const partPath = `${destPath}.part`;
    const fail = (err) => fs.unlink(partPath, () => reject(err));

    const request = https.get(url, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode)) {
        res.resume();
        return downloadFile(new URL(res.headers.location, url).href, destPath).then(resolve, reject);
      }

      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Download failed: HTTP ${res.statusCode}`));
      }

      const expected = Number(res.headers["content-length"]) || 0;

      pipeline(res, fs.createWriteStream(partPath), (err) => {
        if (err) return fail(err);
        try {
          const size = fs.statSync(partPath).size;
          if (size === 0 || (expected && size !== expected)) {
            return fail(new Error(`Download incomplete: ${size} of ${expected} bytes`));
          }
          fs.renameSync(partPath, destPath);
          resolve();
        } catch (e) {
          fail(e);
        }
      });
    });

    request.setTimeout(DOWNLOAD_TIMEOUT, () => request.destroy(new Error("Download timed out")));
    request.on("error", reject);
  });
}

function isComplete(file) {
  const size = fs.statSync(file).size;
  if (size <= MIN_BINARY_SIZE) return false;

  const header = Buffer.alloc(64);
  const fd = fs.openSync(file, "r");
  try {
    fs.readSync(fd, header, 0, header.length, 0);
  } finally {
    fs.closeSync(fd);
  }
  const isElf64 = header.readUInt32BE(0) === 0x7f454c46 && header[4] === 2;
  if (!isElf64) return true;

  // An ELF file ends with its section table, so a cut-off download ends before it.
  const tableStart = header.readUInt32LE(40) + header.readUInt32LE(44) * 2 ** 32;
  const tableSize = header.readUInt16LE(58) * header.readUInt16LE(60);
  return size >= tableStart + tableSize;
}

function fetchText(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode)) {
        res.resume();
        const to = new URL(res.headers.location, url).href;
        if (redirects === 0) return resolve({ status: res.statusCode, location: to, text: "" });
        return fetchText(to, redirects - 1).then(resolve, reject);
      }
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (piece) => { if (text.length < 262144) text += piece; });
      res.on("end", () => resolve({ status: res.statusCode, text }));
      res.on("error", reject);
    });
    request.setTimeout(DOWNLOAD_TIMEOUT, () => request.destroy(new Error("Download timed out")));
    request.on("error", reject);
  });
}

// GitHub leads "latest" to the newest release's own page.
async function newestVersion() {
  const { location } = await fetchText(`${RELEASES}/latest`, 0);
  const found = /\/tag\/([^/]+)$/.exec(location || "");
  if (!found) throw new Error("GitHub did not say which release is the newest");
  return found[1];
}

function versionParts(version) {
  const parts = version.replace(/^v/, "").split(".").map(Number);
  return parts.length === 3 && parts.every(Number.isInteger) ? parts : null;
}

function isBefore(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

// Throws unless the file is the one TCT signed for this version. `list` is null when the release has none.
function checkSignature(list, version, name, file, publicKey = RELEASE_KEY) {
  const wanted = versionParts(version);
  if (list === null) {
    if (wanted && isBefore(wanted, FIRST_SIGNED)) return;
    throw new Error("The release is not signed by TCT");
  }
  // The key as it stands in TCT, with the header that says what kind it is.
  const header = Buffer.from("3059301306072a8648ce3d020106082a8648ce3d030107034200", "hex");
  const key = crypto.createPublicKey({ key: Buffer.concat([header, Buffer.from(publicKey, "base64")]), format: "der", type: "spki" });
  const { data, sig } = JSON.parse(list);
  if (!crypto.verify("sha256", Buffer.from(`tct-bot-release\n${data}`), key, Buffer.from(sig, "base64"))) {
    throw new Error("The release's signature is not TCT's");
  }
  const listing = JSON.parse(data);
  if (String(versionParts(listing.version)) !== String(wanted)) throw new Error("The signature is another version's");
  const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (!listing.files[name] || listing.files[name].sha256 !== hash) throw new Error("The program is not the one TCT signed");
}

// Where the newest release is: at GitHub, or in the copy, which has its signed list.
async function atGitHub() {
  const version = await newestVersion();
  return { version, folder: `${RELEASES}/download/${version}` };
}

async function inCopy() {
  const { status, text } = await fetchText(`${COPY}/latest/${SIGNED_LIST}`);
  if (status !== 200) throw new Error(`HTTP ${status}`);
  const { version } = JSON.parse(JSON.parse(text).data);
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("No version there");
  return { version, folder: `${COPY}/${version}` };
}

async function fetchProgram(place = atGitHub) {
  const { version, folder } = await place();
  console.log(`Downloading TCT ${version}...`);
  const list = await fetchText(`${folder}/${SIGNED_LIST}`);
  if (list.status !== 200 && list.status !== 404) throw new Error(`Download failed: HTTP ${list.status}`);
  const waiting = `${programPath}.new`;
  await downloadFile(`${folder}/${binaryName}`, waiting);
  try {
    checkSignature(list.status === 200 ? list.text : null, version, binaryName, waiting);
    fs.renameSync(waiting, programPath);
  } catch (err) {
    fs.unlinkSync(waiting);
    throw err;
  }
}

async function downloadBinary() {
  if (fs.existsSync(programPath)) {
    if (isComplete(programPath)) return;
    console.log("Binary is incomplete. Downloading it again...");
  }

  for (let attempt = 1; ; attempt++) {
    try {
      await fetchProgram().catch((err) => fetchProgram(inCopy).catch(() => { throw err; }));
      console.log("Binary downloaded successfully.");
      return;
    } catch (err) {
      if (attempt === DOWNLOAD_ATTEMPTS) throw err;
      console.error(`${err.message}. Trying again in ${attempt * 5}s...`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }
}

async function generateConfig() {
  const candidates = ["TCTfile", "tctfile", "tctfile.yml", "config.yml"];
  let configFile = "tctfile"; 
  let content = "";
  let found = false;

  for (const c of candidates) {
    if (fs.existsSync(c)) {
      configFile = c;
      content = fs.readFileSync(c, "utf8");
      console.log(`Detected existing config file: ${configFile}`);
      found = true;
      break;
    }
  }

  if (!found) {
    console.log(" No config file found. Downloading default template...");
    try {
      await downloadFile(CONFIG_TEMPLATE_URL, configFile);
      content = fs.readFileSync(configFile, "utf8");
      console.log(" Default config template downloaded.");
    } catch (err) {
      console.error(" Failed to download config template:", err);
    }
  }

  let lines = content ? content.split("\n") : [];

  // Without SESSION_ID in the environment, the bots are the ones the user wrote in the file.
  if (process.env.SESSION_ID || !found) {
    const legacyKeys = ["SESSION_ID", "PREFIX", "TIMEZONE", "OPENWEATHER_API_KEY", "MISTRAL_API_KEY"];
    lines = lines.filter(line => !legacyKeys.some(k => new RegExp(`^${k}\\s*:`, "i").test(line)));

    const botsIndex = lines.findIndex(line => /^BOTS\s*:/i.test(line));
    if (botsIndex !== -1) {
      let endIndex = botsIndex + 1;
      while (endIndex < lines.length && (lines[endIndex].trim() === "" || lines[endIndex].startsWith(" ") || lines[endIndex].startsWith("-"))) {
        endIndex++;
      }
      lines.splice(botsIndex, endIndex - botsIndex);
    }
  }

  if (process.env.SESSION_ID) {
    lines.push("");
    lines.push("BOTS:");
    const sessions = process.env.SESSION_ID.split(",");
    
    for (const s of sessions) {
      const trimmed = s.trim();
      if (trimmed) {
        // Core ID
        lines.push(`  - SESSION_ID: "${trimmed}"`);
        
        if (process.env.PREFIX) lines.push(`    PREFIX: "${process.env.PREFIX}"`);
        if (process.env.TIMEZONE) lines.push(`    TIMEZONE: "${process.env.TIMEZONE}"`);
        if (process.env.OPENWEATHER_API_KEY) lines.push(`    OPENWEATHER_API_KEY: "${process.env.OPENWEATHER_API_KEY}"`);
        if (process.env.MISTRAL_API_KEY) lines.push(`    MISTRAL_API_KEY: "${process.env.MISTRAL_API_KEY}"`);
      }
    }
  }

  const forceOverrideEnvVars = (key, value) => {
    if (value === undefined || value === null || value === "") return;

    const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const newLine = `${key}: "${escaped}"`;
    const regex = new RegExp(`^${key}\\s*:`, "i");
    let keyFound = false;

    for (let i = 0; i < lines.length; i++) {
      if (regex.test(lines[i])) {
        lines[i] = newLine; 
        keyFound = true;
        break;
      }
    }

    if (!keyFound) {
      lines.push(newLine); 
    }
  };

  forceOverrideEnvVars("POSTGRES_URL", process.env.POSTGRES_URL);
  forceOverrideEnvVars("POSTGRES_SYNC_INTERVAL", process.env.POSTGRES_SYNC_INTERVAL);

  const dynamicPort = process.env.PORT || process.env.server_port || process.env.SERVER_PORT;
  if (dynamicPort) {
    forceOverrideEnvVars("SERVER_PORT", dynamicPort);
  }

  const updated = lines.join("\n");
  if (updated !== content) fs.writeFileSync(configFile, updated);
}

let child = null;
let stopping = false;

async function start() {
  try {
    if (process.platform !== "win32") {
      fs.chmodSync(programPath, 0o755);
    }
  } catch {}

  await generateConfig();
  if (stopping) return process.exit(0);

  console.log("Starting TCT...");

  child = spawn(programPath, [], {
    stdio: "inherit",
    env: process.env 
  });

  child.on("close", (code) => {
    console.log(`Process exited with code ${code}`);
    restart();
  });

  child.on("error", (err) => {
    console.error("Failed to start:", err);
    restart();
  });
}

function restart() {
  child = null;
  if (stopping) return process.exit(0);
  console.log(`Restarting in ${RESTART_DELAY / 1000}s...\n`);
  setTimeout(start, RESTART_DELAY);
}

async function main() {
  try {
    await downloadBinary();
    start();
  } catch (err) {
    console.error("Startup failed:", err);
    process.exit(1);
  }
}

function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log("\nShutting down...");
  if (!child) return process.exit(0);
  child.kill("SIGTERM");
  setTimeout(() => {
    if (child) child.kill("SIGKILL");
    process.exit(0);
  }, STOP_TIMEOUT);
}

if (require.main === module) {
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  main();
} else {
  module.exports = { checkSignature, newestVersion, fetchText };
}
