const xlsx = require('xlsx');
const fs = require('fs');

const workbook = xlsx.readFile('commercial_centre_shop_details (1).xlsx');
const sheet = workbook.Sheets['Shop Inventory'];
const data = xlsx.utils.sheet_to_json(sheet);

fs.mkdirSync('./src/data', { recursive: true });
fs.writeFileSync('./src/data/shops_inventory.json', JSON.stringify(data, null, 2));

console.log(`Saved ${data.length} shops to src/data/shops_inventory.json`);
