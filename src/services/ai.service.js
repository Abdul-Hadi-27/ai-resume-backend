const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const puppeteer = require("puppeteer-core");
const { default: zodToJsonSchema } = require("zod-to-json-schema");
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY,
});

// Zod schema for validating AI response
const interviewReportSchema = z.object({
  matchScore: z.number().min(0).max(100),

  technicalQuestions: z.array(
    z.object({
      question: z.string(),
      intention: z.string(),
      answer: z.string(),
    }),
  ),

  behaviourQuestions: z.array(
    z.object({
      question: z.string(),
      intention: z.string(),
      answer: z.string(),
    }),
  ),

  skillGaps: z.array(
    z.object({
      skill: z.string(),
      severity: z.object({
        level: z.enum(["low", "medium", "high"]),
        description: z.string(),
      }),
    }),
  ),

  preparationPlan: z.array(
    z.object({
      day: z.number(),
      focus: z.string(),
      tasks: z.array(z.string()),
    }),
  ),
  title: z.string().describe("Title of the interview report"),
});

// Gemini-compatible JSON Schema
const responseSchema = {
  type: "OBJECT",
  properties: {
    title: {
      type: "STRING",
    },

    matchScore: {
      type: "NUMBER",
    },

    technicalQuestions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          intention: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["question", "intention", "answer"],
      },
    },

    behaviourQuestions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          intention: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["question", "intention", "answer"],
      },
    },

    skillGaps: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          skill: { type: "STRING" },
          severity: {
            type: "OBJECT",
            properties: {
              level: {
                type: "STRING",
                enum: ["low", "medium", "high"],
              },
              description: { type: "STRING" },
            },
            required: ["level", "description"],
          },
        },
        required: ["skill", "severity"],
      },
    },

    preparationPlan: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          day: { type: "INTEGER" },
          focus: { type: "STRING" },
          tasks: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
        },
        required: ["day", "focus", "tasks"],
      },
    },
  },

  required: [
    "title",
    "matchScore",
    "technicalQuestions",
    "behaviourQuestions",
    "skillGaps",
    "preparationPlan",
  ],
};

async function generateInterviewReport({
  resume,
  selfDescription,
  jobDescription,
}) {
  const prompt = `
You are an expert AI interview preparation assistant.

Analyze the candidate's resume, self-description, and job description.

RESUME:
${resume}

SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

Generate an interview preparation report.

STRICT REQUIREMENTS:

1. Generate exactly 5 technical questions.
2. Generate exactly 5 behavioural questions.
3. Identify at least 3 relevant skill gaps.
4. Generate exactly 7 days of preparation.
5. Every technical question MUST be an object with:
   - question
   - intention
   - answer

6. Every behavioural question MUST be an object with:
   - question
   - intention
   - answer

7. Every skill gap MUST be an object with:
   - skill
   - severity

8. Severity MUST be an object containing:
   - level: low, medium, or high
   - description

9. Every preparation day MUST be an object containing:
   - day
   - focus
   - tasks (array of strings)

10. matchScore MUST be a number between 0 and 100.
11. title MUST be a string containing the job title from the job description (for example "Frontend Developer").
12. Use the exact camelCase JSON keys from the response schema.
13. Never return plain strings instead of objects.
14. Do not invent candidate qualifications or experience.
15. Base the questions and skill gaps on the supplied information.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema,
    },
  });

  if (!response.text) {
    throw new Error("AI returned an empty response");
  }

  const parsedResponse = JSON.parse(response.text);

  // Validate AI response before returning it
  const validatedResponse = interviewReportSchema.parse(parsedResponse);

  // console.log("AI GENERATED DATA:", validatedResponse);

  return validatedResponse;
}

async function generatePdfFromHtml(htmlContent) {
  const chromium = (await import("@sparticuz/chromium")).default;

  const browser = await puppeteer.launch({
    args: await puppeteer.defaultArgs({
      args: chromium.args,
      headless: "shell",
    }),
    defaultViewport: chromium.defaultViewport,
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });

  try {
    const page = await browser.newPage();

    await page.setContent(htmlContent, {
      waitUntil: "networkidle0",
    });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        bottom: "20mm",
        left: "15mm",
        right: "15mm",
      },
    });

    return pdfBuffer;
  } finally {
    await browser.close();
  }
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
  const resumePdfSchema = z.object({
    html: z
      .string()
      .describe(
        "HTML content of the resume which will be converted to PDF using puppeteer",
      ),
  });

  const prompt = `
You are an expert AI resume generator.
Generate a professional resume in HTML format based on the following information:
RESUME:
${resume}
Self Description:
${selfDescription}
Job Description:
${jobDescription}
the response should be a JSON object with a single key "html" containing the HTML content of the resume which will be converted to PDF using puppeteer.
The resume should be tailored to the job description and highlight the candidate's skills and experience relevant to the job.
the content of resume should benot sound like its generated by AI, it should be human-like and professional.
You can highlight the content using some colors or different font styles, but it should be professional and not too flashy.
the content should be ATS friendly without losing important information.
The resume should not be so lengthy, it should be concise and to the point, highlighting the most important information. and it should ideally be 1-2 pages long when converted to PDF.
STRICT REQUIREMENTS FOR LINKS:

1. Preserve all existing hyperlinks from the original resume.
2. Do not remove, modify, or omit any existing URLs.
3. If the resume contains GitHub, LinkedIn, portfolio, email, or project links, include them in the generated HTML.
4. Use proper HTML anchor tags:
   <a href="https://example.com">GitHub</a>
5. Email links must use:
   <a href="mailto:example@gmail.com">example@gmail.com</a>
6. Phone links must use:
   <a href="tel:+911234567890">+91 1234567890</a>
7. Never replace hyperlinks with plain text.
8. All links must be clickable in the final PDF.
9. Do not invent any URLs that are not present in the original resume or supplied information.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: zodToJsonSchema(resumePdfSchema),
    },
  });
  const jsonContent = resumePdfSchema.parse(JSON.parse(response.text));
  const pdfBuffer = await generatePdfFromHtml(jsonContent.html);
  return pdfBuffer;
}

module.exports = { generateInterviewReport, generateResumePdf };
