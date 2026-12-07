/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_CHAT_SERVER?: string
  readonly VITE_SIGNALING_SERVER?: string
  readonly VITE_CHAT_PATH?: string
  readonly VITE_SIGNALING_PATH?: string
}
