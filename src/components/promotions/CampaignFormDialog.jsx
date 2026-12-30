import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

const CAMPAIGN_TYPES = [
  { value: "discount_deal", label: "Discount Campaign" },
  { value: "flash_deal", label: "Flash Sale" },
  { value: "free_delivery", label: "Free Delivery" },
  { value: "combo_deal", label: "Combo Offer" },
  { value: "bogo_deal", label: "Buy 1 Get 1" },
  { value: "payment_card_deal", label: "Card / Wallet Promo" },
  { value: "custom_deal", label: "Custom Campaign" },
];

const PLACEMENTS = [
  { value: "home_banner", label: "Home Screen Banner" },
  { value: "deals_section", label: "Deals Section" },
  { value: "category_listing", label: "Category Listing" },
  { value: "product_listing", label: "Product Listing" },
];

const schema = z
  .object({
    campaignName: z.string().trim().min(2, "Campaign title is required"),
    campaignType: z.enum([
      "flash_deal",
      "discount_deal",
      "bogo_deal",
      "combo_deal",
      "free_delivery",
      "payment_card_deal",
      "custom_deal",
    ]),
    vendorScope: z.enum(["all", "multiple", "single"]).default("all"),
    vendorId: z.string().optional(),
    vendorIds: z.array(z.string()).optional(),
    description: z.string().optional(),
    campaignBanner: z
      .union([z.string().url("Enter a valid image URL"), z.literal("")])
      .optional(),
    placement: z.enum([
      "home_banner",
      "deals_section",
      "category_listing",
      "product_listing",
    ]),
    discountType: z.enum(["percentage", "fixed_amount"]),
    discountValue: z.coerce.number().min(0, "Discount value cannot be negative"),
    appliesTo: z.enum(["all_items", "category", "specific_items"]),
    applicableCategories: z.array(z.string()).optional(),
    applicableProducts: z.array(z.string()).optional(),
    eligibleCustomers: z.enum(["all", "new_customers", "existing_customers"]),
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
      if (data.discountType === "percentage" && data.discountValue > 100) return false;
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

function toFormValues(campaign) {
  if (!campaign) {
    const today = new Date().toISOString().slice(0, 10);
    const nextTwoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return {
      campaignName: "",
      campaignType: "discount_deal",
      vendorScope: "all",
      vendorId: "",
      vendorIds: [],
      description: "",
      campaignBanner: "",
      placement: "home_banner",
      discountType: "percentage",
      discountValue: 10,
      appliesTo: "all_items",
      applicableCategories: [],
      applicableProducts: [],
      eligibleCustomers: "all",
      startDate: today,
      startTime: "00:00",
      endDate: nextTwoWeeks,
      endTime: "23:59",
      isActive: true,
    };
  }
  const inferredScope =
    campaign.vendorScope ||
    (campaign.vendorIds?.length > 0 ? "multiple" : campaign.vendorId ? "single" : "all");

  return {
    campaignName: campaign.campaignName ?? campaign.title ?? "",
    campaignType: campaign.campaignType ?? "discount_deal",
    vendorScope: inferredScope,
    vendorId: campaign.vendorId?._id ?? campaign.vendorId ?? "",
    vendorIds: (campaign.vendorIds ?? []).map((v) => v?._id || v),
    description: campaign.description ?? "",
    campaignBanner: campaign.campaignBanner ?? campaign.bannerImage ?? "",
    placement: campaign.placement ?? "home_banner",
    discountType: campaign.offerDetails?.discountType ?? "percentage",
    discountValue: campaign.offerDetails?.discountValue ?? 0,
    appliesTo: campaign.appliesTo ?? "all_items",
    applicableCategories: (campaign.applicableCategories ?? []).map((c) => c?._id || c),
    applicableProducts: (campaign.applicableProducts ?? []).map(
      (p) => p?.product?._id || p?.product || p?._id || p,
    ),
    eligibleCustomers: campaign.eligibleCustomers ?? "all",
    startDate: toDateInput(campaign.startDate),
    startTime: campaign.startTime ?? "00:00",
    endDate: toDateInput(campaign.endDate),
    endTime: campaign.endTime ?? "23:59",
    isActive: campaign.isActive ?? true,
  };
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
  onSubmit,
  isSubmitting,
}) {
  const { data: vendorData } = useVendors({ limit: 100 });
  const { data: categoryData } = useCategories({ limit: 100 });
  const { data: productData } = useProducts({ limit: 100 });

  const vendors = vendorData?.vendors ?? [];
  const categories = categoryData?.categories ?? [];
  const products = productData?.products ?? [];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(campaign),
  });

  useEffect(() => {
    reset(toFormValues(campaign));
  }, [campaign, open, reset]);

  const isActive = watch("isActive");
  const vendorScope = watch("vendorScope");
  const selectedVendorIds = watch("vendorIds") || [];
  const appliesTo = watch("appliesTo");
  const selectedCats = watch("applicableCategories") || [];
  const selectedProds = watch("applicableProducts") || [];

  function toggleArrayField(fieldName, currentArr, id) {
    const exists = currentArr.includes(id);
    setValue(
      fieldName,
      exists ? currentArr.filter((x) => x !== id) : [...currentArr, id],
    );
  }

  function submit(values) {
    onSubmit({
      campaignName: values.campaignName,
      campaignType: values.campaignType,
      vendorScope: values.vendorScope,
      vendorId: values.vendorScope === "single" ? values.vendorId : null,
      vendorIds: values.vendorScope === "multiple" ? values.vendorIds : [],
      description: values.description || "",
      campaignBanner: values.campaignBanner || "",
      placement: values.placement,
      eligibleCustomers: values.eligibleCustomers,
      appliesTo: values.appliesTo,
      applicableCategories:
        values.appliesTo === "category" ? values.applicableCategories : [],
      applicableProducts:
        values.appliesTo === "specific_items"
          ? (values.applicableProducts || []).map((id) => ({ product: id, quantity: 1 }))
          : [],
      offerDetails: {
        dealTitle:
          values.discountType === "percentage"
            ? `${values.discountValue}% OFF`
            : `Rs. ${values.discountValue} OFF`,
        offerType:
          values.campaignType === "free_delivery"
            ? "free_delivery"
            : values.discountType === "percentage"
              ? "percentage_discount"
              : "fixed_discount",
        discountType: values.discountType,
        discountValue: Number(values.discountValue),
      },
      startDate: new Date(`${values.startDate}T${values.startTime || "00:00"}`).toISOString(),
      endDate: new Date(`${values.endDate}T${values.endTime || "23:59"}`).toISOString(),
      startTime: values.startTime || "00:00",
      endTime: values.endTime || "23:59",
      isActive: values.isActive,
    });
  }

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" onClose={() => onOpenChange(false)}>
        <DialogHeader>
          <DialogTitle>{campaign ? "Edit Campaign" : "Add Campaign"}</DialogTitle>
          <DialogDescription>
            Configure promotional campaigns, discount rules, schedule, and app placement.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(submit)}
          className="max-h-[70vh] space-y-4 overflow-y-auto pr-1 scrollbar-thin"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Campaign Title *</Label>
              <Input {...register("campaignName")} placeholder="Weekend Free Delivery" className="mt-1" />
              {errors.campaignName && (
                <p className="mt-1 text-xs text-destructive">{errors.campaignName.message}</p>
              )}
            </div>

            <div>
              <Label>Vendor Scope *</Label>
              <select {...register("vendorScope")} className={`${selectClass} mt-1`}>
                <option value="all">All Vendors (Platform-wide)</option>
                <option value="multiple">Multiple Selected Vendors</option>
                <option value="single">Single Vendor</option>
              </select>
            </div>

            <div>
              <Label>Campaign Type *</Label>
              <select {...register("campaignType")} className={`${selectClass} mt-1`}>
                {CAMPAIGN_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {vendorScope === "single" && (
              <div className="sm:col-span-2">
                <Label>Select Vendor *</Label>
                <select {...register("vendorId")} className={`${selectClass} mt-1`}>
                  <option value="">Select Vendor...</option>
                  {vendors.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.businessName || v.name}
                    </option>
                  ))}
                </select>
                {errors.vendorId && (
                  <p className="mt-1 text-xs text-destructive">{errors.vendorId.message}</p>
                )}
              </div>
            )}

            {vendorScope === "multiple" && (
              <div className="sm:col-span-2">
                <Label className="mb-1 block">Select Vendors *</Label>
                <VendorMultiSelect
                  selectedIds={selectedVendorIds}
                  onChange={(ids) => setValue("vendorIds", ids, { shouldValidate: true })}
                  initialSelectedVendors={campaign?.vendorIds ?? []}
                />
                {errors.vendorIds && (
                  <p className="mt-1 text-xs text-destructive">{errors.vendorIds.message}</p>
                )}
              </div>
            )}

            <div className="sm:col-span-2">
              <Label>Description</Label>
              <Textarea {...register("description")} placeholder="Short details about this campaign" className="mt-1" />
            </div>

            <div>
              <Label>Banner Image URL</Label>
              <Input {...register("campaignBanner")} placeholder="https://…" className="mt-1" />
              {errors.campaignBanner && (
                <p className="mt-1 text-xs text-destructive">{errors.campaignBanner.message}</p>
              )}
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

            <div>
              <Label>Applies To</Label>
              <select {...register("appliesTo")} className={`${selectClass} mt-1`}>
                <option value="all_items">All Items</option>
                <option value="category">Specific Categories</option>
                <option value="specific_items">Specific Products</option>
              </select>
            </div>

            <div>
              <Label>Audience</Label>
              <select {...register("eligibleCustomers")} className={`${selectClass} mt-1`}>
                <option value="all">All Customers</option>
                <option value="new_customers">New Customers</option>
                <option value="existing_customers">Existing Customers</option>
              </select>
            </div>

            {appliesTo === "category" && (
              <div className="sm:col-span-2 rounded-lg border border-border p-3">
                <Label className="mb-2 block text-xs">Select Applicable Categories</Label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const checked = selectedCats.includes(c._id);
                    return (
                      <button
                        type="button"
                        key={c._id}
                        onClick={() => toggleArrayField("applicableCategories", selectedCats, c._id)}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          checked
                            ? "border-navy bg-navy text-white"
                            : "border-border bg-background text-foreground"
                        }`}
                      >
                        {c.categoryName || c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {appliesTo === "specific_items" && (
              <div className="sm:col-span-2 rounded-lg border border-border p-3">
                <Label className="mb-2 block text-xs">Select Applicable Products</Label>
                <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                  {products.map((p) => {
                    const checked = selectedProds.includes(p._id);
                    return (
                      <button
                        type="button"
                        key={p._id}
                        onClick={() => toggleArrayField("applicableProducts", selectedProds, p._id)}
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
              </div>
            )}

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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-navy">
              {isSubmitting ? "Saving…" : campaign ? "Save Changes" : "Create Campaign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
