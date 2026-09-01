import fs from "fs";
import path from "path";

const resources = [
  { name: "jobs", stateVar: "job", stateSet: "setJob" },
  { name: "admit-cards", stateVar: "card", stateSet: "setCard" },
  { name: "results", stateVar: "result", stateSet: "setResult" },
  { name: "syllabus", stateVar: "syllabus", stateSet: "setSyllabus" },
  { name: "answer-keys", stateVar: "answerKey", stateSet: "setAnswerKey" },
  { name: "blogs", stateVar: "blog", stateSet: "setBlog" },
  { name: "admissions", stateVar: "admission", stateSet: "setAdmission" },
  { name: "university-updates", stateVar: "update", stateSet: "setUpdate" },
  { name: "scholarships", stateVar: "scholarship", stateSet: "setScholarship" },
  { name: "yojanas", stateVar: "yojana", stateSet: "setYojana" }
];

const appDir = path.resolve("src/app");

for (const res of resources) {
  // Create Page Path
  const createPath = path.join(appDir, res.name, "create", "page.tsx");
  // Edit Page Path
  const editPath = path.join(appDir, res.name, "[slug]", "edit", "page.tsx");

  // Helper function to patch a file
  const patchFile = (filePath, isEdit) => {
    if (!fs.existsSync(filePath)) {
      console.log(`File not found: ${filePath}`);
      return;
    }

    let content = fs.readFileSync(filePath, "utf-8");

    // 1. Add Import
    if (!content.includes("PublishWidget")) {
      content = content.replace(
        'import { Button } from "@/components/ui/button";',
        'import { Button } from "@/components/ui/button";\nimport { PublishWidget } from "@/components/ui/PublishWidget";'
      );
    }

    // 2. Add State Hooks
    if (!content.includes("isDraft")) {
      const stateHookStr = `  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());\n`;

      // Find first state hook to insert before/after
      content = content.replace(
        "const [isSubmitting, setIsSubmitting] = useState(false);",
        `const [isSubmitting, setIsSubmitting] = useState(false);\n${stateHookStr}`
      );
    }

    // 3. (Edit page only) Set values in useEffect
    if (isEdit && !content.includes("setIsDraft(data.isDraft")) {
      const effectSetters = `\n        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());`;

      // Find set[StateSet](data)
      const stateSetRegex = new RegExp(`(${res.stateSet}\\(data\\);)`, "g");
      content = content.replace(stateSetRegex, `$1${effectSetters}`);
    }

    // 4. Update handleSubmit signature & payload
    // Replace const handleSubmit = async (e: React.FormEvent) => {
    const handleSubRegex = /const\s+handleSubmit\s*=\s*async\s*\(\s*e:\s*React\.FormEvent\s*\)\s*=>\s*\{/g;
    content = content.replace(handleSubRegex, `const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {\n    if (e) e.preventDefault();\n    const targetDraft = draftMode !== undefined ? draftMode : isDraft;\n    if (draftMode !== undefined) setIsDraft(draftMode);`);

    // In PATCH/POST body JSON.stringify, inject fields
    if (!content.includes("isDraft: targetDraft")) {
      const jsonStartRegex = /body:\s*JSON\.stringify\(\{\s*/g;
      content = content.replace(jsonStartRegex, `body: JSON.stringify({\n          isDraft: targetDraft,\n          visibility,\n          publishedAt: publishedAt.toISOString(),\n          `);
    }

    // 5. Hide header "Save/Create" button
    // Let's remove the save button from the top right header.
    // The top right header has:
    // <Button type="button" onClick={handleSubmit} disabled={isSubmitting} ...>
    //   ...
    // </Button>
    // We can replace the save button inside the header flex container.
    // In our files, it's typically:
    // <Button type="button" onClick={handleSubmit} disabled={isSubmitting} className="gap-2 flex-1 sm:flex-initial justify-center">
    // ...
    // </Button>
    const headerSaveBtnRegex = /<Button\s+type="button"\s+onClick=\{handleSubmit\}\s+disabled=\{isSubmitting\}(?:.|\n)*?<\/Button>/g;
    content = content.replace(headerSaveBtnRegex, "");

    // 6. Inject PublishWidget in layout
    if (content.includes('className="space-y-6 col-span-1"')) {
      // It has sidebar. Inject at top of col-span-1
      const sidebarRegex = /(<div\s+className="space-y-6\s+col-span-1"\s*>)/g;
      const widgetInject = `$1\n            <PublishWidget\n              isDraft={isDraft}\n              setIsDraft={setIsDraft}\n              visibility={visibility}\n              setVisibility={setVisibility}\n              publishedAt={publishedAt}\n              setPublishedAt={setPublishedAt}\n              onSaveDraft={() => handleSubmit(undefined, true)}\n              onPublish={() => handleSubmit(undefined, false)}\n              isSubmitting={isSubmitting}\n              isEditMode={${isEdit}}\n            />\n`;
      content = content.replace(sidebarRegex, widgetInject);
    } else {
      // It does not have sidebar. We create one.
      // We look for:
      //     </div> (closes lg:col-span-3)
      //   </div> (closes grid)
      // </form>
      // Let's target:
      //   </div>
      // </div>
      // </form>
      // and replace it with:
      //   </div>
      //   <div className="lg:col-span-1 space-y-6">
      //     <PublishWidget ... />
      //   </div>
      // </div>
      // </form>
      
      const gridEndStr = `          </div>\n        </div>\n      </form>`;
      if (content.includes(gridEndStr)) {
        const widgetInject = `          </div>\n          <div className="lg:col-span-1 space-y-6">\n            <PublishWidget\n              isDraft={isDraft}\n              setIsDraft={setIsDraft}\n              visibility={visibility}\n              setVisibility={setVisibility}\n              publishedAt={publishedAt}\n              setPublishedAt={setPublishedAt}\n              onSaveDraft={() => handleSubmit(undefined, true)}\n              onPublish={() => handleSubmit(undefined, false)}\n              isSubmitting={isSubmitting}\n              isEditMode={${isEdit}}\n            />\n          </div>\n        </div>\n      </form>`;
        content = content.replace(gridEndStr, widgetInject);
      }
    }

    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`Patched ${filePath}`);
  };

  patchFile(createPath, false);
  patchFile(editPath, true);
}

console.log("All pages patched successfully.");
