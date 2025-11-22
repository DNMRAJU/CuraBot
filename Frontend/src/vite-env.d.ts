/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SKYFLOW_API_URL: string
  readonly VITE_POSTMAN_AGENT_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
