/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_TEACHER_PIN?: string
  readonly VITE_COUNCIL_PIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
