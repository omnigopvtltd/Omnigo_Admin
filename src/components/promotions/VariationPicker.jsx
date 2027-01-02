import { cn } from "@/lib/utils";
import { currentVariations, getVariationGroups, isSameVariation } from "@/lib/variations";

/**
 * Chips for choosing a product's variations. `single` allows one option per
 * group, for items sold in one exact form such as combo items.
 */
export function VariationPicker({ product, value = [], onChange, single = false }) {
  const groups = getVariationGroups(product);
  if (!product) return null;

  const chosen = currentVariations(product, value);

  function toggle(option) {
    if (chosen.some((c) => isSameVariation(c, option))) {
      onChange(chosen.filter((c) => !isSameVariation(c, option)));
      return;
    }
    const kept = single ? chosen.filter((c) => c.title !== option.title) : chosen;
    onChange([...kept, option]);
  }

  return (
    <div className="rounded-md border border-border bg-background p-2.5">
      <p className="text-xs font-medium text-foreground">{product.name}</p>
      {groups.length === 0 ? (
        <p className="text-xs text-muted-foreground">This product has no variations.</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {chosen.length > 0
              ? `${chosen.length} variation${chosen.length === 1 ? "" : "s"} selected`
              : "All variations. Select to limit."}
          </p>
          {groups.map((group) => (
            <div
              key={group.title}
              role="group"
              aria-label={`${product.name} ${group.title}`}
              className="mt-2 flex flex-wrap items-center gap-1.5"
            >
              <span className="text-xs text-muted-foreground">{group.title}:</span>
              {group.options.map((option) => {
                const selected = chosen.some((c) => isSameVariation(c, option));
                return (
                  <button
                    type="button"
                    key={option.selectedOption}
                    aria-pressed={selected}
                    onClick={() => toggle(option)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs",
                      selected
                        ? "border-navy bg-navy text-white"
                        : "border-border bg-background text-foreground",
                    )}
                  >
                    {option.selectedOption}
                    {option.price > 0 && ` (Rs. ${option.price})`}
                  </button>
                );
              })}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
