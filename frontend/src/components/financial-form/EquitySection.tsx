import type { MemberShares, Reserves, RetainedEarnings } from "@/lib/financial-data";
import { DollarSign, Calculator } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MoneyInput } from "./MoneyInput";

interface EquitySectionProps {
  memberShares: MemberShares;
  reserves: Reserves;
  retainedEarnings: RetainedEarnings;
  onChange: (
    section: "memberShares" | "reserves" | "retainedEarnings",
    field: string,
    value: number,
  ) => void;
  totals: {
    totalMemberShares: number;
    totalReserves: number;
    totalRetainedEarnings: number;
    totalEquity: number;
  };
}

export function EquitySection({
  memberShares,
  reserves,
  retainedEarnings,
  onChange,
  totals,
}: EquitySectionProps) {
  const { t } = useTranslation();
  const formatNumber = (n: number) => n.toLocaleString();

  return (
    <div className="space-y-6">
      {/* Member Shares */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <span className="size-6 rounded-lg bg-accent/10 text-accent grid place-items-center text-xs font-bold">
            3100
          </span>
          {t("financial.memberShares")}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.permanentShareCapital")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={memberShares.permanentShareCapital}
                onChange={(value) => onChange("memberShares", "permanentShareCapital", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.withdrawableShares")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={memberShares.withdrawableShares}
                onChange={(value) => onChange("memberShares", "withdrawableShares", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-2 rounded-lg bg-muted/50 text-sm">
          <Calculator className="size-4 text-muted-foreground" />
          <span className="text-muted-foreground">{t("financial.totalMemberShares")}:</span>
          <span className="font-bold text-foreground">
            SZL {formatNumber(totals.totalMemberShares)}
          </span>
        </div>
      </div>

      {/* Reserves */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <span className="size-6 rounded-lg bg-info/10 text-info grid place-items-center text-xs font-bold">
            3200
          </span>
          {t("financial.reserves")}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.statutoryReserve")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={reserves.statutoryReserve}
                onChange={(value) => onChange("reserves", "statutoryReserve", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.generalReserve")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={reserves.generalReserve}
                onChange={(value) => onChange("reserves", "generalReserve", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.riskCapitalAdequacyReserve")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={reserves.riskCapitalAdequacyReserve}
                onChange={(value) => onChange("reserves", "riskCapitalAdequacyReserve", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-2 rounded-lg bg-muted/50 text-sm">
          <span className="text-muted-foreground">{t("financial.totalReserves")}:</span>
          <span className="font-bold text-foreground">
            SZL {formatNumber(totals.totalReserves)}
          </span>
        </div>
      </div>

      {/* Retained Earnings */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <span className="size-6 rounded-lg bg-success/10 text-success grid place-items-center text-xs font-bold">
            3300
          </span>
          {t("financial.retainedEarnings")}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.accumulatedSurplus")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={retainedEarnings.accumulatedSurplus}
                onChange={(value) => onChange("retainedEarnings", "accumulatedSurplus", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {t("financial.currentYearSurplus")}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <MoneyInput
                value={retainedEarnings.currentYearSurplus}
                onChange={(value) => onChange("retainedEarnings", "currentYearSurplus", value)}
                className="w-full rounded-lg border border-input bg-background pl-9 px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/10"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-2 rounded-lg bg-muted/50 text-sm">
          <span className="text-muted-foreground">{t("financial.totalRetainedEarnings")}:</span>
          <span className="font-bold text-foreground">
            SZL {formatNumber(totals.totalRetainedEarnings)}
          </span>
        </div>
      </div>

      {/* Total Equity */}
      <div className="flex items-center justify-between gap-2 p-4 rounded-xl bg-success/5 border border-success/20">
        <div className="flex items-center gap-2">
          <span className="size-8 rounded-lg bg-success text-success-foreground grid place-items-center text-sm font-bold">
            3999
          </span>
          <span className="font-semibold text-foreground">{t("financial.totalEquity")}</span>
        </div>
        <span className="text-xl font-bold text-foreground">
          SZL {formatNumber(totals.totalEquity)}
        </span>
      </div>
    </div>
  );
}
