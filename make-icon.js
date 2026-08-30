const fs = require("fs");
const pngToIco = require("png-to-ico");

const input = "logo.png";
const output = "logo.ico";

pngToIco(input)
  .then((buf) => {
    fs.writeFileSync(output, buf);
    console.log("logo.ico created successfully!");
  })
  .catch((err) => {
    console.error("Icon creation failed:", err);
    process.exit(1);
  });