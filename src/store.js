const fs = require("node:fs");
const path = require("node:path");

const file = path.join(process.cwd(), "data.json");
let data = { categories: [], tickets: {} };

function load() {
  try {
    if (fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error("Could not read data.json:", error);
  }
  if (!Array.isArray(data.categories)) data.categories = [];
  if (!data.tickets || typeof data.tickets !== "object") data.tickets = {};
}
function save() {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
function getData() { return data; }
load();

module.exports = { getData, save };
