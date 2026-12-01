export type ThemeTokenName =
  | "background"
  | "foreground"
  | "primary"
  | "primary-foreground"
  | "secondary"
  | "secondary-foreground"
  | "muted"
  | "muted-foreground"
  | "accent"
  | "accent-foreground"
  | "border"
  | "destructive"
  | "radius";

export interface Theme {
  id: string;
  label: string;
  description: string;
  tokens: Record<ThemeTokenName, string>;
}

export interface ContrastFailure {
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  minimum: number;
}

export declare const themes: Theme[];
export declare const defaultThemeId: string;
export declare const themeTokenNames: ThemeTokenName[];
export declare function getTheme(id: string): Theme | undefined;
export declare function themeToCss(theme: Theme): string;
export declare function themeToStyle(theme: Theme): Record<`--${string}`, string>;
export declare function parseRootTokens(css: string): Record<string, string>;
export declare function hasThemeBlock(css: string): boolean;
export declare function findMatchingTheme(css: string): Theme | undefined;
export declare function applyThemeToGlobalsCss(
  css: string,
  theme: Theme,
  options?: { replaceUnmarkedRoot?: boolean }
): string;
export declare function hslChannelsToRgb(channels: string): [number, number, number];
export declare function contrastRatio(a: string, b: string): number;
export declare function checkThemeContrast(tokens: Record<string, string>): ContrastFailure[];
