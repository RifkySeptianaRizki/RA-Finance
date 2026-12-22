import { ChevronDown, Layers, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { MAX_NOTE_RUNES, type TenorInfo } from "./tenor-utils";

export function TenorToggleField({
  open,
  onToggle,
  tenorValid,
  tenorCurNum,
  tenorTotNum,
  detectedTenor,
}: {
  open: boolean;
  onToggle: () => void;
  tenorValid: boolean;
  tenorCurNum: number | null;
  tenorTotNum: number | null;
  detectedTenor: TenorInfo | null;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label className="text-xs text-muted-foreground">Cicilan / Tenor</Label>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "flex h-11 w-full min-w-0 items-center justify-between gap-1.5 rounded-2xl border px-3 text-left text-xs sm:text-sm font-medium transition-colors",
          open || tenorValid
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-white/15 bg-secondary/40 text-muted-foreground hover:border-white/25 hover:text-foreground",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate tabular-nums">
            {tenorValid && tenorCurNum && tenorTotNum
              ? `(${tenorCurNum}/${tenorTotNum})`
              : detectedTenor
                ? `(${detectedTenor.current}/${detectedTenor.total})`
                : "Opsional"}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
    </div>
  );
}

export function TenorInputPanel({
  tenorCurrent,
  tenorTotal,
  onChangeCurrent,
  onChangeTotal,
  onReset,
  detectedTenor,
  hasAnyTenorInput,
  hasCompleteTenor,
  tenorCurNum,
  tenorTotNum,
  noteExceedsLimit,
  previewRuneCount,
  previewNote,
}: {
  tenorCurrent: string;
  tenorTotal: string;
  onChangeCurrent: (val: string) => void;
  onChangeTotal: (val: string) => void;
  onReset: () => void;
  detectedTenor: TenorInfo | null;
  hasAnyTenorInput: boolean;
  hasCompleteTenor: boolean;
  tenorCurNum: number | null;
  tenorTotNum: number | null;
  noteExceedsLimit: boolean;
  previewRuneCount: number;
  previewNote: string;
}) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/[0.04] p-3 backdrop-blur-md">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <Label
            htmlFor="tenor-current"
            className="text-xs text-muted-foreground"
          >
            Cicilan ke-
          </Label>
          <Input
            id="tenor-current"
            inputMode="numeric"
            value={tenorCurrent}
            onChange={(e) =>
              onChangeCurrent(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder={
              detectedTenor ? String(detectedTenor.current) : "mis. 4"
            }
            className="h-10"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tenor-total" className="text-xs text-muted-foreground">
            Dari total
          </Label>
          <Input
            id="tenor-total"
            inputMode="numeric"
            value={tenorTotal}
            onChange={(e) =>
              onChangeTotal(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder={
              detectedTenor ? String(detectedTenor.total) : "mis. 12"
            }
            className="h-10"
          />
        </div>
      </div>

      {hasAnyTenorInput && (
        <div className="flex items-start justify-between gap-2 text-[11px]">
          <div className="min-w-0 flex-1">
            {!hasCompleteTenor ? (
              <p className="text-amber-300">
                Isi kedua kolom atau kosongkan keduanya.
              </p>
            ) : tenorCurNum !== null &&
              tenorTotNum !== null &&
              (tenorCurNum < 1 || tenorTotNum < 1) ? (
              <p className="text-rose-400">
                Angka cicilan dan total minimal 1.
              </p>
            ) : tenorCurNum !== null &&
              tenorTotNum !== null &&
              tenorCurNum > tenorTotNum ? (
              <p className="text-rose-400">
                Cicilan ke- tidak boleh melebihi total tenor.
              </p>
            ) : noteExceedsLimit ? (
              <p className="text-rose-400">
                Melebihi batas {MAX_NOTE_RUNES} karakter ({previewRuneCount}/
                {MAX_NOTE_RUNES}).
              </p>
            ) : (
              <p className="truncate text-muted-foreground">
                Catatan tersimpan:{" "}
                <span className="font-semibold text-foreground">
                  {previewNote}
                </span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex shrink-0 items-center gap-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Reset
          </button>
        </div>
      )}

      {!hasAnyTenorInput && detectedTenor && (
        <p className="text-[11px] text-muted-foreground">
          Tenor saat ini:{" "}
          <span className="font-semibold text-white/80">
            ({detectedTenor.current}/{detectedTenor.total})
          </span>
          . Isi kolom di atas jika ingin mengubahnya.
        </p>
      )}
    </div>
  );
}
