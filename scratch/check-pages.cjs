const fs = require('fs');
const path = require('path');

const APP_DIR = path.join(__dirname, '..', 'src', 'app');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(filePath));
    } else {
      if (file === 'page.tsx') {
        results.push(filePath);
      }
    }
  });
  return results;
}

const allPages = walk(APP_DIR);

console.log("Checking all page.tsx files for metaTitle and SeoSettings...");

allPages.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const hasMetaTitle = content.includes('metaTitle') || content.includes('setMetaTitle');
  const rendersSeo = content.includes('<SeoSettings');

  if (hasMetaTitle && !rendersSeo) {
    console.log(`[MISSING SEO SETTINGS IN UI]: ${file}`);
  } else if (rendersSeo) {
    console.log(`[OK]: ${file}`);
  }
});
