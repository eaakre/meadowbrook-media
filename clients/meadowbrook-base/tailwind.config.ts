import type { Config } from "tailwindcss";

import { sharedContentGlobs, tailwindPreset } from "@meadowbrook/site-core/tailwind-preset";

const config: Config = {
  presets: [tailwindPreset as Config],
  content: ["./src/**/*.{ts,tsx}", ...sharedContentGlobs],
  // Client-specific theme extensions go here.
  theme: { extend: {} },
  plugins: [],
};

export default config;
