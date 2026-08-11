const selfsigned = require("selfsigned");
const fs = require("fs");
const path = require("path");

const certDir = path.join(__dirname, "..", "certs");
fs.mkdirSync(certDir, { recursive: true });

async function main() {
  const pems = await selfsigned.generate(
    [{ name: "commonName", value: "10.68.135.207" }],
    { days: 825, keySize: 2048, algorithm: "sha256" }
  );
  fs.writeFileSync(path.join(certDir, "key.pem"), pems.private);
  fs.writeFileSync(path.join(certDir, "cert.pem"), pems.cert);
  console.log("Self-signed cert written to server/certs/ (key.pem, cert.pem)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
