import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PACKAGES } from "@/lib/packages";
import { cn } from "@/lib/utils";

export function PackageFields({ value, onChange, error }) {
  const update = (changes) => onChange({ ...value, ...changes });

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Package" className="grid grid-cols-3 gap-2">
        {PACKAGES.map((p) => {
          const selected = value.packageName === p.value;
          return (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => update({ packageName: p.value })}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                selected
                  ? "border-navy bg-navy text-white"
                  : "border-input bg-background hover:bg-secondary",
              )}
            >
              {selected && <Check className="h-4 w-4" />}
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="package-start">Start Date</Label>
          <Input
            id="package-start"
            type="date"
            value={value.startDate}
            onChange={(e) => update({ startDate: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="package-end">End Date</Label>
          <Input
            id="package-end"
            type="date"
            value={value.endDate}
            onChange={(e) => update({ endDate: e.target.value })}
          />
        </div>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center gap-2">
        <Switch checked={value.isPaid} onCheckedChange={(isPaid) => update({ isPaid })} />
        <Label>Package payment received</Label>
      </div>
    </div>
  );
}
