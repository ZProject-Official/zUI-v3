/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_MODE?: "dev" | "production";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
