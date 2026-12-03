import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Building2, Save } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  useCreateCooperative,
  type CreateCooperativeInput,
} from "@/hooks/cooperatives/useCooperatives";
import {
  useUpdateCooperativeProfile,
  type CooperativeProfile,
} from "@/hooks/cooperatives/useCooperativeProfile";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { MambuBranchField } from "@/components/mambu/MambuBranchField";
import { CoreFieldsConfirmDialog } from "@/components/cooperatives/CoreFieldsConfirmDialog";
import {
  COOP_TYPES,
  SECTOR_OPTIONS,
  isConsistent,
  sectorForType,
  sectorsForType,
  typeForSector,
} from "@/lib/coop-classification";

const GEO_CLASSIF = ["Urban", "Rural"] as const;
const COOP_STATUS = ["Active", "Inactive", "Suspended"] as const;
const ACCOUNTING_YEAR = ["calendar", "fiscal"] as const;
const ESWATINI_REGIONS = ["Hhohho", "Lubombo", "Manzini", "Shiselweni"] as const;

const georeferenceRegex = /^-?\d{1,3}(\.\d+)?,-?\d{1,3}(\.\d+)?$/;

const profileSchema = z
  .object({
    name: z.string().min(2, "coopProfile.errors.nameMin"),
    institution_type: z.enum(COOP_TYPES),
    reg_no: z
      .string()
      .min(1, "coopProfile.errors.regNoRequired")
      .max(30, "coopProfile.errors.regNoMax"),
    tin: z.string().max(20, "coopProfile.errors.tinMax").optional().or(z.literal("")),
    address: z.string().max(255).optional().or(z.literal("")),
    postal_address: z.string().max(255).optional().or(z.literal("")),
    georeference: z
      .string()
      .regex(georeferenceRegex, "coopProfile.errors.georeferenceFormat")
      .optional()
      .or(z.literal("")),
    region: z.enum(ESWATINI_REGIONS),
    geographic_classif: z.enum(GEO_CLASSIF),
    phone: z.string().max(30).optional().or(z.literal("")),
    sector: z.string().min(1, "coopProfile.errors.sectorRequired"),
    sector_other: z
      .string()
      .max(100, "coopProfile.errors.sectorOtherMax")
      .optional()
      .or(z.literal("")),
    status: z.enum(COOP_STATUS),
    registered_on: z.string().min(1, "coopProfile.errors.registeredOnRequired"),
    accounting_year: z.enum(ACCOUNTING_YEAR),
    mambu_branch_id: z.string().max(64).optional().or(z.literal("")),
  })
  .refine((v) => isConsistent(v.institution_type, v.sector), {
    path: ["sector"],
    message: "coopProfile.errors.typeSectorMismatch",
  })
  .refine((v) => v.sector !== "other" || !!v.sector_other?.trim(), {
    path: ["sector_other"],
    message: "coopProfile.errors.sectorOtherRequired",
  });

// TIN and both addresses are optional on an existing profile (older records have none) but
// mandatory when an apex registers a new cooperative.
const registerSchema = profileSchema
  .refine((v) => !!v.tin?.trim(), {
    path: ["tin"],
    message: "coopProfile.errors.tinRequired",
  })
  .refine((v) => !!v.address?.trim(), {
    path: ["address"],
    message: "coopProfile.errors.addressRequired",
  })
  .refine((v) => !!v.postal_address?.trim(), {
    path: ["postal_address"],
    message: "coopProfile.errors.postalAddressRequired",
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

interface CooperativeProfileFormProps {
  existing?: CooperativeProfile | null;
  onSuccess?: () => void;
}

export const CooperativeProfileForm: React.FC<CooperativeProfileFormProps> = ({
  existing,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const createMut = useCreateCooperative();
  const updateMut = useUpdateCooperativeProfile();
  const isEditing = !!existing;
  // The type decides the reporting forms: it is fixed once the cooperative has submitted data.
  const typeLocked = isEditing && !!existing?.has_submissions;
  // A recorded TIN is fixed; an older cooperative registered without one can still add it.
  const tinLocked = isEditing && !!existing?.tin?.trim();

  const [regNoError, setRegNoError] = useState<string | null>(null);
  // Name, registration number and TIN can't change once the cooperative exists, so the
  // apex confirms them before it is created.
  const [pendingCreate, setPendingCreate] = useState<CreateCooperativeInput | null>(null);

  const form = useForm<ProfileFormValues, unknown, ProfileFormValues>({
    resolver: zodResolver(isEditing ? profileSchema : registerSchema),
    defaultValues: {
      name: existing?.name ?? "",
      institution_type: (existing?.institution_type as (typeof COOP_TYPES)[number]) ?? "sacco",
      reg_no: existing?.reg_no ?? "",
      tin: existing?.tin ?? "",
      address: existing?.address ?? "",
      postal_address: existing?.postal_address ?? "",
      georeference: existing?.georeference ?? "",
      region: (existing?.region as (typeof ESWATINI_REGIONS)[number]) ?? "Hhohho",
      geographic_classif: (existing?.geographic_classif as (typeof GEO_CLASSIF)[number]) ?? "Urban",
      phone: existing?.phone ?? "",
      sector: existing?.sector || sectorForType(existing?.institution_type ?? "sacco"),
      sector_other: existing?.sector_other ?? "",
      status: (existing?.status as (typeof COOP_STATUS)[number]) ?? "Active",
      registered_on: existing?.registered_on ?? "",
      accounting_year:
        (existing?.accounting_year as (typeof ACCOUNTING_YEAR)[number]) ?? "calendar",
      mambu_branch_id: "",
    },
  });

  const onSubmit = ({ mambu_branch_id, ...values }: ProfileFormValues) => {
    setRegNoError(null);
    const payload = {
      ...values,
      tin: values.tin || undefined,
      address: values.address || undefined,
      postal_address: values.postal_address || undefined,
      georeference: values.georeference || undefined,
      phone: values.phone || undefined,
      sector_other: values.sector === "other" ? values.sector_other?.trim() : undefined,
    };

    if (isEditing && existing) {
      // Name and registration number are fixed once the cooperative is registered.
      const { name: _name, reg_no: _regNo, tin, ...editable } = payload;
      updateMut.mutate(
        { id: existing.id, ...editable, ...(tinLocked ? {} : { tin }) },
        {
          onSuccess: () => {
            toast.success(t("coopProfile.toast.profileUpdated"));
            onSuccess?.();
          },
          onError: (err) => {
            const msg = String(err);
            if (msg.includes("reg_no")) {
              setRegNoError(t("coopProfile.errors.regNoInUse"));
            }
            toast.error(t("coopProfile.toast.updateFailed"), { description: msg });
          },
        },
      );
    } else {
      const createPayload: CreateCooperativeInput = {
        name: payload.name,
        institution_type: payload.institution_type,
        reg_no: payload.reg_no,
        tin: payload.tin,
        address: payload.address,
        postal_address: payload.postal_address,
        georeference: payload.georeference,
        region: payload.region,
        geographic_classif: payload.geographic_classif,
        phone: payload.phone,
        sector: payload.sector,
        sector_other: payload.sector_other,
        status: payload.status,
        registered_on: payload.registered_on,
        accounting_year: payload.accounting_year,
        mambu_branch_id: mambu_branch_id?.trim() || undefined,
      };
      setPendingCreate(createPayload);
    }
  };

  const confirmCreate = () => {
    const createPayload = pendingCreate;
    setPendingCreate(null);
    if (createPayload) {
      createMut.mutate(createPayload, {
        onSuccess: () => {
          toast.success(t("coopProfile.toast.createdSuccessfully"));
          form.reset();
          onSuccess?.();
        },
        onError: (err) => {
          const msg = String(err);
          if (msg.includes("reg_no") || msg.includes("Registration number")) {
            setRegNoError(t("coopProfile.errors.regNoInUse"));
          }
          toast.error(t("coopProfile.toast.createFailed"), { description: msg });
        },
      });
    }
  };

  const isSubmitting = createMut.isPending || updateMut.isPending;

  return (
    <Card className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Building2 className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">
          {isEditing ? t("coopProfile.editProfileHeader") : t("coopProfile.registerNewHeader")}
        </h2>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("coopProfile.name")}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t("coopProfile.placeholderName")}
                    disabled={isEditing}
                    {...field}
                  />
                </FormControl>
                {isEditing && (
                  <p className="text-xs text-muted-foreground">
                    {t("coopProfile.coreFieldLocked")}
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="institution_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.institutionType")}</FormLabel>
                  <Select
                    onValueChange={(val) => {
                      field.onChange(val);
                      const derived = sectorForType(val);
                      form.setValue("sector", derived, { shouldValidate: true });
                    }}
                    defaultValue={field.value}
                    disabled={typeLocked}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderType")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COOP_TYPES.map((tName) => (
                        <SelectItem key={tName} value={tName}>
                          {t(`coopProfile.types.${tName}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {typeLocked && (
                    <p className="text-xs text-muted-foreground">
                      {t("coopProfile.typeLockedHint")}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reg_no"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.regNo")}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("coopProfile.placeholderRegNo")}
                      disabled={isEditing}
                      {...field}
                    />
                  </FormControl>
                  {isEditing && (
                    <p className="text-xs text-muted-foreground">
                      {t("coopProfile.coreFieldLocked")}
                    </p>
                  )}
                  {regNoError && (
                    <p className="text-sm font-medium text-destructive">{regNoError}</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="tin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {isEditing ? t("coopProfile.tinOptional") : t("coopProfile.tinLabel")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("coopProfile.placeholderTin")}
                      disabled={tinLocked}
                      {...field}
                    />
                  </FormControl>
                  {tinLocked && (
                    <p className="text-xs text-muted-foreground">{t("coopProfile.tinLocked")}</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.phoneOptional")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("coopProfile.placeholderPhone")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {isEditing
                    ? t("coopProfile.physicalAddressOptional")
                    : t("coopProfile.physicalAddressLabel")}
                </FormLabel>
                <FormControl>
                  <Textarea placeholder={t("coopProfile.placeholderPhysicalAddress")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="postal_address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {isEditing
                    ? t("coopProfile.postalAddressOptional")
                    : t("coopProfile.postalAddressLabel")}
                </FormLabel>
                <FormControl>
                  <Input placeholder={t("coopProfile.placeholderPostalAddress")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.region")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderSelect")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ESWATINI_REGIONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {t("memberRow.regions." + r)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sector"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.sector")}</FormLabel>
                  <Select
                    onValueChange={(val) => {
                      field.onChange(val);
                      if (typeLocked) return;
                      form.setValue(
                        "institution_type",
                        typeForSector(val, form.getValues("institution_type")),
                        { shouldValidate: true },
                      );
                    }}
                    value={field.value || sectorForType(form.watch("institution_type"))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderSector")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(typeLocked
                        ? sectorsForType(form.watch("institution_type"))
                        : SECTOR_OPTIONS
                      ).map((s) => (
                        <SelectItem key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {form.watch("sector") === "other" && (
            <FormField
              control={form.control}
              name="sector_other"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.sectorOtherLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("coopProfile.placeholderSectorOther")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="geographic_classif"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.geographicClassif")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderSelect")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {GEO_CLASSIF.map((g) => (
                        <SelectItem key={g} value={g}>
                          {t("memberRow.urbanRural." + g)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="accounting_year"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.accountingYear")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderSelect")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ACCOUNTING_YEAR.map((accYear) => (
                        <SelectItem key={accYear} value={accYear}>
                          {t("coopProfile.accountingYears." + accYear)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="georeference"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("coopProfile.georeferenceOptional")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("coopProfile.placeholderGeoreference")} {...field} />
                </FormControl>
                <FormDescription>{t("coopProfile.georeferenceDesc")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="registered_on"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.registeredOn")}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("coopProfile.status")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("coopProfile.placeholderSelect")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COOP_STATUS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t("coopProfile.statuses." + s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {!isEditing && (
            <FormField
              control={form.control}
              name="mambu_branch_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t("mambu.branchLabel", {
                      defaultValue: "Mambu branch (optional, search by name or ID)",
                    })}
                  </FormLabel>
                  <MambuBranchField value={field.value ?? ""} onChange={field.onChange} />
                  <FormDescription>
                    {t("mambu.branchHelp", {
                      defaultValue:
                        "Links this cooperative to its Mambu branch so its data can be synced. Leave empty if it is not in Mambu.",
                    })}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Spinner size="md" className="h-4 w-4 mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {isEditing
                ? t("coopProfile.updateProfileBtn")
                : t("coopProfile.createCooperativeBtn")}
            </Button>
          </div>
        </form>
      </Form>

      <CoreFieldsConfirmDialog
        fields={pendingCreate}
        onConfirm={confirmCreate}
        onCancel={() => setPendingCreate(null)}
      />
    </Card>
  );
};
