/** Whether the file `name` with this source is a tool: a .ts file exporting `tool`, not "_"-prefixed, a test or generated. */
export function isTool(name: string, source: string): boolean;
/** Tool file base names in `dir` (files exporting `tool`, no "_" prefix, no tests), sorted by file name. */
export function toolFiles(dir: string): string[];
/** Source of src/tools/index.generated.ts for these tool files. */
export function render(files: string[]): string;
