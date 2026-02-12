import type { NextApiRequest, NextApiResponse } from "next";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type ResponseData = {
  tailoredLatex?: string;
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { baseResume, jobDescription } = req.body;

  if (!baseResume || !jobDescription) {
    return res
      .status(400)
      .json({ error: "Both resume and job description are required." });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error:
        "ANTHROPIC_API_KEY is not configured. Please add it to your environment variables.",
    });
  }

  const systemPrompt = `You are an expert resume writer and LaTeX specialist. Your job is to tailor a candidate's LaTeX resume to better match a specific job description.

Guidelines:
- Keep the EXACT LaTeX structure, formatting commands, and document class intact
- Only modify CONTENT: reorder bullet points, rephrase descriptions, emphasize relevant skills/experiences
- Mirror keywords and phrases from the job description naturally (no keyword stuffing)
- Prioritize the most relevant experiences and skills for this specific role
- Do NOT add fake experience, skills, or qualifications that aren't in the original
- Do NOT change contact information, company names, dates, or job titles
- Ensure the output is valid, compilable LaTeX
- Return ONLY the complete LaTeX code — no explanations, no markdown code blocks, no preamble text`;

  const userMessage = `Here is my base LaTeX resume:

<resume>
${baseResume}
</resume>

Here is the job description I'm applying to:

<job_description>
${jobDescription}
</job_description>

Please tailor my resume to this job description following the guidelines. Return only the complete LaTeX code.`;

  try {
    const message = await client.messages.create({
      model: "claude-opus-4-5-20251101",
      max_tokens: 4096,
      messages: [{ role: "user", content: userMessage }],
      system: systemPrompt,
    });

    const content = message.content[0];
    if (content.type !== "text") {
      return res.status(500).json({ error: "Unexpected response from Claude" });
    }

    // Strip any accidental markdown code fences
    let latex = content.text.trim();
    if (latex.startsWith("```")) {
      latex = latex
        .replace(/^```(?:latex|tex)?\n?/, "")
        .replace(/\n?```$/, "")
        .trim();
    }

    return res.status(200).json({ tailoredLatex: latex });
  } catch (error: unknown) {
    console.error("Claude API error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate resume";
    return res.status(500).json({ error: message });
  }
}

// Increase body size limit for large LaTeX files
export const config = {
  api: {
    bodyParser: {
      sizeLimit: "1mb",
    },
  },
};
