import { type ChangeEvent, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader, Panel, StatusPill } from "../components/ui/CommandPrimitives";
import { useProjectDataViewModel } from "../viewmodels/projectData.viewmodel";
import { ipcService } from "../services/ipc.service";

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function ProjectFilePage(): JSX.Element {
  const navigate = useNavigate();
  const params = useParams();
  const projectId = params.projectId ?? "project_default";
  const filePath = params["*"] ?? "";

  const { currentFile, currentFileContent, loading, saving, error, openFile, saveFile, saveFileNativeAs, setCurrentFileContent } =
    useProjectDataViewModel();

  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [historyVisible, setHistoryVisible] = useState(true);

  useEffect(() => {
    if (filePath) void openFile(projectId, filePath);
  }, [filePath, openFile, projectId]);

  useEffect(() => {
    if (currentFile) void ipcService.setWindowTitle(`${currentFile.name} — Project Data System`);
  }, [currentFile]);

  const isPdf      = currentFile?.extension === ".pdf";
  const isMarkdown = currentFile?.extension === ".md";
  const isJson     = currentFile?.extension === ".json";
  const isTextEditable = currentFile?.encoding === "utf8" && !isPdf;
  const pdfSource  = currentFile && isPdf ? `data:application/pdf;base64,${currentFile.content}` : "";

  const lineCount = useMemo(() => currentFileContent.split("\n").length, [currentFileContent]);
  const charCount = useMemo(() => currentFileContent.length, [currentFileContent]);

  const jsonError = useMemo(() => {
    if (!isJson || !currentFileContent.trim()) return null;
    try { JSON.parse(currentFileContent); return null; }
    catch (e) { return e instanceof Error ? e.message : "JSON invalide"; }
  }, [currentFileContent, isJson]);

  const doSave = async (): Promise<void> => {
    if (!currentFile || jsonError) return;
    await saveFile(projectId, currentFile.path, currentFileContent, "utf8");
    setLastSaved(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    setTimeout(() => setLastSaved(null), 4000);
  };

  const doSaveAs = async (): Promise<void> => {
    await saveFileNativeAs(currentFileContent, currentFile?.name);
  };

  const downloadFile = (): void => {
    if (!currentFile) return;
    const blob =
      currentFile.encoding === "base64"
        ? strToUint8Blob(currentFile.content, "application/pdf")
        : new Blob([currentFileContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = currentFile.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const replaceFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file || !currentFile) return;
    if (currentFile.extension === ".pdf") {
      const base64 = await readFileAsBase64(file);
      await saveFile(projectId, currentFile.path, base64, "base64");
      return;
    }
    const text = await file.text();
    setCurrentFileContent(text);
    await saveFile(projectId, currentFile.path, text, "utf8");
    setLastSaved(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  };

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow={`Fichier · ${currentFile?.name ?? filePath}`}
        title={currentFile?.name ?? (filePath || "Chargement…")}
        description={
          currentFile
            ? `${currentFile.path} · ${formatBytes(currentFile.size)} · modifié ${new Date(currentFile.updatedAt).toLocaleString("fr-FR")}`
            : "Chargement du fichier…"
        }
        actions={
          <>
            <button className="command-button-secondary" type="button" onClick={() => navigate("/project-data")}>
              ← Explorateur
            </button>
            {currentFile && (
              <>
                <button className="command-button-secondary" type="button"
                  onClick={() => void navigator.clipboard.writeText(isPdf ? filePath : currentFileContent)}>
                  Copier
                </button>
                <button className="command-button-secondary" type="button" onClick={downloadFile}>
                  Télécharger
                </button>
                <label className="command-button-secondary cursor-pointer">
                  Remplacer
                  <input className="hidden" type="file" onChange={(e) => void replaceFile(e)} />
                </label>
                {isTextEditable && (
                  <button className="command-button-secondary" type="button" onClick={() => void doSaveAs()}>
                    Enregistrer sous…
                  </button>
                )}
                {isTextEditable && (
                  <button
                    className="command-button-primary"
                    type="button"
                    disabled={Boolean(jsonError) || saving}
                    onClick={() => void doSave()}
                  >
                    {saving ? "Enregistrement…" : "Enregistrer"}
                  </button>
                )}
              </>
            )}
          </>
        }
      />

      {error && <p className="rounded-lg border border-[#d6455d]/30 bg-[#d6455d]/10 px-3 py-2 text-sm text-rose-100">{error}</p>}

      {saving && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2">
          <StatusPill tone="warning">Enregistrement</StatusPill>
          <p className="text-xs text-[color:var(--text-secondary)]">Propagation sur le disque…</p>
        </div>
      )}
      {!saving && lastSaved && (
        <div className="flex items-center gap-3 rounded-lg border border-[#3fa36a]/25 bg-[#3fa36a]/10 px-3 py-2">
          <StatusPill tone="success">Enregistré</StatusPill>
          <p className="text-xs text-[color:var(--text-secondary)]">Sauvegarde à {lastSaved}.</p>
        </div>
      )}

      {loading && !currentFile && (
        <Panel><p className="text-sm text-[color:var(--text-secondary)]">Chargement du fichier…</p></Panel>
      )}

      {currentFile && (
        <div className={cx("grid gap-4", isMarkdown ? "xl:grid-cols-[1fr_340px]" : "xl:grid-cols-[1fr_300px]")}>
          <Panel
            title="Contenu"
            subtitle={isPdf ? "Visionneuse PDF" : isMarkdown ? "Markdown · preview live" : isJson ? "JSON · validation auto" : "Éditeur texte"}
          >
            {isPdf ? (
              <object className="h-[680px] w-full rounded-lg border border-white/[0.06] bg-[#09090b]" data={pdfSource} type="application/pdf">
                PDF indisponible. Utilisez Télécharger.
              </object>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-[color:var(--text-muted)]">
                    {lineCount} lignes · {charCount} car.
                  </p>
                  {isJson && (
                    <span className="rounded-full border border-amber-400/25 px-2 py-0.5 text-[10px] uppercase tracking-wide text-amber-200">
                      Mode JSON prudent
                    </span>
                  )}
                </div>
                <textarea
                  className="min-h-[640px] w-full resize-y rounded-lg border border-white/[0.06] bg-[#09090b]/90 p-3 font-mono text-sm leading-6 text-zinc-100 outline-none focus:border-[#c12b4a]/60"
                  value={currentFileContent}
                  onChange={(e) => setCurrentFileContent(e.target.value)}
                  spellCheck={!isJson}
                />
                {jsonError && <p className="mt-2 text-sm text-rose-300">{jsonError}</p>}
                {isMarkdown && currentFileContent && (
                  <div className="mt-4 min-h-[180px] overflow-auto rounded-lg border border-white/[0.04] bg-white/[0.02] p-4">
                    <MarkdownPreview content={currentFileContent} />
                  </div>
                )}
              </>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel title="Métadonnées">
              <div className="space-y-2 text-sm">
                <InfoRow label="Chemin" value={currentFile.path} />
                <InfoRow label="Type"   value={currentFile.extension || "fichier"} />
                <InfoRow label="Encodage" value={currentFile.encoding} />
                <InfoRow label="Taille" value={formatBytes(currentFile.size)} />
                <InfoRow label="Modifié" value={new Date(currentFile.updatedAt).toLocaleString("fr-FR")} />
              </div>
            </Panel>

            <Panel
              title="Historique"
              subtitle="Modifications locales"
              actions={
                <button
                  className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[11px] text-zinc-300 hover:bg-white/[0.06]"
                  type="button"
                  onClick={() => setHistoryVisible((v) => !v)}
                >
                  {historyVisible ? "Masquer" : "Afficher"}
                </button>
              }
            >
              {!historyVisible ? (
                <p className="text-xs text-[color:var(--text-muted)]">Historique masqué.</p>
              ) : currentFile.history.length === 0 ? (
                <p className="text-xs text-[color:var(--text-muted)]">Aucune modification enregistrée.</p>
              ) : (
                <div className="space-y-1">
                  {currentFile.history.slice(0, 8).map((row) => (
                    <div key={row.id} className="rounded-lg border border-white/[0.04] bg-white/[0.015] px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-white/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[color:var(--text-secondary)]">{row.action}</span>
                        <span className="font-mono text-[10px] text-[color:var(--text-muted)]">{formatBytes(row.size)}</span>
                      </div>
                      <p className="mt-1 text-[10px] text-[color:var(--text-muted)]">{new Date(row.timestamp).toLocaleString("fr-FR")}</p>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

          </div>
        </div>
      )}
    </section>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] py-2 last:border-b-0">
      <span className="text-[color:var(--text-muted)]">{label}</span>
      <span className="max-w-[180px] break-all text-right font-mono text-xs text-zinc-100">{value}</span>
    </div>
  );
}

function MarkdownPreview({ content }: { content: string }): JSX.Element {
  return (
    <div className="space-y-2 text-sm leading-6 text-zinc-200">
      {content.split("\n").map((line, i) => {
        const t = line.trim();
        if (t.startsWith("# "))  return <h1 key={i} className="text-2xl font-semibold text-zinc-50">{t.slice(2)}</h1>;
        if (t.startsWith("## ")) return <h2 key={i} className="text-lg font-semibold text-zinc-100">{t.slice(3)}</h2>;
        if (t.startsWith("### ")) return <h3 key={i} className="font-semibold text-zinc-100">{t.slice(4)}</h3>;
        if (t.startsWith("- ") || t.startsWith("* ")) return <p key={i} className="pl-3 text-[color:var(--text-secondary)]">• {t.slice(2)}</p>;
        if (t === "") return <div key={i} className="h-3" />;
        return <p key={i}>{t}</p>;
      })}
    </div>
  );
}

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function strToUint8Blob(data: string, mime: string): Blob {
  const array = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return new Blob([array], { type: mime });
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
