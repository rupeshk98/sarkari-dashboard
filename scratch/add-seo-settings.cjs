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

const createPages = allPages.filter(p => p.includes(path.join('create', 'page.tsx')));
const editPages = allPages.filter(p => p.includes(path.join('[slug]', 'edit', 'page.tsx')));

const seoSettingsJsx = `            {/* SEO Settings */}
            <SeoSettings
              metaTitle={metaTitle}
              setMetaTitle={setMetaTitle}
              focusKeyword={focusKeyword}
              setFocusKeyword={setFocusKeyword}
              secondaryKeywords={secondaryKeywords}
              setSecondaryKeywords={setSecondaryKeywords}
              tags={tags}
              setTags={setTags}
              metaDescription={metaDescription}
              setMetaDescription={setMetaDescription}
              schema={schema}
              setSchema={setSchema}
            />`;

console.log(`Found ${createPages.length} create pages and ${editPages.length} edit pages.`);

// Process Create Pages
createPages.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  // Check if SeoSettings is already imported
  if (content.includes('SeoSettings')) {
    console.log(`Skipping (already processed or has SeoSettings): ${file}`);
    return;
  }

  // 1. Add Import
  const importTarget = 'import { PublishWidget } from "@/components/ui/PublishWidget";';
  if (content.includes(importTarget)) {
    content = content.replace(importTarget, `${importTarget}\nimport { SeoSettings } from "@/components/ui/SeoSettings";`);
  } else {
    console.warn(`WARNING: Could not find PublishWidget import in ${file}`);
    // fallback: insert after first "use client";
    content = content.replace('"use client";', '"use client";\nimport { SeoSettings } from "@/components/ui/SeoSettings";');
  }

  // 2. Render SeoSettings
  // Search for the end of the sidebar div:
  //             </div>
  //         </div>
  //       </form>
  const endPattern = '            </div>\r\n        </div>\r\n      </form>';
  const endPatternLF = '            </div>\n        </div>\n      </form>';
  
  if (content.includes(endPattern)) {
    content = content.replace(endPattern, `\n${seoSettingsJsx}\n\n            </div>\r\n        </div>\r\n      </form>`);
    console.log(`Updated create page: ${file}`);
    fs.writeFileSync(file, content, 'utf8');
  } else if (content.includes(endPatternLF)) {
    content = content.replace(endPatternLF, `\n${seoSettingsJsx}\n\n            </div>\n        </div>\n      </form>`);
    console.log(`Updated create page (LF): ${file}`);
    fs.writeFileSync(file, content, 'utf8');
  } else {
    console.error(`ERROR: Could not find end pattern in create page: ${file}`);
  }
});

// Process Edit Pages
editPages.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  // Check if SeoSettings is already imported
  if (content.includes('SeoSettings')) {
    console.log(`Skipping (already processed or has SeoSettings): ${file}`);
    return;
  }

  // 1. Add Import
  const importTarget = 'import { PublishWidget } from "@/components/ui/PublishWidget";';
  if (content.includes(importTarget)) {
    content = content.replace(importTarget, `${importTarget}\nimport { SeoSettings } from "@/components/ui/SeoSettings";`);
  } else {
    console.warn(`WARNING: Could not find PublishWidget import in ${file}`);
    content = content.replace('"use client";', '"use client";\nimport { SeoSettings } from "@/components/ui/SeoSettings";');
  }

  // 2. Render SeoSettings
  const dangerZonePattern = '<Card className="border-border/60 border-red-200">';
  if (content.includes(dangerZonePattern)) {
    content = content.replace(dangerZonePattern, `{/* SEO Settings */}\n            <SeoSettings\n              metaTitle={metaTitle}\n              setMetaTitle={setMetaTitle}\n              focusKeyword={focusKeyword}\n              setFocusKeyword={setFocusKeyword}\n              secondaryKeywords={secondaryKeywords}\n              setSecondaryKeywords={setSecondaryKeywords}\n              tags={tags}\n              setTags={setTags}\n              metaDescription={metaDescription}\n              setMetaDescription={setMetaDescription}\n              schema={schema}\n              setSchema={setSchema}\n            />\n\n            <Card className="border-border/60 border-red-200">`);
    console.log(`Updated edit page: ${file}`);
    fs.writeFileSync(file, content, 'utf8');
  } else {
    console.error(`ERROR: Could not find Danger Zone pattern in edit page: ${file}`);
  }
});

console.log("Done processing all files.");
