export const PART: string;
export function firstSentence(description: string): string;
export function accessCell(t: { access: string; sensitiveWhen?: boolean; edge?: boolean }): string;
export function renderTable(
  tools: {
    name: string;
    access: string;
    toolset?: string | undefined;
    edge?: boolean | undefined;
    sensitiveWhen?: boolean | undefined;
    description: string;
  }[],
): string;
export function descriptionOf(src: string): string;
export function toolsFromSources(
  list: string[],
  read: (f: string) => string,
): {
  name: string;
  access: string;
  toolset?: string | undefined;
  edge: boolean;
  sensitiveWhen: boolean;
  description: string;
}[];
export function tableFromDir(dir?: string): string;
export function splice(md: string, table: string): string;
