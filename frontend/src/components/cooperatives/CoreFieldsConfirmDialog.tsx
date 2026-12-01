import { ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface CoreFields {
  name: string;
  reg_no: string;
  tin?: string;
}

interface Props {
  fields: CoreFields | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks the apex to check the fields that can no longer change once the cooperative exists. */
export const CoreFieldsConfirmDialog = ({ fields, onConfirm, onCancel }: Props) => {
  const { t } = useTranslation();

  const rows: [string, string | undefined][] = [
    [t("coopProfile.name"), fields?.name],
    [t("coopProfile.regNo"), fields?.reg_no],
    [t("coopProfile.tinLabel"), fields?.tin],
  ];

  return (
    <AlertDialog open={!!fields} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent className="rounded-2xl shadow-xl max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-amber-500/10 rounded-xl">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
            </div>
            <AlertDialogTitle className="text-lg font-bold">
              {t("coopProfile.confirmCore.title")}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {t("coopProfile.confirmCore.description")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <dl className="rounded-xl border bg-muted/40 px-4 py-3 space-y-2 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold text-right break-all">{value || "—"}</dd>
            </div>
          ))}
        </dl>

        <AlertDialogFooter className="gap-2 mt-2">
          <AlertDialogCancel className="rounded-xl">
            {t("coopProfile.confirmCore.back")}
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="rounded-xl font-semibold">
            {t("coopProfile.confirmCore.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
