import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PackageFields } from "@/components/vendors/PackageFields";
import { useSaveVendor } from "@/hooks/useVendors";
import { getErrorMessage } from "@/api/vendors";
import { hasValidPackageDates, packageFormValues, packagePayload } from "@/lib/packages";

/** Render with key={vendor._id} so each vendor starts from its own values. */
export function VendorPackageDialog({ vendor, onClose }) {
  const [values, setValues] = useState(() => packageFormValues(vendor));
  const saveMutation = useSaveVendor();
  const datesValid = hasValidPackageDates(values);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Package for {vendor.businessName || "vendor"}</DialogTitle>
        </DialogHeader>

        <PackageFields
          value={values}
          onChange={setValues}
          error={datesValid ? null : "End date must be on or after the start date"}
        />
        {saveMutation.isError && (
          <p role="alert" className="text-xs text-destructive">
            {getErrorMessage(saveMutation.error)}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="bg-navy"
            disabled={!datesValid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate(
                { id: vendor._id, data: packagePayload(values) },
                { onSuccess: onClose },
              )
            }
          >
            {saveMutation.isPending ? "Saving..." : "Save Package"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
