import fs from "fs";
import path from "path";

const resources = [
  { name: "jobs", stateVar: "job", stateSet: "setJob", apiEndpoint: "/api/jobs" },
  { name: "admit-cards", stateVar: "card", stateSet: "setCard", apiEndpoint: "/api/admit-cards" },
  { name: "results", stateVar: "result", stateSet: "setResult", apiEndpoint: "/api/results" },
  { name: "syllabus", stateVar: "syllabus", stateSet: "setSyllabus", apiEndpoint: "/api/syllabus" },
  { name: "answer-keys", stateVar: "answerKey", stateSet: "setAnswerKey", apiEndpoint: "/api/answer-keys" },
  { name: "blogs", stateVar: "blog", stateSet: "setBlog", apiEndpoint: "/api/blogs" },
  { name: "admissions", stateVar: "admission", stateSet: "setAdmission", apiEndpoint: "/api/admissions" },
  { name: "university-updates", stateVar: "update", stateSet: "setUpdate", apiEndpoint: "/api/university-updates" },
  { name: "scholarships", stateVar: "scholarship", stateSet: "setScholarship", apiEndpoint: "/api/scholarships" },
  { name: "yojanas", stateVar: "yojana", stateSet: "setYojana", apiEndpoint: "/api/yojanas" }
];

const appDir = path.resolve("src/app");

// 1. Delete route loaders
const loaders = [
  "loading.tsx",
  "admit-cards/loading.tsx",
  "blogs/loading.tsx",
  "jobs/loading.tsx",
  "results/loading.tsx"
];

for (const loader of loaders) {
  const loaderPath = path.join(appDir, loader);
  if (fs.existsSync(loaderPath)) {
    fs.unlinkSync(loaderPath);
    console.log(`Deleted loader: ${loaderPath}`);
  }
}

// 2. Remove Suspense wrappers from the 8 route pages
const routePages = [
  { file: "page.tsx", pageName: "Dashboard" },
  { file: "admissions/page.tsx", pageName: "Admissions" },
  { file: "admit-cards/page.tsx", pageName: "AdmitCards" },
  { file: "blogs/page.tsx", pageName: "Blogs" },
  { file: "jobs/page.tsx", pageName: "Jobs" },
  { file: "scholarships/page.tsx", pageName: "Scholarships" },
  { file: "university-updates/page.tsx", pageName: "UniversityUpdates" },
  { file: "yojanas/page.tsx", pageName: "Yojanas" }
];

for (const p of routePages) {
  const pagePath = path.join(appDir, p.file);
  if (fs.existsSync(pagePath)) {
    const isHome = p.file === "page.tsx";
    const componentName = isHome ? "Home" : `${p.pageName}Page`;
    const newContent = `import ${p.pageName} from "@/pages/${p.pageName}";

const ${componentName} = () => {
  return <${p.pageName} />;
};

export default ${componentName};
`;
    fs.writeFileSync(pagePath, newContent, "utf-8");
    console.log(`Updated page: ${pagePath}`);
  }
}

// 3. Patch Edit and Create pages
for (const res of resources) {
  const createPath = path.join(appDir, res.name, "create", "page.tsx");
  const editPath = path.join(appDir, res.name, "[slug]", "edit", "page.tsx");

  const patchFile = (filePath, isEdit) => {
    if (!fs.existsSync(filePath)) {
      console.log(`File not found: ${filePath}`);
      return;
    }

    let content = fs.readFileSync(filePath, "utf-8");

    // A. Add Import
    if (!content.includes("PublishWidget")) {
      content = content.replace(
        'import { Button } from "@/components/ui/button";',
        'import { Button } from "@/components/ui/button";\nimport { PublishWidget } from "@/components/ui/PublishWidget";'
      );
    }

    // B. Add State Hooks
    if (!content.includes("isDraft")) {
      const stateHookStr = `  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());\n`;

      content = content.replace(
        "const [isSubmitting, setIsSubmitting] = useState(false);",
        `const [isSubmitting, setIsSubmitting] = useState(false);\n${stateHookStr}`
      );
    }

    // C. (Edit page only) Set values in useEffect
    if (isEdit && !content.includes("setIsDraft(data.isDraft")) {
      const effectSetters = `\n        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());`;

      const stateSetRegex = new RegExp(`(${res.stateSet}\\(data\\);)`, "g");
      content = content.replace(stateSetRegex, `$1${effectSetters}`);
    }

    // D. Update handleSubmit signature
    const handleSubRegex = /const\s+handleSubmit\s*=\s*async\s*\(\s*e:\s*React\.FormEvent\s*\)\s*=>\s*\{/g;
    content = content.replace(handleSubRegex, `const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {\n    if (e) e.preventDefault();\n    const targetDraft = draftMode !== undefined ? draftMode : isDraft;\n    if (draftMode !== undefined) setIsDraft(draftMode);`);

    // E. Target the correct fetch call for resource save and inject publish fields in JSON payload
    // We locate the fetch("/api/[resource]" ... body: JSON.stringify({
    // We use a regex matching fetch(res.apiEndpoint) followed by body: JSON.stringify({
    const fetchPayloadPattern = new RegExp(`(fetch\\(\\s*["'\`]${res.apiEndpoint}["'\`](?:.|\\n)*?body:\\s*JSON\\.stringify\\(\\{\\s*)`, "g");
    content = content.replace(fetchPayloadPattern, `$1\n          isDraft: targetDraft,\n          visibility,\n          publishedAt: publishedAt.toISOString(),\n          `);

    // F. Remove header save button
    const headerSaveBtnRegex = /<Button\s+type="button"\s+onClick=\{handleSubmit\}\s+disabled=\{isSubmitting\}(?:.|\n)*?<\/Button>/g;
    content = content.replace(headerSaveBtnRegex, "");

    // G. Inject PublishWidget in layout
    if (content.includes('className="space-y-6 col-span-1"')) {
      const sidebarRegex = /(<div\s+className="space-y-6\s+col-span-1"\s*>)/g;
      const widgetInject = `$1\n            <PublishWidget\n              isDraft={isDraft}\n              setIsDraft={setIsDraft}\n              visibility={visibility}\n              setVisibility={setVisibility}\n              publishedAt={publishedAt}\n              setPublishedAt={setPublishedAt}\n              onSaveDraft={() => handleSubmit(undefined, true)}\n              onPublish={() => handleSubmit(undefined, false)}\n              isSubmitting={isSubmitting}\n              isEditMode={${isEdit}}\n            />\n`;
      content = content.replace(sidebarRegex, widgetInject);
    } else {
      const gridEndStr = `          </div>\n        </div>\n      </form>`;
      if (content.includes(gridEndStr)) {
        const widgetInject = `          </div>\n          <div className="lg:col-span-1 space-y-6">\n            <PublishWidget\n              isDraft={isDraft}\n              setIsDraft={setIsDraft}\n              visibility={visibility}\n              setVisibility={setVisibility}\n              publishedAt={publishedAt}\n              setPublishedAt={setPublishedAt}\n              onSaveDraft={() => handleSubmit(undefined, true)}\n              onPublish={() => handleSubmit(undefined, false)}\n              isSubmitting={isSubmitting}\n              isEditMode={${isEdit}}\n            />\n          </div>\n        </div>\n      </form>`;
        content = content.replace(gridEndStr, widgetInject);
      }
    }

    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`Patched page: ${filePath}`);
  };

  patchFile(createPath, false);
  patchFile(editPath, true);
}

console.log("All modifications completed successfully!");
