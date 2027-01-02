// The three plans a vendor can be on. Values match the backend's Vendor.package.
export const PACKAGES = [
  { value: "basic", label: "Basic", variant: "warning" },
  { value: "premium", label: "Premium", variant: "success" },
  { value: "featured", label: "Featured", variant: "navy" },
];

export const getPackage = (value) =>
  PACKAGES.find((p) => p.value === value) ?? PACKAGES[0];

const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

/** Vendor record -> values for the package form fields. */
export function packageFormValues(vendor) {
  const details = vendor?.packageDetails;
  return {
    packageName: getPackage(vendor?.package).value,
    startDate: toDateInput(details?.startDate),
    endDate: toDateInput(details?.endDate),
    isPaid: details?.isPaid ?? false,
  };
}

/** Package form values -> fields for the backend. */
export function packagePayload({ packageName, startDate, endDate, isPaid }) {
  return { package: packageName, packageDetails: { startDate, endDate, isPaid } };
}

export const hasValidPackageDates = ({ startDate, endDate }) =>
  !startDate || !endDate || endDate >= startDate;

/** The end date is included in the plan. */
export function isPackageExpired(vendor) {
  const end = toDateInput(vendor?.packageDetails?.endDate);
  return !!end && end < new Date().toISOString().slice(0, 10);
}
