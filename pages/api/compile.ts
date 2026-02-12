import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = {
  pdfBase64?: string;
  error?: string;
  fallbackTex?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { latex } = req.body;

  if (!latex) {
    return res.status(400).json({ error: "LaTeX source is required." });
  }

  // We use latexonline.cc — a free public LaTeX compiler API
  // It accepts raw .tex content and returns a PDF binary
  const compilerUrl = "https://latexonline.cc/compile";

  try {
    // latexonline.cc accepts a POST with the .tex file as form data
    const formData = new FormData();
    const texBlob = new Blob([latex], { type: "text/plain" });
    formData.append("fileContents[]", texBlob, "resume.tex");

    const response = await fetch(compilerUrl, {
      method: "POST",
      body: formData,
      // 60 second timeout — LaTeX compilation can be slow
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("LaTeX compiler error:", errText);
      // Return fallback: let client download .tex instead
      return res.status(422).json({
        error: `LaTeX compilation failed (HTTP ${response.status}). Download the .tex file and compile on Overleaf.`,
        fallbackTex: latex,
      });
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("pdf")) {
      // Compiler returned an error page instead of a PDF
      const body = await response.text();
      console.error("Unexpected content-type:", contentType, body.slice(0, 500));
      return res.status(422).json({
        error:
          "LaTeX compilation failed — there may be a syntax error in the generated resume. Download the .tex file to review.",
        fallbackTex: latex,
      });
    }

    // Convert the PDF binary to base64 so we can send it as JSON
    const pdfBuffer = await response.arrayBuffer();
    const pdfBase64 = Buffer.from(pdfBuffer).toString("base64");

    return res.status(200).json({ pdfBase64 });
  } catch (error: unknown) {
    console.error("Compile route error:", error);
    const isTimeout =
      error instanceof Error && error.name === "TimeoutError";
    return res.status(500).json({
      error: isTimeout
        ? "Compilation timed out (>60s). Download the .tex file and use Overleaf instead."
        : `Compilation service unavailable. Download the .tex file and compile on Overleaf.`,
      fallbackTex: latex,
    });
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "2mb",
    },
    responseLimit: "10mb", // PDFs can be a few MB
  },
};
