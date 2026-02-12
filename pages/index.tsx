import { useState, useCallback, useEffect, useRef } from "react";
import Head from "next/head";
import styles from "../styles/Home.module.css";

type AppState = "idle" | "tailoring" | "compiling" | "success" | "error";

const STORAGE_KEY = "resumeforge_base_resume";

export default function Home() {
  const [baseResume, setBaseResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [tailoredLatex, setTailoredLatex] = useState("");
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [activeTab, setActiveTab] = useState<"input" | "output">("input");
  const [resumeSaved, setResumeSaved] = useState(false);
  const [copyLabel, setCopyLabel] = useState("Copy LaTeX");
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved resume from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setBaseResume(saved);
        setResumeSaved(true);
      }
    } catch {
      // localStorage not available (SSR or private browsing)
    }
  }, []);

  // Auto-save resume to localStorage with 800ms debounce
  useEffect(() => {
    if (!baseResume) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, baseResume);
        setResumeSaved(true);
      } catch {
        // ignore storage errors
      }
    }, 800);
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [baseResume]);

  const handleClearSaved = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setBaseResume("");
    setResumeSaved(false);
  };

  // Main flow: tailor with Claude, then compile to PDF
  const handleTailor = async () => {
    if (!baseResume.trim() || !jobDescription.trim()) {
      setErrorMsg("Please fill in both your resume and the job description.");
      setAppState("error");
      return;
    }

    setAppState("tailoring");
    setErrorMsg("");
    setPdfBase64(null);
    setTailoredLatex("");

    // Step 1 — Tailor with Claude
    let latex = "";
    try {
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseResume, jobDescription }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Tailoring failed");
      latex = data.tailoredLatex;
      setTailoredLatex(latex);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Tailoring failed");
      setAppState("error");
      return;
    }

    // Step 2 — Compile to PDF (non-fatal if it fails)
    setAppState("compiling");
    try {
      const compileRes = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latex }),
      });
      const compileData = await compileRes.json();

      if (compileData.pdfBase64) {
        setPdfBase64(compileData.pdfBase64);
      } else {
        setErrorMsg(
          compileData.error ||
            "PDF compilation failed — you can still download the .tex file."
        );
      }
    } catch {
      setErrorMsg(
        "PDF compiler unreachable — you can still download the .tex file and compile on Overleaf."
      );
    }

    setAppState("success");
    setActiveTab("output");
  };

  // Download PDF
  const handleDownloadPdf = useCallback(() => {
    if (!pdfBase64) return;
    const byteChars = atob(pdfBase64);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tailored_resume.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [pdfBase64]);

  // Download .tex
  const handleDownloadTex = useCallback(() => {
    const blob = new Blob([tailoredLatex], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tailored_resume.tex";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [tailoredLatex]);

  // Copy LaTeX source
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(tailoredLatex).then(() => {
      setCopyLabel("Copied!");
      setTimeout(() => setCopyLabel("Copy LaTeX"), 2000);
    });
  }, [tailoredLatex]);

  // Upload .tex file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setBaseResume(ev.target?.result as string);
    reader.readAsText(file);
  };

  const isLoading = appState === "tailoring" || appState === "compiling";

  return (
    <>
      <Head>
        <title>ResumeForge — AI LaTeX Resume Tailor</title>
        <meta name="description" content="Paste a JD, get a tailored LaTeX resume as PDF." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </Head>

      <div className={styles.page}>
        <div className={styles.bgGrid} aria-hidden="true" />

        {/* Header */}
        <header className={styles.header}>
          <div className={styles.logo}>
            <span className={styles.logoMark}>RF</span>
            <span className={styles.logoText}>ResumeForge</span>
          </div>
          <p className={styles.tagline}>
            Paste a JD → Claude tailors your LaTeX resume → download as PDF.
          </p>
        </header>

        <main className={styles.main}>
          {/* Tabs */}
          <div className={styles.tabs}>
            <button
              className={`${styles.tab} ${activeTab === "input" ? styles.tabActive : ""}`}
              onClick={() => setActiveTab("input")}
            >
              <span className={styles.tabNum}>01</span> Input
            </button>
            <div className={styles.tabDivider} />
            <button
              className={`${styles.tab} ${activeTab === "output" ? styles.tabActive : ""} ${!tailoredLatex ? styles.tabDisabled : ""}`}
              onClick={() => tailoredLatex && setActiveTab("output")}
              disabled={!tailoredLatex}
            >
              <span className={styles.tabNum}>02</span> Output
              {tailoredLatex && pdfBase64 && (
                <span className={styles.tabBadge}>PDF ready</span>
              )}
            </button>
          </div>

          {/* Input Panel */}
          {activeTab === "input" && (
            <div className={styles.panel}>
              <div className={styles.inputGrid}>
                {/* Resume */}
                <div className={styles.inputBlock}>
                  <div className={styles.inputHeader}>
                    <label className={styles.inputLabel}>Your LaTeX Resume</label>
                    <div className={styles.inputHeaderRight}>
                      {resumeSaved && (
                        <span className={styles.savedBadge}>
                          <span className={styles.savedDot} />
                          Saved in browser
                          <button
                            className={styles.clearBtn}
                            onClick={handleClearSaved}
                            title="Clear saved resume"
                          >
                            ✕
                          </button>
                        </span>
                      )}
                      <label className={styles.uploadBtn}>
                        <input
                          type="file"
                          accept=".tex,.txt"
                          onChange={handleFileUpload}
                          style={{ display: "none" }}
                        />
                        ↑ Upload .tex
                      </label>
                    </div>
                  </div>
                  <textarea
                    className={styles.textarea}
                    placeholder={
                      "\\documentclass{resume}\n\\begin{document}\n  % Paste your LaTeX resume here.\n  % It auto-saves in your browser — you only need to paste it once!\n\\end{document}"
                    }
                    value={baseResume}
                    onChange={(e) => {
                      setBaseResume(e.target.value);
                      setResumeSaved(false);
                    }}
                    spellCheck={false}
                  />
                  <div className={styles.charCount}>
                    {baseResume.length.toLocaleString()} chars ·{" "}
                    {resumeSaved ? "auto-saved ✓" : "saving..."}
                  </div>
                </div>

                {/* JD */}
                <div className={styles.inputBlock}>
                  <div className={styles.inputHeader}>
                    <label className={styles.inputLabel}>Job Description</label>
                    <span className={styles.inputHint}>More detail = better tailoring</span>
                  </div>
                  <textarea
                    className={styles.textarea}
                    placeholder={
                      "Paste the full job description here...\n\nFor best results include:\n• Role title & company\n• Key responsibilities\n• Required skills\n• Preferred / nice-to-haves"
                    }
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    spellCheck={false}
                  />
                  <div className={styles.charCount}>
                    {jobDescription.length.toLocaleString()} chars
                  </div>
                </div>
              </div>

              {/* Error */}
              {appState === "error" && (
                <div className={styles.errorBanner}>
                  <span className={styles.errorIcon}>⚠</span>
                  {errorMsg}
                </div>
              )}

              {/* Progress bar */}
              {isLoading && (
                <div className={styles.progressWrap}>
                  <div className={styles.progressBar}>
                    <div
                      className={`${styles.progressFill} ${
                        appState === "compiling" ? styles.progressFillCompile : ""
                      }`}
                    />
                  </div>
                  <div className={styles.progressSteps}>
                    <span className={appState === "tailoring" ? styles.stepActive : styles.stepDone}>
                      {appState === "tailoring" ? "●" : "✓"} Tailoring with Claude
                    </span>
                    <span className={styles.stepArrow}>→</span>
                    <span
                      className={
                        appState === "compiling"
                          ? styles.stepActive
                          : appState === "tailoring"
                          ? styles.stepPending
                          : styles.stepDone
                      }
                    >
                      {appState === "compiling" ? "●" : "○"} Compiling PDF
                    </span>
                  </div>
                </div>
              )}

              {/* Button */}
              <div className={styles.actionRow}>
                <button
                  className={`${styles.generateBtn} ${isLoading ? styles.generateBtnLoading : ""}`}
                  onClick={handleTailor}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className={styles.spinner} />
                      {appState === "tailoring" ? "Tailoring with Claude..." : "Compiling to PDF..."}
                    </>
                  ) : (
                    "Tailor & Download PDF →"
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Output Panel */}
          {activeTab === "output" && tailoredLatex && (
            <div className={styles.panel}>
              <div className={styles.outputHeader}>
                <div className={styles.statusRow}>
                  <div className={styles.successBadge}>
                    <span className={styles.successDot} />
                    Resume tailored
                  </div>
                  {pdfBase64 ? (
                    <div className={styles.pdfBadge}>
                      <span className={styles.pdfIcon}>PDF</span>
                      Compiled successfully
                    </div>
                  ) : (
                    <div className={styles.warnBadge}>⚠ PDF unavailable</div>
                  )}
                </div>

                <div className={styles.outputActions}>
                  <button className={styles.actionBtn} onClick={handleCopy}>
                    {copyLabel}
                  </button>
                  <button className={styles.actionBtn} onClick={handleDownloadTex}>
                    ↓ .tex file
                  </button>
                  {pdfBase64 && (
                    <button
                      className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
                      onClick={handleDownloadPdf}
                    >
                      ↓ Download PDF
                    </button>
                  )}
                </div>
              </div>

              {/* Non-fatal compile error */}
              {appState === "success" && errorMsg && !pdfBase64 && (
                <div className={styles.warnBanner}>
                  <span>ℹ</span> {errorMsg}
                </div>
              )}

              {/* PDF inline preview */}
              {pdfBase64 && (
                <div className={styles.pdfPreview}>
                  <div className={styles.pdfPreviewLabel}>Preview</div>
                  <iframe
                    src={`data:application/pdf;base64,${pdfBase64}#toolbar=0`}
                    className={styles.pdfFrame}
                    title="Tailored Resume PDF Preview"
                  />
                </div>
              )}

              {/* LaTeX source (collapsed by default) */}
              <details className={styles.texDetails}>
                <summary className={styles.texSummary}>View LaTeX source</summary>
                <div className={styles.outputCode}>
                  <pre>
                    <code>{tailoredLatex}</code>
                  </pre>
                </div>
              </details>

              <div className={styles.bottomRow}>
                <button className={styles.backBtn} onClick={() => setActiveTab("input")}>
                  ← Try another JD
                </button>
                {!pdfBase64 && (
                  <a
                    href="https://www.overleaf.com/project"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.overleafLink}
                  >
                    Compile on Overleaf →
                  </a>
                )}
              </div>
            </div>
          )}
        </main>

        <footer className={styles.footer}>
          <p>
            Powered by{" "}
            <a href="https://anthropic.com" target="_blank" rel="noopener noreferrer">
              Claude AI
            </a>{" "}
            · Resume saved in your browser · PDF via{" "}
            <a href="https://latexonline.cc" target="_blank" rel="noopener noreferrer">
              LaTeXOnline
            </a>{" "}
            · Deploy free on Vercel
          </p>
        </footer>
      </div>
    </>
  );
}
