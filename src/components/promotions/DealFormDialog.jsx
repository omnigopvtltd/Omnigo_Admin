import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useVendors } from "@/hooks/useVendors";
import { useCategories } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import { VendorMultiSelect } from "@/components/promotions/VendorMultiSelect";
import { ComboItemsPickerModal } from "@/components/promotions/ComboItemsPickerModal";
import { VariationPicker } from "@/components/promotions/VariationPicker";
import { currentVariations, priceWithVariations } from "@/lib/variations";

const PROMO_TYPES = [
  { value: "discount_deal", label: "Discount Deal" },
  { value: "flash_deal", label: "Flash Deal" },
  { value: "bogo_deal", label: "Buy 1 Get 1 (BOGO)" },
  { value: "combo_deal", label: "Combo Deal" },
  { value: "free_delivery", label: "Free Delivery" },
  { value: "payment_card_deal", label: "Payment Card Deal" },
  { value: "custom_deal", label: "Custom Deal" },
];

const PLACEMENTS = [
  { value: "deals_section", label: "Deals Section" },
  { value: "home_banner", label: "Home Screen Banner" },
  { value: "category_listing", label: "Category Listing" },
  { value: "product_listing", label: "Product Listing" },
];

const schema = z
  .object({
    dealName: z.string().trim().min(2, "Deal title is required"),
    dealType: z.enum([
      "flash_deal",
      "discount_deal",
      "bogo_deal",
      "combo_deal",
      "free_delivery",
      "payment_card_deal",
      "custom_deal",
    ]),
    vendorScope: z.enum(["all", "multiple", "single"]).default("single"),
    vendorId: z.string().optional(),
    vendorIds: z.array(z.string()).optional(),
    description: z.string().optional(),
    dealBanner: z.union([z.string().url("Enter a valid image URL"), z.literal("")]).optional(),
    placement: z.enum(["home_banner", "deals_section", "category_listing", "product_listing"]),
    discountType: z.enum(["percentage", "fixed_amount"]).default("percentage"),
    discountValue: z.coerce.number().min(0, "Discount value cannot be negative").default(0),
    appliesTo: z.enum(["all_items", "category", "specific_items"]).default("all_items"),
    applicableCategoryNames: z.array(z.string()).optional(),
    applicableProducts: z.array(z.string()).optional(),
    // BOGO fields
    bogoBuyProductId: z.string().optional(),
    bogoBuyQty: z.coerce.number().min(1).default(1),
    bogoFreeProductId: z.string().optional(),
    bogoGetQty: z.coerce.number().min(1).default(1),
    // Combo fields
    comboName: z.string().optional(),
    comboOriginalPrice: z.coerce.number().min(0).default(0),
    comboDealPrice: z.coerce.number().min(0).default(0),
    startDate: z.string().min(1, "Start date is required"),
    startTime: z.string().default("00:00"),
    endDate: z.string().min(1, "End date is required"),
    endTime: z.string().default("23:59"),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => !(data.vendorScope === "single" && !data.vendorId),
    { message: "Select a vendor", path: ["vendorId"] },
  )
  .refine(
    (data) => !(data.vendorScope === "multiple" && (!data.vendorIds || data.vendorIds.length === 0)),
    { message: "Select at least one vendor", path: ["vendorIds"] },
  )
  .refine(
    (data) => {
      if (data.dealType === "bogo_deal" && !data.bogoBuyProductId) return false;
      return true;
    },
    { message: "Select the product customer must buy", path: ["bogoBuyProductId"] },
  )
  .refine(
    (data) => {
      if (data.dealType === "bogo_deal" && !data.bogoFreeProductId) return false;
      return true;
    },
    { message: "Select the free product to give", path: ["bogoFreeProductId"] },
  )
  .refine(
    (data) => {
      if (
        data.dealType === "combo_deal" &&
        data.comboOriginalPrice > 0 &&
        data.comboDealPrice >= data.comboOriginalPrice
      ) {
        return false;
      }
      return true;
    },
    { message: "Discounted combo price must be less than original price", path: ["comboDealPrice"] },
  )
  .refine(
    (data) => {
      if (
        !["bogo_deal", "combo_deal", "free_delivery"].includes(data.dealType) &&
        data.discountType === "percentage" &&
        data.discountValue > 100
      ) {
        return false;
      }
      return true;
    },
    { message: "Percentage discount cannot exceed 100%", path: ["discountValue"] },
  )
  .refine(
    (data) => {
      const start = new Date(`${data.startDate}T${data.startTime || "00:00"}`);
      const end = new Date(`${data.endDate}T${data.endTime || "23:59"}`);
      return end >= start;
    },
    { message: "End date/time must be after start date/time", path: ["endDate"] },
  );

function toDateInput(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function toFormValues(deal) {
  if (!deal) {
    const today = new Date().toISOString().slice(0, 10);
    const nextTwoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return {
      dealName: "",
      dealType: "discount_deal",
      vendorScope: "single",
      vendorId: "",
      vendorIds: [],
      description: "",
      dealBanner: "",
      placement: "deals_section",
      discountType: "percentage",
      discountValue: 15,
      appliesTo: "all_items",
      applicableCategoryNames: [],
      applicableProducts: [],
      bogoBuyProductId: "",
      bogoBuyQty: 1,
      bogoFreeProductId: "",
      bogoGetQty: 1,
      comboName: "",
      comboOriginalPrice: 0,
      comboDealPrice: 0,
      startDate: today,
      startTime: "00:00",
      endDate: nextTwoWeeks,
      endTime: "23:59",
      isActive: true,
    };
  }

  const inferredScope =
    deal.vendorScope ||
    (deal.vendorIds?.length > 0 ? "multiple" : deal.vendorId ? "single" : "all");

  const firstAppProd = deal.applicableProducts?.[0];
  const buyProdId =
    firstAppProd?.product?._id || firstAppProd?.product || firstAppProd?._id || "";
  const freeProdObj = deal.offerDetails?.freeItemId;
  const freeProdId =
    freeProdObj?.product?._id || freeProdObj?.product || (typeof freeProdObj === "string" ? freeProdObj : "");

  return {
    dealName: deal.dealName ?? "",
    dealType: deal.dealType ?? "discount_deal",
    vendorScope: inferredScope,
    vendorId: deal.vendorId?._id ?? deal.vendorId ?? "",
    vendorIds: (deal.vendorIds ?? []).map((v) => v?._id || v),
    description: deal.description ?? "",
    dealBanner: deal.dealBanner ?? "",
    placement: deal.placement ?? "deals_section",
    discountType: deal.offerDetails?.discountType ?? "percentage",
    discountValue: deal.offerDetails?.discountValue ?? 0,
    appliesTo: deal.appliesTo ?? "all_items",
    applicableCategoryNames: deal.applicableCategoryNames ?? [],
    applicableProducts: (deal.applicableProducts ?? [])
      .map((p) => p?.product?._id || p?.product || p?._id || p)
      .filter(Boolean),
    bogoBuyProductId: buyProdId,
    bogoBuyQty: deal.offerDetails?.buyQuantity ?? 1,
    bogoFreeProductId: freeProdId,
    bogoGetQty: deal.offerDetails?.getQuantity ?? 1,
    comboName: deal.offerDetails?.comboName ?? "",
    comboOriginalPrice: deal.offerDetails?.originalPrice ?? 0,
    comboDealPrice: deal.offerDetails?.dealPrice ?? 0,
    startDate: toDateInput(deal.startDate),
    startTime: deal.startTime ?? "00:00",
    endDate: toDateInput(deal.endDate),
    endTime: deal.endTime ?? "23:59",
    isActive: deal.isActive ?? true,
  };
}

/** Saved variation choices, keyed by product (BOGO items by role and product). */
function toVariationChoices(deal) {
  const choices = {};
  const add = (item, prefix = "") => {
    const id = item?.product?._id || item?.product;
    if (id) choices[prefix + id] = item.allowedVariations ?? [];
  };
  (deal?.applicableProducts ?? []).forEach((item) => add(item));
  add(deal?.applicableProducts?.[0], "buy:");
  add(deal?.offerDetails?.freeItemId, "free:");
  return choices;
}

export function DealFormDialog({ open, onOpenChange, deal, onSubmit, isSubmitting }) {
  const { data: vendorData } = useVendors({ limit: 100 });
  const { data: categoryData } = useCategories({ limit: 100 });

  const vendors = vendorData?.vendors ?? [];
  const allSystemCategories = categoryData?.categories ?? [];

  const [comboPickerOpen, setComboPickerOpen] = useState(false);
  const [comboItems, setComboItems] = useState([]);
  const [variationChoices, setVariationChoices] = useState({});
  const [comboError, setComboError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(deal),
  });

  useEffect(() => {
    reset(toFormValues(deal));
    const initialCombo = (deal?.offerDetails?.itemsIncluded ?? []).map((item) => ({
      product: item.product?._id || item.product,
      customItemName: item.customItemName || item.product?.name || "Item",
      quantity: item.quantity || 1,
      price: priceWithVariations(item.product, item.allowedVariations),
      allowedVariations: item.allowedVariations ?? [],
    }));
    setComboItems(initialCombo);
    setVariationChoices(toVariationChoices(deal));
    setComboError("");
  }, [deal, open, reset]);

  const isActive = watch("isActive");
  const dealType = watch("dealType");
  const vendorScope = watch("vendorScope");
  const selectedVendorId = watch("vendorId");
  const selectedVendorIds = watch("vendorIds") || [];
  const appliesTo = watch("appliesTo");
  const selectedCatNames = watch("applicableCategoryNames") || [];
  const selectedProds = watch("applicableProducts") || [];

  // Fetch products scoped to the selected vendor(s)
  const { data: productData } = useProducts({
    vendorId: vendorScope === "single" && selectedVendorId ? selectedVendorId : undefined,
    limit: 200,
  });

  const vendorProducts = useMemo(() => {
    const raw = productData?.products ?? [];
    if (vendorScope === "single") {
      if (!selectedVendorId) return [];
      return raw.filter((p) => {
        const pVid = (p.vendorId?._id || p.vendorId)?.toString();
        return pVid === selectedVendorId;
      });
    }
    if (vendorScope === "multiple") {
      if (!selectedVendorIds.length) return [];
      return raw.filter((p) => {
        const pVid = (p.vendorId?._id || p.vendorId)?.toString();
        return selectedVendorIds.includes(pVid);
      });
    }
    return raw;
  }, [productData, vendorScope, selectedVendorId, selectedVendorIds]);

  // Build category + subcategory options derived from the selected vendor's products
  const vendorCategoryOptions = useMemo(() => {
    const map = new Map();
    vendorProducts.forEach((p) => {
      if (p.category && p.category.trim()) {
        const key = p.category.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, { label: p.category.trim(), kind: "Category" });
        }
      }
      if (p.subcategory && p.subcategory.trim()) {
        const key = p.subcategory.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            label: p.subcategory.trim(),
            kind: p.category ? `${p.category} › Subcategory` : "Subcategory",
          });
        }
      }
    });

    // Fallback to system categories + subcategories when scope is "all" and no products exist
    if (map.size === 0 && vendorScope === "all") {
      allSystemCategories.forEach((c) => {
        const cName = (c.categoryName || c.name || "").trim();
        if (cName) map.set(cName.toLowerCase(), { label: cName, kind: "Category" });
        (c.subCategories || []).forEach((s) => {
          const sName = (typeof s === "string" ? s : s.name || "").trim();
          if (sName) map.set(sName.toLowerCase(), { label: sName, kind: `${cName} › Subcategory` });
        });
      });
    }

    return Array.from(map.values());
  }, [vendorProducts, vendorScope, allSystemCategories]);

  const selectedBuyProduct = vendorProducts.find((p) => p._id === watch("bogoBuyProductId"));
  const selectedFreeProduct = vendorProducts.find((p) => p._id === watch("bogoFreeProductId"));
  const selectedProducts = vendorProducts.filter((p) => selectedProds.includes(p._id));

  function clearVendorDependentSelections() {
    setValue("applicableProducts", []);
    setValue("applicableCategoryNames", []);
    setValue("bogoBuyProductId", "");
    setValue("bogoFreeProductId", "");
    setComboItems([]);
    setVariationChoices({});
    setValue("comboOriginalPrice", 0);
    setValue("comboDealPrice", 0);
  }

  const renderVariations = (product, key = product?._id) => (
    <VariationPicker
      key={key}
      product={product}
      value={variationChoices[key]}
      onChange={(chosen) => setVariationChoices((prev) => ({ ...prev, [key]: chosen }))}
    />
  );

  function toggleArrayField(fieldName, currentArr, val) {
    const exists = currentArr.includes(val);
    setValue(
      fieldName,
      exists ? currentArr.filter((x) => x !== val) : [...currentArr, val],
    );
  }

  function submit(values) {
    setComboError("");

    if (values.dealType === "combo_deal" && comboItems.length === 0) {
      setComboError("Please select at least one product for the combo deal.");
      return;
    }

    const isBogo = values.dealType === "bogo_deal";
    const isCombo = values.dealType === "combo_deal";
    const isFreeDelivery = values.dealType === "free_delivery";

    const buyProduct = vendorProducts.find((p) => p._id === values.bogoBuyProductId);
    const freeProduct = vendorProducts.find((p) => p._id === values.bogoFreeProductId);

    // Resolve matching FoodCategory IDs for applicableCategoryNames
    const matchedCatIds = allSystemCategories
      .filter((c) =>
        (values.applicableCategoryNames || []).some(
          (n) => n.toLowerCase() === (c.categoryName || c.name || "").toLowerCase(),
        ),
      )
      .map((c) => c._id);

    let offerDetails;
    let finalAppliesTo = values.appliesTo;
    let finalApplicableProducts = [];
    let finalApplicableCatNames = [];

    if (isBogo) {
      finalAppliesTo = "specific_items";
      finalApplicableProducts = [
        {
          product: values.bogoBuyProductId,
          customItemName: buyProduct?.name || "",
          quantity: Number(values.bogoBuyQty) || 1,
          allowedVariations: currentVariations(
            buyProduct,
            variationChoices[`buy:${values.bogoBuyProductId}`],
          ),
        },
      ];
      offerDetails = {
        dealTitle: `Buy ${values.bogoBuyQty} Get ${values.bogoGetQty} Free`,
        offerType: "buy_x_get_y",
        buyQuantity: Number(values.bogoBuyQty) || 1,
        getQuantity: Number(values.bogoGetQty) || 1,
        freeItemId: {
          product: values.bogoFreeProductId,
          customItemName: freeProduct?.name || "",
          quantity: Number(values.bogoGetQty) || 1,
          allowedVariations: currentVariations(
            freeProduct,
            variationChoices[`free:${values.bogoFreeProductId}`],
          ),
        },
      };
    } else if (isCombo) {
      finalAppliesTo = "specific_items";
      finalApplicableProducts = comboItems.map((item) => ({
        product: item.product,
        customItemName: item.customItemName,
        quantity: item.quantity,
        allowedVariations: item.allowedVariations ?? [],
      }));
      offerDetails = {
        dealTitle: `Rs. ${values.comboDealPrice} COMBO`,
        offerType: "special_price",
        comboName: values.comboName || values.dealName,
        itemsIncluded: comboItems.map((item) => ({
          product: item.product,
          customItemName: item.customItemName,
          quantity: item.quantity,
          allowedVariations: item.allowedVariations ?? [],
        })),
        comboItems: comboItems.map((item) => item.product),
        originalPrice: Number(values.comboOriginalPrice) || 0,
        dealPrice: Number(values.comboDealPrice) || 0,
      };
    } else {
      finalApplicableCatNames =
        values.appliesTo === "category" ? values.applicableCategoryNames || [] : [];
      finalApplicableProducts =
        values.appliesTo === "specific_items"
          ? (values.applicableProducts || []).map((id) => {
              const p = vendorProducts.find((item) => item._id === id);
              return {
                product: id,
                customItemName: p?.name || "",
                quantity: 1,
                allowedVariations: currentVariations(p, variationChoices[id]),
              };
            })
          : [];
      offerDetails = {
        dealTitle: isFreeDelivery
          ? "FREE DELIVERY"
          : values.discountType === "percentage"
            ? `${values.discountValue}% OFF`
            : `Rs. ${values.discountValue} OFF`,
        offerType: isFreeDelivery
          ? "free_delivery"
          : values.discountType === "percentage"
            ? "percentage_discount"
            : "fixed_discount",
        discountType: values.discountType,
        discountValue: isFreeDelivery ? 0 : Number(values.discountValue),
      };
    }

    const payload = {
      dealName: values.dealName,
      dealType: values.dealType,
      vendorScope: values.vendorScope,
      vendorId: values.vendorScope === "single" ? values.vendorId : null,
      vendorIds: values.vendorScope === "multiple" ? values.vendorIds : [],
      description: values.description || "",
      dealBanner: values.dealBanner || "",
      placement: values.placement,
      appliesTo: finalAppliesTo,
      applicableCategories: finalAppliesTo === "category" ? matchedCatIds : [],
      applicableCategoryNames: finalApplicableCatNames,
      applicableProducts: finalApplicableProducts,
      offerDetails,
      startDate: new Date(`${values.startDate}T${values.startTime || "00:00"}`).toISOString(),
      endDate: new Date(`${values.endDate}T${values.endTime || "23:59"}`).toISOString(),
      startTime: values.startTime || "00:00",
      endTime: values.endTime || "23:59",
      isActive: values.isActive,
    };
    onSubmit(payload);
  }

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

  const vendorScopeField = register("vendorScope");
  const vendorIdField = register("vendorId");
  const isBogo = dealType === "bogo_deal";
  const isCombo = dealType === "combo_deal";
  const isFreeDelivery = dealType === "free_delivery";
  const isSingleVendorOnly = isBogo || isCombo;

  useEffect(() => {
    if (isSingleVendorOnly && vendorScope !== "single") {
      setValue("vendorScope", "single");
      setValue("vendorIds", []);
      clearVendorDependentSelections();
    }
  }, [isSingleVendorOnly, vendorScope]);

  const needsVendorFirst =
    (vendorScope === "single" && !selectedVendorId) ||
    (vendorScope === "multiple" && selectedVendorIds.length === 0);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[95vw] sm:max-w-3xl p-6 overflow-x-hidden" onClose={() => onOpenChange(false)}>
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{deal ? "Edit Deal" : "Create Deal"}</DialogTitle>
            <DialogDescription>
              Configure deal type, vendor scope, items or categories, pricing, and schedule.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(submit)}
            className="max-h-[75vh] space-y-5 overflow-y-auto overflow-x-hidden px-1 pr-2 scrollbar-thin"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Deal Title *</Label>
                <Input {...register("dealName")} placeholder="e.g. Family Feast / Buy 1 Get 1 Zinger" className="mt-1" />
                {errors.dealName && <p className="mt-1 text-xs text-destructive">{errors.dealName.message}</p>}
              </div>

              <div>
                <Label>Deal Type *</Label>
                <select {...register("dealType")} className={`${selectClass} mt-1`}>
                  {PROMO_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Vendor Scope *</Label>
                <select
                  {...vendorScopeField}
                  disabled={isSingleVendorOnly}
                  onChange={(e) => {
                    vendorScopeField.onChange(e);
                    clearVendorDependentSelections();
                  }}
                  className={`${selectClass} mt-1`}
                >
                  <option value="single">Single Vendor</option>
                  {!isSingleVendorOnly && (
                    <>
                      <option value="multiple">Multiple Selected Vendors</option>
                      <option value="all">All Vendors (Platform-wide)</option>
                    </>
                  )}
                </select>
                {isSingleVendorOnly && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    BOGO &amp; Combo deals use specific vendor products, so only Single Vendor is allowed.
                  </p>
                )}
              </div>

              {vendorScope === "single" && (
                <div className="sm:col-span-2">
                  <Label>Select Vendor *</Label>
                  <select
                    {...vendorIdField}
                    onChange={(e) => {
                      vendorIdField.onChange(e);
                      clearVendorDependentSelections();
                    }}
                    className={`${selectClass} mt-1`}
                  >
                    <option value="">Select Vendor...</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.businessName || v.name}
                      </option>
                    ))}
                  </select>
                  {errors.vendorId && <p className="mt-1 text-xs text-destructive">{errors.vendorId.message}</p>}
                </div>
              )}

              {vendorScope === "multiple" && (
                <div className="sm:col-span-2">
                  <Label className="mb-1 block">Select Vendors *</Label>
                  <VendorMultiSelect
                    selectedIds={selectedVendorIds}
                    onChange={(ids) => {
                      setValue("vendorIds", ids, { shouldValidate: true });
                      clearVendorDependentSelections();
                    }}
                    initialSelectedVendors={deal?.vendorIds ?? []}
                  />
                  {errors.vendorIds && (
                    <p className="mt-1 text-xs text-destructive">{errors.vendorIds.message}</p>
                  )}
                </div>
              )}

              {/* ================= BOGO DEAL FLOW ================= */}
              {isBogo && (
                <div className="sm:col-span-2 space-y-3 rounded-lg border border-navy/20 bg-navy/5 p-3.5">
                  <p className="text-xs font-semibold text-navy">
                    BOGO Configuration (Applies to a specific vendor item)
                  </p>
                  {needsVendorFirst ? (
                    <p className="text-xs text-muted-foreground">
                      Select a vendor above to load their products.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <Label className="text-xs">Item to Buy *</Label>
                        <select {...register("bogoBuyProductId")} className={`${selectClass} mt-1`}>
                          <option value="">Select item customer buys...</option>
                          {vendorProducts.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name} (Rs. {p.price})
                            </option>
                          ))}
                        </select>
                        {errors.bogoBuyProductId && (
                          <p className="mt-1 text-xs text-destructive">{errors.bogoBuyProductId.message}</p>
                        )}
                        {selectedBuyProduct && (
                          <div className="mt-2">
                            {renderVariations(selectedBuyProduct, `buy:${selectedBuyProduct._id}`)}
                          </div>
                        )}
                      </div>
                      <div>
                        <Label className="text-xs">Buy Qty</Label>
                        <Input type="number" min="1" {...register("bogoBuyQty")} className="mt-1" />
                      </div>

                      <div className="sm:col-span-2">
                        <Label className="text-xs">Free Item to Give *</Label>
                        <select {...register("bogoFreeProductId")} className={`${selectClass} mt-1`}>
                          <option value="">Select free item...</option>
                          {vendorProducts.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name} (Rs. {p.price})
                            </option>
                          ))}
                        </select>
                        {errors.bogoFreeProductId && (
                          <p className="mt-1 text-xs text-destructive">{errors.bogoFreeProductId.message}</p>
                        )}
                        {selectedFreeProduct && (
                          <div className="mt-2">
                            {renderVariations(selectedFreeProduct, `free:${selectedFreeProduct._id}`)}
                          </div>
                        )}
                      </div>
                      <div>
                        <Label className="text-xs">Free Qty</Label>
                        <Input type="number" min="1" {...register("bogoGetQty")} className="mt-1" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= COMBO DEAL FLOW ================= */}
              {isCombo && (
                <div className="sm:col-span-2 space-y-3 rounded-lg border border-navy/20 bg-navy/5 p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-navy">Combo Deal Items &amp; Pricing</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={needsVendorFirst}
                      onClick={() => setComboPickerOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {comboItems.length ? `Edit Items (${comboItems.length})` : "Select Combo Items"}
                    </Button>
                  </div>

                  {needsVendorFirst ? (
                    <p className="text-xs text-muted-foreground">
                      Select a vendor above to pick products for this combo.
                    </p>
                  ) : comboItems.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {comboItems.map((item) => (
                        <span
                          key={item.product}
                          className="inline-flex items-center gap-1 rounded-md bg-background px-2.5 py-1 text-xs font-medium border border-border"
                        >
                          {item.quantity}× {item.customItemName}
                          {item.allowedVariations?.length > 0 &&
                            ` (${item.allowedVariations.map((v) => v.selectedOption).join(", ")})`}
                          <button
                            type="button"
                            onClick={() =>
                              setComboItems((prev) =>
                                prev.filter((x) => x.product !== item.product),
                              )
                            }
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Click &quot;Select Combo Items&quot; to open the vendor product picker.
                    </p>
                  )}

                  {comboError && <p className="text-xs text-destructive">{comboError}</p>}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Original Price (PKR) *</Label>
                      <Input type="number" step="0.01" {...register("comboOriginalPrice")} className="mt-1" />
                    </div>
                    <div>
                      <Label className="text-xs">Discounted Combo Price (PKR) *</Label>
                      <Input type="number" step="0.01" {...register("comboDealPrice")} className="mt-1" />
                      {errors.comboDealPrice && (
                        <p className="mt-1 text-xs text-destructive">{errors.comboDealPrice.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STANDARD DISCOUNT & SCOPE FLOW ================= */}
              {!isBogo && !isCombo && (
                <>
                  {!isFreeDelivery && (
                    <>
                      <div>
                        <Label>Discount Type</Label>
                        <select {...register("discountType")} className={`${selectClass} mt-1`}>
                          <option value="percentage">Percentage (%)</option>
                          <option value="fixed_amount">Fixed Amount (PKR)</option>
                        </select>
                      </div>

                      <div>
                        <Label>Discount Value *</Label>
                        <Input type="number" step="0.01" {...register("discountValue")} className="mt-1" />
                        {errors.discountValue && (
                          <p className="mt-1 text-xs text-destructive">{errors.discountValue.message}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div className="sm:col-span-2">
                    <Label>Applies To</Label>
                    <select {...register("appliesTo")} className={`${selectClass} mt-1`}>
                      <option value="all_items">All Items</option>
                      <option value="category">Specific Category / Sub-Category</option>
                      <option value="specific_items">Specific Product(s)</option>
                    </select>
                  </div>

                  {appliesTo === "category" && (
                    <div className="sm:col-span-2 rounded-lg border border-border p-3">
                      <Label className="mb-2 block text-xs">
                        Select Category / Sub-Category (from selected vendor&apos;s products)
                      </Label>
                      {needsVendorFirst ? (
                        <p className="text-xs text-muted-foreground">
                          Select a vendor above to load their product categories.
                        </p>
                      ) : vendorCategoryOptions.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No categories found for this vendor&apos;s products.
                        </p>
                      ) : (
                        <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                          {vendorCategoryOptions.map((opt) => {
                            const checked = selectedCatNames.includes(opt.label);
                            return (
                              <button
                                type="button"
                                key={opt.label}
                                onClick={() =>
                                  toggleArrayField("applicableCategoryNames", selectedCatNames, opt.label)
                                }
                                className={`rounded-full border px-3 py-1 text-xs ${
                                  checked
                                    ? "border-navy bg-navy text-white"
                                    : "border-border bg-background text-foreground"
                                }`}
                                title={opt.kind}
                              >
                                {opt.label}{" "}
                                <span className="opacity-70 text-[10px]">({opt.kind})</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {appliesTo === "specific_items" && (
                    <div className="sm:col-span-2 rounded-lg border border-border p-3">
                      <Label className="mb-2 block text-xs">
                        Select Product(s) ({vendorProducts.length} available for selected vendor)
                      </Label>
                      {needsVendorFirst ? (
                        <p className="text-xs text-muted-foreground">
                          Select a vendor above to load their products.
                        </p>
                      ) : vendorProducts.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          This vendor has no products yet.
                        </p>
                      ) : (
                        <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                          {vendorProducts.map((p) => {
                            const checked = selectedProds.includes(p._id);
                            return (
                              <button
                                type="button"
                                key={p._id}
                                onClick={() =>
                                  toggleArrayField("applicableProducts", selectedProds, p._id)
                                }
                                className={`rounded-full border px-3 py-1 text-xs ${
                                  checked
                                    ? "border-navy bg-navy text-white"
                                    : "border-border bg-background text-foreground"
                                }`}
                              >
                                {p.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {selectedProducts.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <Label className="block text-xs">Variations this offer applies to</Label>
                          {selectedProducts.map((p) => renderVariations(p))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="sm:col-span-2">
                <Label>Description</Label>
                <Textarea {...register("description")} placeholder="Brief deal description..." className="mt-1" />
              </div>

              <div>
                <Label>Banner Image URL</Label>
                <Input {...register("dealBanner")} placeholder="https://…" className="mt-1" />
                {errors.dealBanner && <p className="mt-1 text-xs text-destructive">{errors.dealBanner.message}</p>}
              </div>

              <div>
                <Label>App Display Placement</Label>
                <select {...register("placement")} className={`${selectClass} mt-1`}>
                  {PLACEMENTS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Start Date *</Label>
                <Input type="date" {...register("startDate")} className="mt-1" />
                {errors.startDate && <p className="mt-1 text-xs text-destructive">{errors.startDate.message}</p>}
              </div>

              <div>
                <Label>Start Time</Label>
                <Input type="time" {...register("startTime")} className="mt-1" />
              </div>

              <div>
                <Label>End Date *</Label>
                <Input type="date" {...register("endDate")} className="mt-1" />
                {errors.endDate && <p className="mt-1 text-xs text-destructive">{errors.endDate.message}</p>}
              </div>

              <div>
                <Label>End Time</Label>
                <Input type="time" {...register("endTime")} className="mt-1" />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 sm:col-span-2">
                <Label className="mb-0">Active</Label>
                <Switch checked={isActive} onCheckedChange={(v) => setValue("isActive", v)} />
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 rounded-none border-t bg-transparent px-0 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-navy">
                {isSubmitting ? "Saving…" : deal ? "Save Changes" : "Create Deal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ComboItemsPickerModal
        open={comboPickerOpen}
        onOpenChange={setComboPickerOpen}
        products={vendorProducts}
        selectedItems={comboItems}
        onConfirm={(items, totalOriginal) => {
          setComboItems(items);
          setComboError("");
          setValue("comboOriginalPrice", totalOriginal);
        }}
      />
    </>
  );
}
