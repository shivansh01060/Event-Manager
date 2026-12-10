"use client";

import { useState, useTransition } from "react";
import { uploadEventImage } from "@/lib/actions/uploads";
import { validateImage } from "@/lib/validations/event";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  eventId: string;
  label: string;
  value: string; // image URL, "" when empty
  onChange: (url: string) => void;
  hint?: string;
  error?: string;
  wide?: boolean; // wide preview for banners
};

// Uploads right after a file is chosen and hands the URL to the parent.
// The URL is stored with the page when the organizer presses Save.
export function ImageField({ eventId, label, value, onChange, hint, error, wide }: Props) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [inputKey, setInputKey] = useState(0); // remount the file input to clear it

  function pick(file: File | null) {
    if (!file) return;
    const problem = validateImage(file, label);
    setLocalError(problem);
    if (problem) return;

    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      const res = await uploadEventImage(eventId, fd);
      if (res.url) onChange(res.url);
      else setLocalError(res.error ?? "Upload failed.");
      setInputKey((k) => k + 1);
    });
  }

  const shownError = error ?? localError;

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium leading-none">{label}</p>
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={`${label} preview`} className={`rounded-md border object-cover ${wide ? "h-32 w-full max-w-md" : "h-20 w-20"}`} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          key={inputKey}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={pending}
          className="max-w-xs"
          aria-label={`Upload ${label}`}
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
        {pending && <span className="text-xs text-muted-foreground">Uploading...</span>}
        {value && !pending && (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setLocalError(null); onChange(""); }}>
            Remove
          </Button>
        )}
      </div>
      {hint && !shownError && <p className="text-xs text-muted-foreground">{hint}</p>}
      {shownError && <p role="alert" className="text-xs font-medium text-destructive">{shownError}</p>}
    </div>
  );
}
