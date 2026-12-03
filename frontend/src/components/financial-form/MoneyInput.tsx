import { useEffect, useState } from "react";

interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  id?: string;
}

const parseDraft = (raw: string) => parseFloat(raw.replace(/,/g, ""));

export function MoneyInput({ value, onChange, className, id }: MoneyInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    setDraft((current) => {
      if (current === null) return null;
      const parsed = parseDraft(current);
      return Number.isNaN(parsed) || parsed === value ? current : null;
    });
  }, [value]);

  const handleChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d.,-]/g, "");
    setDraft(cleaned);
    const parsed = parseDraft(cleaned);
    onChange(Number.isNaN(parsed) ? 0 : parsed);
  };

  const handleBlur = () => {
    setDraft((current) => {
      if (current === null || current === "") return null;
      const parsed = parseDraft(current);
      return Number.isNaN(parsed) ? null : parsed.toLocaleString();
    });
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={draft ?? (value === 0 ? "" : value.toLocaleString())}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      className={className}
      placeholder=""
    />
  );
}
