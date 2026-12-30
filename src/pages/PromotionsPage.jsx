import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Tag,
  Megaphone,
  Percent,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CouponFormDialog } from "@/components/promotions/CouponFormDialog.jsx";
import { CampaignFormDialog } from "@/components/promotions/CampaignFormDialog.jsx";
import { DealFormDialog } from "@/components/promotions/DealFormDialog.jsx";
import {
  useCoupons,
  useCreateCoupon,
  useUpdateCoupon,
  useDeleteCoupon,
} from "@/hooks/useCoupons";
import {
  useCampaigns,
  useCreateCampaign,
  useUpdateCampaign,
  useToggleCampaign,
  useDeleteCampaign,
} from "@/hooks/useCampaigns";
import {
  useDeals,
  useCreateDeal,
  useUpdateDeal,
  useToggleDeal,
  useDeleteDeal,
} from "@/hooks/useDeals";

const CURRENCY = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

const COUPON_TYPE_LABEL = {
  percentage: "% Off",
  fixed: "Fixed Off",
  free_delivery: "Free Delivery",
  cashback: "Cashback",
};

const PLACEMENT_LABEL = {
  home_banner: "Home Banner",
  deals_section: "Deals Section",
  category_listing: "Category Listing",
  product_listing: "Product Listing",
};

function isExpired(endDate) {
  if (!endDate) return false;
  return new Date(endDate) < new Date();
}

function formatCouponValue(c) {
  if (c.type === "free_delivery") return "Free Delivery";
  if (c.type === "percentage" || c.type === "cashback") return `${c.value}% off`;
  return `${CURRENCY.format(c.value)} off`;
}

function formatVendorScope(item) {
  if (item.vendorScope === "all" || (!item.vendorId && !(item.vendorIds?.length > 0))) {
    return "All Vendors";
  }
  if (item.vendorScope === "multiple" || item.vendorIds?.length > 0) {
    return `${item.vendorIds?.length || 0} Vendors`;
  }
  return item.vendorId?.businessName || "Single Vendor";
}

function formatOfferSummary(item) {
  const offer = item.offerDetails || {};
  if (offer.dealTitle) return offer.dealTitle;
  if (offer.discountType === "percentage" && offer.discountValue) {
    return `${offer.discountValue}% OFF`;
  }
  if (offer.discountType === "fixed_amount" && offer.discountValue) {
    return `${CURRENCY.format(offer.discountValue)} OFF`;
  }
  if (offer.dealPrice) return `Special ${CURRENCY.format(offer.dealPrice)}`;
  return (item.dealType || item.campaignType || "Promo").replace(/_/g, " ");
}

function DealsTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const { data, isLoading } = useDeals({
    search,
    isActive: statusFilter === "all" ? undefined : statusFilter === "active" ? "true" : "false",
    includeExpired: "true",
    page,
    limit: 6,
  });
  const deals = data?.deals ?? [];
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  const createMutation = useCreateDeal();
  const updateMutation = useUpdateDeal();
  const toggleMutation = useToggleDeal();
  const deleteMutation = useDeleteDeal();

  function handleSubmit(payload) {
    setFeedback({ type: "", message: "" });
    const onError = (err) =>
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || err?.message || "Failed to save deal",
      });

    if (editing) {
      updateMutation.mutate(
        { id: editing._id, payload },
        {
          onSuccess: () => {
            setFormOpen(false);
            setFeedback({ type: "success", message: "Deal updated successfully." });
          },
          onError,
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          setFormOpen(false);
          setFeedback({ type: "success", message: "Deal created successfully." });
        },
        onError,
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search deals…"
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {["all", "active", "inactive"].map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === s
                  ? "bg-navy text-white"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
              }`}
            >
              {s}
            </button>
          ))}
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>
        <Button
          className="bg-navy"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Deal
        </Button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No deals found.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {deals.map((d) => {
              const expired = isExpired(d.endDate);
              const effectivelyActive = d.isActive && !expired;
              return (
                <Card key={d._id} className="overflow-hidden">
                  <div className="flex h-28 items-center justify-center bg-secondary">
                    {d.dealBanner ? (
                      <img
                        src={d.dealBanner}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <Percent className="h-7 w-7 text-muted-foreground" />
                    )}
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {d.dealName}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-navy">
                          {formatOfferSummary(d)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {d.description || d.vendorId?.businessName || "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Switch
                          checked={effectivelyActive}
                          disabled={expired || toggleMutation.isPending}
                          onCheckedChange={() => toggleMutation.mutate(d._id)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditing(d);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => setDeleteTarget(d)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          expired
                            ? "destructive"
                            : d.isActive
                              ? "success"
                              : "secondary"
                        }
                      >
                        {expired ? "Expired" : d.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {(d.dealType || "deal").replace(/_/g, " ")}
                      </Badge>
                      {d.placement && (
                        <Badge variant="navy">
                          {PLACEMENT_LABEL[d.placement] || d.placement}
                        </Badge>
                      )}
                      <Badge variant="secondary">{formatVendorScope(d)}</Badge>
                    </div>
                    <p className="mt-2.5 text-[11px] text-muted-foreground">
                      {new Date(d.startDate).toLocaleDateString()} –{" "}
                      {new Date(d.endDate).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              Page {data?.page ?? 1} of {data?.totalPages ?? 1} · {data?.total ?? 0} deals
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= (data?.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <DealFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        deal={editing}
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.dealName}?`}
        description="This deal will be removed immediately. This can't be undone."
        onConfirm={() =>
          deleteMutation.mutate(deleteTarget._id, {
            onSuccess: () => {
              setDeleteTarget(null);
              setFeedback({ type: "success", message: "Deal deleted." });
            },
          })
        }
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

function CampaignsTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const { data, isLoading } = useCampaigns({
    search,
    isActive: statusFilter === "all" ? undefined : statusFilter === "active" ? "true" : "false",
    includeExpired: "true",
    page,
    limit: 6,
  });
  const campaigns = data?.campaigns ?? [];
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  const createMutation = useCreateCampaign();
  const updateMutation = useUpdateCampaign();
  const toggleMutation = useToggleCampaign();
  const deleteMutation = useDeleteCampaign();

  function handleSubmit(payload) {
    setFeedback({ type: "", message: "" });
    const onError = (err) =>
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || err?.message || "Failed to save campaign",
      });

    if (editing) {
      updateMutation.mutate(
        { id: editing._id, payload },
        {
          onSuccess: () => {
            setFormOpen(false);
            setFeedback({ type: "success", message: "Campaign updated successfully." });
          },
          onError,
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          setFormOpen(false);
          setFeedback({ type: "success", message: "Campaign created successfully." });
        },
        onError,
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search campaigns…"
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {["all", "active", "inactive"].map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === s
                  ? "bg-navy text-white"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
              }`}
            >
              {s}
            </button>
          ))}
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>
        <Button
          className="bg-navy"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Campaign
        </Button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No campaigns found.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {campaigns.map((c) => {
              const expired = isExpired(c.endDate);
              const effectivelyActive = c.isActive && !expired;
              const banner = c.campaignBanner || c.bannerImage;
              const title = c.campaignName || c.title || "Untitled Campaign";
              const typeLabel = (c.campaignType || c.type || "campaign").replace(/_/g, " ");
              const audienceLabel = (c.eligibleCustomers || c.targetAudience || "all").replace(/_/g, " ");

              return (
                <Card key={c._id} className="overflow-hidden">
                  <div className="flex h-32 items-center justify-center bg-secondary">
                    {banner ? (
                      <img
                        src={banner}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <Megaphone className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {title}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-navy">
                          {formatOfferSummary(c)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {c.description || c.vendorId?.businessName || "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Switch
                          checked={effectivelyActive}
                          disabled={expired || toggleMutation.isPending}
                          onCheckedChange={() => toggleMutation.mutate(c._id)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditing(c);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => setDeleteTarget(c)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          expired
                            ? "destructive"
                            : c.isActive
                              ? "success"
                              : "secondary"
                        }
                      >
                        {expired ? "Expired" : c.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {typeLabel}
                      </Badge>
                      <Badge variant="navy" className="capitalize">
                        {PLACEMENT_LABEL[c.placement] || audienceLabel}
                      </Badge>
                      <Badge variant="secondary">{formatVendorScope(c)}</Badge>
                    </div>
                    <p className="mt-2.5 text-[11px] text-muted-foreground">
                      {new Date(c.startDate).toLocaleDateString()} –{" "}
                      {new Date(c.endDate).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              Page {data?.page ?? 1} of {data?.totalPages ?? 1} · {data?.total ?? 0} campaigns
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= (data?.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editing}
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.campaignName || deleteTarget?.title}?`}
        description="This campaign will be removed immediately. This can't be undone."
        onConfirm={() =>
          deleteMutation.mutate(deleteTarget._id, {
            onSuccess: () => {
              setDeleteTarget(null);
              setFeedback({ type: "success", message: "Campaign deleted." });
            },
          })
        }
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

function CouponsTab() {
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useCoupons({ search, limit: 20 });
  const coupons = data?.coupons ?? [];

  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();
  const deleteMutation = useDeleteCoupon();

  function handleSubmit(payload) {
    if (editing) {
      updateMutation.mutate(
        { id: editing._id, payload },
        { onSuccess: () => setFormOpen(false) },
      );
    } else {
      createMutation.mutate(payload, { onSuccess: () => setFormOpen(false) });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search coupon codes…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          className="bg-navy"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Coupon
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No coupons found.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => {
            const expired = isExpired(c.endDate);
            return (
              <Card key={c._id} className="relative overflow-hidden">
                <div className="absolute right-3 top-3 flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      setEditing(c);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setDeleteTarget(c)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
                <CardContent className="p-5">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-navy/10 text-navy">
                    <Tag className="h-4.5 w-4.5" />
                  </div>
                  <p className="font-display text-base font-semibold tracking-wide text-foreground">
                    {c.code}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {formatCouponValue(c)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={
                        expired
                          ? "destructive"
                          : c.isActive
                            ? "success"
                            : "secondary"
                      }
                    >
                      {expired ? "Expired" : c.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant="secondary">{COUPON_TYPE_LABEL[c.type]}</Badge>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {c.usedCount} used{c.usageLimit ? ` / ${c.usageLimit}` : ""} · min{" "}
                    {CURRENCY.format(c.minOrderAmount)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CouponFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        coupon={editing}
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.code}?`}
        description="This coupon will stop working immediately. This can't be undone."
        onConfirm={() =>
          deleteMutation.mutate(deleteTarget._id, {
            onSuccess: () => setDeleteTarget(null),
          })
        }
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default function PromotionsPage() {
  return (
    <Tabs defaultValue="deals">
      <TabsList>
        <TabsTrigger value="deals">Deals</TabsTrigger>
        <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
        <TabsTrigger value="coupons">Coupons</TabsTrigger>
      </TabsList>
      <TabsContent value="deals">
        <DealsTab />
      </TabsContent>
      <TabsContent value="campaigns">
        <CampaignsTab />
      </TabsContent>
      <TabsContent value="coupons">
        <CouponsTab />
      </TabsContent>
    </Tabs>
  );
}
