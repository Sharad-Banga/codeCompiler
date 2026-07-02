import { useEffect, useRef, useState } from 'react'
import './App.css'
import axios from 'axios';

function formattedCode(code: string){
  // return JSON.stringify(code).slice(1, -1);
  return code;

}


function formattedStdin(stdin: string) {
  const trimmed = stdin.trim();

  if (trimmed === "") {
    return undefined;
  }

  return stdin;
}

const LANGUAGES = [
  { id: "js", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "cpp", label: "C++" },
] as const;

function App() {
  const [language,setLanguage] = useState("js");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ stdout: string, stderr:string, status:string } | null>(null);




  const codeRef = useRef<HTMLTextAreaElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // const resultRef = useRef<HTMLTextAreaElement>(null);

  async function ssubmit(){
    
     if (!codeRef.current || !inputRef.current) return;
    
     setSubmitting(true);
    const formattedCodeAns = formattedCode(codeRef.current.value)
    const formattedStdinAns = formattedStdin(inputRef.current.value)

    await axios.post("http://localhost:3000/submission",{
      language,
      code : formattedCodeAns,
      stdin : formattedStdinAns
    },
    {
      withCredentials: true,
    })
  }



      useEffect(() => {
      if (!submitting) return;

      const interval = setInterval(async () => {
        const r = await axios.get("http://localhost:3000/get-res",{
          withCredentials: true,
        });
        if (
            r.data.status === "completed" ||
            r.data.status === "failed"
        ) {
            setResult(r.data);
            setSubmitting(false);
            return;
        }
        
      }, 1000);

      return () => clearInterval(interval);
    }, [submitting]);

  const statusLabel = submitting ? "Running" : result ? result.status : "Idle";
  const statusStyles = submitting
    ? "bg-green-800 text-secondary-foreground"
    : result?.status === "completed"
    ? "bg-accent text-accent-foreground"
    : result?.status === "failed"
    ? "bg-destructive text-destructive-foreground"
    : "bg-muted text-muted-foreground";

  return (
    <>
      <div className="flex h-screen w-screen flex-col bg-black text-white font-sans">

        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-6 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-800 font-mono text-sm font-bold text-primary-foreground">
              &gt;_
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-none">Code Judge</h1>
              <p className="text-xs text-muted-foreground">Write, run, inspect</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 rounded-md border border-border bg-muted p-1">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => setLanguage(lang.id)}
                  className={`cursor-pointer rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                    language === lang.id
                      ? "bg-amber-700 text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => ssubmit()}
              disabled={submitting}
              className="flex cursor-pointer items-center gap-2 rounded-md bg-blue-950 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 "
            >
              {submitting ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
                  Running
                </>
              ) : (
                <>
                  
                  Run
                </>
              )}
            </button>
          </div>
        </header>

        {/* Main split */}
        <div className="flex flex-1 overflow-hidden">

          {/* Editor pane */}
          <div className="flex w-1/2 flex-col border-r border-border">

            <div className="flex flex-1 flex-col p-4">
              <label className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Code
              </label>
              <textarea
                ref={codeRef}
                spellCheck={false}
                placeholder="Write your code here..."
                className="w-full flex-1 resize-none rounded-md border border-input bg-gray-950 p-4 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
                
              />
            </div>

            <div className="flex h-[30%] flex-col border-t border-border p-4">
              <label className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Input (stdin)
              </label>
              <textarea
                ref={inputRef}
                spellCheck={false}
                placeholder="Optional program input..."
                className="w-full flex-1 resize-none rounded-md border border-input bg-gray-970 p-4 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          {/* Output pane */}
          <div className="flex w-1/2 flex-col bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Output
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyles}`}>
                {statusLabel}
              </span>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {result ? (
                <div className="space-y-4">
                  {result.stdout && (
                    <div>
                      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                        stdout
                      </h3>
                      <pre className="whitespace-pre-wrap rounded-md border border-border bg-muted p-3 font-mono text-sm text-foreground">
                        {result.stdout}
                      </pre>
                    </div>
                  )}

                  {result.stderr && (
                    <div>
                      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-destructive">
                        stderr
                      </h3>
                      <pre className="whitespace-pre-wrap rounded-md border border-destructive/30 bg-destructive/10 p-3 font-mono text-sm text-destructive">
                        {result.stderr}
                      </pre>
                    </div>
                  )}

                  {!result.stdout && !result.stderr && (
                    <p className="text-sm text-muted-foreground">No output produced.</p>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
                  <span className="font-mono text-2xl">{"{ }"}</span>
                  <p className="text-sm">
                    {submitting ? "Waiting for the result…" : "Run your code to see output here."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default App