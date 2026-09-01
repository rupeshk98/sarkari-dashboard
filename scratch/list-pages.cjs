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
allPages.forEach(file => {
  const relative = path.relative(APP_DIR, file);
  console.log(relative);
});
