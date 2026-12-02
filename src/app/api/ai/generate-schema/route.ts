import { NextResponse } from "next/server";
import { authorizeContentAction } from "@/lib/auth-guard";

export const runtime = "nodejs";

const GEMINI_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.1-pro-preview",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
];

const callGeminiApi = async (apiKey: string, prompt: string): Promise<string> => {
  let lastError: any = null;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        if (response.status === 404 || response.status === 429) {
          continue;
        }
        const errText = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errText}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (rawText) return rawText;
    } catch (err: any) {
      lastError = err;
      if (err?.message?.includes("404") || err?.message?.includes("429") || err?.message?.includes("not found")) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("Failed to generate content with Gemini AI models.");
};

export const POST = async (req: Request) => {
  try {
    const authResult = await authorizeContentAction();
    if (authResult instanceof NextResponse) return authResult;

    const body = await req.json();
    const { title, slug, description, content, state, selectedSchemas, faqs } = body;

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in environment." },
        { status: 400 }
      );
    }

    const effectiveTitle = title || "Government Job Recruitment 2026";
    const effectiveSlug = slug || "job-recruitment-2026";
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || process.env.FRONTEND_URL || "http://localhost:3000";
    const postUrl = `${siteUrl.replace(/\/$/, "")}/post/${effectiveSlug}`;
    const schemasList = Array.isArray(selectedSchemas) && selectedSchemas.length > 0
      ? selectedSchemas
      : ["JobPosting", "Article", "FAQPage", "BreadcrumbList", "Organization"];

    // Process FAQs from props or content
    let parsedFaqsList: Array<{ question: string; answer: string }> = [];
    if (Array.isArray(faqs) && faqs.length > 0) {
      parsedFaqsList = faqs.filter((f) => f && f.question && f.answer);
    } else if (typeof faqs === "string" && faqs.trim()) {
      try {
        const parsed = JSON.parse(faqs);
        if (Array.isArray(parsed)) {
          parsedFaqsList = parsed.filter((f: any) => f && f.question && f.answer);
        }
      } catch {
        // ignore
      }
    }

    let faqsPromptSection = "";
    if (parsedFaqsList.length > 0) {
      faqsPromptSection = `
- Provided FAQ Section Items:
${parsedFaqsList.map((f, i) => `  ${i + 1}. Question: "${f.question}"\n     Answer: "${f.answer}"`).join("\n")}
`;
    }

    const prompt = `
You are an expert SEO specialist and JSON-LD schema engineer for Google Search Console compliance.
Generate 100% Google Search Console compliant structured data (JSON-LD) for the following government job / notification on the portal "Fast Sarkari Alert" (${siteUrl}).

Details:
- Job Title: "${effectiveTitle}"
- Slug / URL: "${postUrl}"
- State / Region Hint: "${state || ""}"
- Description: "${description || ""}"
- Content Details: "${(content || "").slice(0, 2000)}"
${faqsPromptSection}
- Requested Schema Types: ${schemasList.join(", ")}

CRITICAL GOOGLE SEARCH CONSOLE MANDATORY & RECOMMENDED SCHEMA RULES:
1. jobLocation (MUST BE SPECIFIC ACCORDING TO JOB TITLE):
   - Analyze the Job Title ("${effectiveTitle}").
   - If the title indicates a specific state or city (e.g., "UP Police" -> Lucknow, Uttar Pradesh; "BPSC" -> Patna, Bihar; "Rajasthan High Court" -> Jaipur, Rajasthan; "HSSC" -> Panchkula, Haryana; "MPSC" -> Mumbai, Maharashtra; "WBPSC" -> Kolkata, West Bengal; "MPPSC/MPESB" -> Bhopal, Madhya Pradesh), deduce the exact city, state, street address of the recruitment commission/board, and accurate 6-digit Indian Postal PIN code.
   - If the job is Central / All-India (e.g., SSC CGL/CHSL, UPSC, Railway RRB, IBPS Bank, Indian Army/Navy/Air Force), use New Delhi, Delhi, PIN: 110001, Street: "Central Secretariat / Government Recruitment Division, New Delhi".
   - jobLocation MUST be "@type": "Place" with "@type": "PostalAddress" containing ALL 5 fields:
     - "streetAddress" (String)
     - "addressLocality" (String, e.g. "Lucknow", "Patna", "Jaipur", "New Delhi", "Mumbai", etc.)
     - "addressRegion" (String, e.g. "Uttar Pradesh", "Bihar", "Rajasthan", "Delhi", etc.)
     - "postalCode" (String, e.g. "226001", "800001", "302001", "110001", etc.)
     - "addressCountry": "IN"

2. validThrough:
   - Must be a valid ISO 8601 date string (e.g., "2026-10-31T23:59:59+05:30"). If not specified in the content, calculate a future date 90 days from today.

3. baseSalary:
   - Must be "@type": "MonetaryAmount" with "currency": "INR" and "@type": "QuantitativeValue" with "minValue", "maxValue", "unitText": "MONTH" (or single "value" if fixed). Fallback to Level-1/2 matrix (minValue: 19900, maxValue: 63200, unitText: "MONTH").

4. hiringOrganization:
   - "@type": "Organization", "name": exact department name deduced from Title (e.g. "Uttar Pradesh Police Recruitment and Promotion Board", "Bihar Public Service Commission", "Staff Selection Commission", etc.), "sameAs": "${siteUrl}"

5. directApply: true, employmentType: "FULL_TIME"
6. identifier: { "@type": "PropertyValue", "name": "Fast Sarkari Alert", "value": "${effectiveSlug}" }
7. url: "${postUrl}"

8. FAQPage (MUST USE QUESTIONS & ANSWERS FROM FAQ SECTION):
   - If "Provided FAQ Section Items" are listed above or if the "Content Details" contain an FAQ section (e.g. Frequently Asked Questions, Q1, Q2, etc.):
     - You MUST extract and use the exact Questions and Answers from that FAQ section.
     - Each item MUST be mapped into the FAQPage schema as:
       {
         "@type": "Question",
         "name": "<Exact Question from FAQ section>",
         "acceptedAnswer": {
           "@type": "Answer",
           "text": "<Exact Answer from FAQ section>"
         }
       }
   - If no FAQ items or FAQ section are provided in the content, generate 4-6 specific, high-intent FAQs based on this job (e.g., Last date, Age limit, Qualification, Selection process, How to apply).

Output Format Requirement:
Return ONLY clean, valid JSON formatted as a multi-schema graph:
{
  "@context": "https://schema.org",
  "@graph": [
    ...
  ]
}
`;

    const rawResponse = await callGeminiApi(apiKey, prompt);

    // Clean any markdown backticks if present
    let cleaned = rawResponse.trim();
    if (cleaned.startsWith("```json")) {
      cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
    } else if (cleaned.startsWith("```")) {
      cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "").trim();
    }

    // Validate JSON parsing
    const parsed = JSON.parse(cleaned);
    const formatted = JSON.stringify(parsed, null, 2);

    return NextResponse.json({
      success: true,
      schema: formatted,
    });
  } catch (error: any) {
    console.error("[generate-schema API] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate schema with Gemini AI" },
      { status: 500 }
    );
  }
};
