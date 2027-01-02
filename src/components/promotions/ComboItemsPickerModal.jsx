import { useMemo, useState } from "react";
import { Search, Check, Plus, Minus, Package } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VariationPicker } from "@/components/promotions/VariationPicker";
import { currentVariations, getVariationGroups, priceWithVariations } from "@/lib/variations";

export function ComboItemsPickerModal({
  open,
  onOpenChange,
  products = [],
  selectedItems = [], // [{ product: id, customItemName, quantity, price, allowedVariations }]
  onConfirm,
}) {
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(selectedItems);

  // Sync draft when modal opens
  const [lastOpen, setLastOpen] = useState(false);
  if (open && !lastOpen) {
    setDraft(selectedItems);
    setSearch("");
    setLastOpen(true);
  } else if (!open && lastOpen) {
    setLastOpen(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.subcategory || "").toLowerCase().includes(q),
    );
  }, [products, search]);

  function isSelected(id) {
    return draft.some((item) => item.product === id);
  }

  function getQty(id) {
    return draft.find((item) => item.product === id)?.quantity || 1;
  }

  function toggleProduct(p) {
    if (isSelected(p._id)) {
      setDraft((prev) => prev.filter((item) => item.product !== p._id));
    } else {
      setDraft((prev) => [
        ...prev,
        {
          product: p._id,
          customItemName: p.name,
          quantity: 1,
          price: Number(p.price) || 0,
          allowedVariations: [],
        },
      ]);
    }
  }

  function adjustQty(id, delta) {
    setDraft((prev) =>
      prev.map((item) =>
        item.product === id
          ? { ...item, quantity: Math.max(1, (item.quantity || 1) + delta) }
          : item,
      ),
    );
  }

  function setVariations(p, allowedVariations) {
    setDraft((prev) =>
      prev.map((item) =>
        item.product === p._id
          ? { ...item, allowedVariations }
          : item,
      ),
    );
  }

  // Saved offers can come back without product prices, so price from the product list.
  const pricedItems = draft.map((item) => {
    const product = products.find((p) => p._id === item.product);
    if (!product) return item;
    const allowedVariations = currentVariations(product, item.allowedVariations);
    return { ...item, allowedVariations, price: priceWithVariations(product, allowedVariations) };
  });

  const totalOriginal = pricedItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 1),
    0,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl p-6 overflow-x-hidden" onClose={() => onOpenChange(false)}>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Select Combo Items</DialogTitle>
          <DialogDescription>
            Choose multiple products from this vendor to include in the combo deal.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor products by name or category..."
              className="pl-9"
            />
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1 py-10 text-center text-xs text-muted-foreground">
                <Package className="h-6 w-6 opacity-50" />
                <p>No products available for the selected vendor.</p>
              </div>
            ) : (
              filtered.map((p) => {
                const selected = isSelected(p._id);
                const qty = getQty(p._id);
                return (
                  <div key={p._id} className="space-y-1.5">
                    <div
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                        selected
                          ? "border-navy bg-navy/5"
                          : "border-border hover:bg-secondary/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleProduct(p)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-navy bg-navy text-white"
                              : "border-input bg-background"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{p.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {[p.category, p.subcategory].filter(Boolean).join(" · ")} · Rs.{" "}
                            {p.price}
                          </p>
                        </div>
                      </button>

                      {selected && (
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => adjustQty(p._id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-6 text-center text-xs font-semibold">{qty}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => adjustQty(p._id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {selected && getVariationGroups(p).length > 0 && (
                      <VariationPicker
                        single
                        product={p}
                        value={draft.find((item) => item.product === p._id)?.allowedVariations}
                        onChange={(chosen) => setVariations(p, chosen)}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              {draft.length} item{draft.length !== 1 ? "s" : ""} selected
            </span>
            <span className="font-semibold text-foreground">
              Combined Price: Rs. {totalOriginal}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-navy"
            onClick={() => {
              onConfirm(pricedItems, totalOriginal);
              onOpenChange(false);
            }}
          >
            Confirm Items ({draft.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
