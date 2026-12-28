"use client";

// De rekentool-editor en de overgebleven pagina's (bouwer voor op maat gebouwde
// rekentools, uitgebreide weergave) hebben geen tool-zijbalk meer: alles
// gebeurt in de editor op /dashboard/tools/[toolId].
export function ToolChrome({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0 md:has-[[data-editor-root]]:flex md:has-[[data-editor-root]]:min-h-0 md:has-[[data-editor-root]]:flex-1 md:has-[[data-editor-root]]:flex-col">{children}</div>;
}
