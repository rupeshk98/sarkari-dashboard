import http from "http";

console.log("Sending GET request to http://localhost:3000/api/categories...");

const req = http.get("http://localhost:3000/api/categories", (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
  res.setEncoding("utf8");
  let rawData = "";
  res.on("data", (chunk) => { rawData += chunk; });
  res.on("end", () => {
    console.log("BODY:", rawData);
    process.exit(0);
  });
});

req.on("error", (e) => {
  console.error(`Problem with request: ${e.message}`);
  process.exit(1);
});

// Set a timeout of 5 seconds
req.setTimeout(5000, () => {
  console.error("Request timed out after 5 seconds!");
  req.destroy();
  process.exit(1);
});
