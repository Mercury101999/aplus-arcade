declare module 'fs' {
  export function existsSync(file: string): boolean;
  export function readFileSync(file: string, encoding: 'utf8'): string;
  export function readdirSync(
    dir: string,
    options: { withFileTypes: true },
  ): { name: string; isDirectory(): boolean }[];
}

declare module 'path' {
  export function resolve(...parts: string[]): string;
  export function join(...parts: string[]): string;
  export function basename(file: string): string;
}

declare const __dirname: string;
