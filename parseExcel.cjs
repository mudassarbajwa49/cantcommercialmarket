const xlsx = require('xlsx');

const workbook = xlsx.readFile('commercial_centre_shop_details (1).xlsx');
console.log('Sheets:', workbook.SheetNames);

for (let name of workbook.SheetNames) {
  const sheet = workbook.Sheets[name];
  const data = xlsx.utils.sheet_to_json(sheet);
  console.log(`\n--- ${name} ---`);
  console.log(JSON.stringify(data.slice(0, 3), null, 2));
}
