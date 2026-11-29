"use client";

import { Tabs as ShadcnTabs, TabsList, TabsTrigger } from "@/app/components/shadcn/tabs";

// Tabbalk met de bestaande Kostenplan-API (tabs, value, onChange), gebouwd op shadcn Tabs. De inhoud per tab staat bij de
// aanroeper; hier alleen de balk.
export type TabItem<T extends string> = {
  value: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
};

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <ShadcnTabs value={value} onValueChange={(v) => onChange(v as T)} className={className}>
      <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="flex-none">
            {tab.icon && <tab.icon className="h-4 w-4" />}
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </ShadcnTabs>
  );
}
