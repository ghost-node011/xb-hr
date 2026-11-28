import { lazy, Suspense, useRef, useState } from "react";
import { BookOpen, Download, FileUp, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useHRData } from "../context/HRDataContext";
import { uploadHandbook, useHandbookUrl } from "../lib/handbook";
import { api } from "../lib/api";
import { formatDate } from "../lib/date";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field, Input } from "../components/Input";

// PDF.js is large and only needed here and in onboarding, so it loads on demand.
const HandbookViewer = lazy(() => import("../components/HandbookViewer").then((m) => ({ default: m.HandbookViewer })));

export default function Handbook() {
  const { currentUser } = useAuth();
  const data = useHRData();
  const canManage = ["admin", "hr"].includes(currentUser.role);
  const handbook = data.settings.handbook;
  const { url, error } = useHandbookUrl(handbook);
  const uploader = data.getEmployee(handbook?.uploadedBy);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Employee Handbook</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {handbook
              ? `${handbook.title}${handbook.version ? ` · ${handbook.version}` : ""} · updated ${formatDate(handbook.uploadedAt)}${uploader ? ` by ${uploader.name}` : ""}`
              : "Xpand Bharat's policies, in one place."}
          </p>
        </div>
        {url && (
          <a href={url} download={handbook.fileName}>
            <Button variant="outline">
              <Download className="h-4 w-4" /> Download PDF
            </Button>
          </a>
        )}
      </div>

      {canManage && <ManageHandbook handbook={handbook} onChanged={data.refreshSettings} />}

      {!handbook ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-14 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">No handbook uploaded yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {canManage ? "Upload the PDF above and everyone will see it here and in their onboarding." : "HR will publish it here."}
          </p>
        </div>
      ) : error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : !url ? (
        <div className="flex h-[30rem] items-center justify-center rounded-2xl border border-border bg-surface">
          <p className="text-sm text-muted-foreground">Loading the handbook…</p>
        </div>
      ) : (
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the viewer…</p>}>
          <HandbookViewer
            file={url}
            className="h-[75vh] overflow-y-auto rounded-2xl border border-border bg-surface-muted"
          />
        </Suspense>
      )}
    </div>
  );
}

function ManageHandbook({ handbook, onChanged }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState(handbook?.title ?? "Xpand Bharat Employee Handbook");
  const [version, setVersion] = useState("");
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  async function upload() {
    setError(null);
    setProgress(0);
    try {
      await uploadHandbook(file, { title: title.trim(), version: version.trim() }, setProgress);
      await onChanged();
      setFile(null);
      setVersion("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  async function remove() {
    if (!confirm("Remove the handbook? New joiners will acknowledge the policies HR shares with them instead.")) return;
    await api.deleteHandbook();
    await onChanged();
  }

  return (
    <Card
      title={handbook ? "Replace the handbook" : "Upload the handbook"}
      action={
        handbook && (
          <Button size="sm" variant="ghost" onClick={remove} className="text-danger">
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </Button>
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Version">
          <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="e.g. v2 · Dec 2026" />
        </Field>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full sm:w-auto">
            <FileUp className="h-4 w-4" /> {file ? "Change file" : "Choose PDF"}
          </Button>
        </div>
      </div>
      {file && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
          <span className="min-w-0 truncate">
            {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
          </span>
          <Button size="sm" onClick={upload} disabled={progress !== null || !title.trim()}>
            {progress !== null ? `Uploading… ${Math.round(progress * 100)}%` : handbook ? "Publish new version" : "Publish"}
          </Button>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <p className="mt-3 text-xs text-muted-foreground">
        PDF, up to 25 MB. Publishing replaces the current handbook for everyone straight away; new joiners read it to the
        last page and acknowledge it during onboarding.
      </p>
    </Card>
  );
}
