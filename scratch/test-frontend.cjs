const http = require('http');

const urls = [
  'http://localhost:3000/upsc',
  'http://localhost:3000/bank',
  'http://localhost:3000/post/dewewe'
];

async function checkUrl(url) {
  return new Promise((resolve) => {
    http.get(url, (res) => {
      console.log(`URL: ${url} -> Status: ${res.statusCode}`);
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode === 200) {
          const titleMatch = data.match(/<title>([^<]+)<\/title>/);
          if (titleMatch) console.log('  Title:', titleMatch[1]);
        }
        resolve();
      });
    }).on('error', (err) => {
      console.error(`URL: ${url} -> Error: ${err.message}`);
      resolve();
    });
  });
}

async function main() {
  for (const url of urls) {
    await checkUrl(url);
  }
}

main().catch(console.error);
