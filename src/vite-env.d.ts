/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Solo valori pubblici: tutto ciò che è VITE_* finisce nel bundle. */
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_BASE_PATH?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
