type EnvironmentValues = Record<string, string | undefined>
type ApplicationEnvironment = "development" | "sandbox" | "production"
type CulqiMode = "stub" | "sandbox" | "production"

const placeholderPattern =
  /(?:replace(?:[_-]?with)?|change[_-]?me|example\.com|placeholder|your[_-]|x{6,})/i

const read = (env: EnvironmentValues, key: string) => env[key]?.trim() || ""
const isPlaceholder = (value: string) => !value || placeholderPattern.test(value)

const isValidUrl = (value: string, protocols: string[]) => {
  try {
    return protocols.includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const resolveFrontendEnvironment = (
  env: EnvironmentValues
): ApplicationEnvironment => {
  const configured = read(env, "NUXT_PUBLIC_APP_ENVIRONMENT").toLowerCase()
  if (["development", "sandbox", "production"].includes(configured)) {
    return configured as ApplicationEnvironment
  }
  const key = read(env, "NUXT_PUBLIC_CULQI_PUBLIC_KEY")
  if (key.startsWith("pk_live_")) return "production"
  if (key.startsWith("pk_test_")) return "sandbox"
  return "development"
}

const validateFrontendEnvironment = (
  env: EnvironmentValues,
  applicationName = "dent_nuxt",
  options: {
    allowPlaceholders?: boolean
    requireExplicitEnvironment?: boolean
  } = {}
) => {
  const issues: string[] = []
  const environment = resolveFrontendEnvironment(env)
  const configuredMode = read(env, "NUXT_PUBLIC_CULQI_MODE").toLowerCase()
  const culqiMode = (configuredMode ||
    (environment === "production"
      ? "production"
      : environment === "sandbox"
        ? "sandbox"
        : "stub")) as CulqiMode
  const publicKey = read(env, "NUXT_PUBLIC_CULQI_PUBLIC_KEY")

  if (
    options.requireExplicitEnvironment &&
    !read(env, "NUXT_PUBLIC_APP_ENVIRONMENT")
  ) {
    issues.push("NUXT_PUBLIC_APP_ENVIRONMENT debe declararse al generar un artefacto")
  }
  if (!["stub", "sandbox", "production"].includes(culqiMode)) {
    issues.push("NUXT_PUBLIC_CULQI_MODE debe ser stub, sandbox o production")
  }
  if (environment === "sandbox" && culqiMode !== "sandbox") {
    issues.push("NUXT_PUBLIC_APP_ENVIRONMENT=sandbox requiere NUXT_PUBLIC_CULQI_MODE=sandbox")
  }
  if (environment === "production" && culqiMode !== "production") {
    issues.push("NUXT_PUBLIC_APP_ENVIRONMENT=production requiere NUXT_PUBLIC_CULQI_MODE=production")
  }
  if (
    culqiMode === "sandbox" &&
    (!publicKey.startsWith("pk_test_") ||
      (!options.allowPlaceholders && isPlaceholder(publicKey)))
  ) {
    issues.push("Sandbox requiere una NUXT_PUBLIC_CULQI_PUBLIC_KEY real pk_test_*")
  }
  if (
    culqiMode === "production" &&
    (!publicKey.startsWith("pk_live_") ||
      (!options.allowPlaceholders && isPlaceholder(publicKey)))
  ) {
    issues.push("Producción requiere una NUXT_PUBLIC_CULQI_PUBLIC_KEY real pk_live_*")
  }

  const apiUrl = read(env, "NUXT_PUBLIC_API_URL")
  if (!isValidUrl(apiUrl, ["http:", "https:"])) {
    issues.push("NUXT_PUBLIC_API_URL debe ser una URL HTTP(S) válida")
  }
  if (
    environment === "production" &&
    (!isValidUrl(apiUrl, ["https:"]) ||
      (!options.allowPlaceholders && isPlaceholder(apiUrl)))
  ) {
    issues.push("NUXT_PUBLIC_API_URL debe ser una URL HTTPS real en producción")
  }

  for (const key of [
    "NUXT_PUBLIC_CULQI_CHECKOUT_SCRIPT_URL",
    "NUXT_PUBLIC_CULQI_3DS_SCRIPT_URL"
  ]) {
    if (!isValidUrl(read(env, key), ["https:"])) {
      issues.push(`${key} debe ser una URL HTTPS válida`)
    }
  }

  const rsaId = read(env, "NUXT_PUBLIC_CULQI_RSA_ID")
  const rsaPublicKey = read(env, "NUXT_PUBLIC_CULQI_RSA_PUBLIC_KEY")
  if (Boolean(rsaId) !== Boolean(rsaPublicKey)) {
    issues.push("NUXT_PUBLIC_CULQI_RSA_ID y NUXT_PUBLIC_CULQI_RSA_PUBLIC_KEY deben configurarse juntos")
  }

  if (issues.length > 0) {
    throw new Error(
      `Configuración inválida para ${applicationName} (${environment}):\n- ${issues.join("\n- ")}`
    )
  }

  return { environment, culqiMode }
}

export { resolveFrontendEnvironment, validateFrontendEnvironment }
export type { ApplicationEnvironment, CulqiMode, EnvironmentValues }
