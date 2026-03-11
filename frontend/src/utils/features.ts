const env = import.meta.env as Record<string, string | undefined>;

function readFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (typeof value === 'undefined') return defaultValue;
  return value !== 'false';
}

export const FEATURE_MORADOR_PORTAL = readFlag(env.VITE_ENABLE_MORADOR_PORTAL, true);
export const FEATURE_MORADOR_MODULE = readFlag(env.VITE_ENABLE_MORADOR_MODULE, true);
export const FEATURE_THEME_TOGGLE = readFlag(env.VITE_ENABLE_THEME_TOGGLE, true);
export const FEATURE_ESTOQUE_MODULE = readFlag(env.VITE_ENABLE_ESTOQUE_MODULE, true);
export const FEATURE_CAMERA_MODULE = readFlag(env.VITE_ENABLE_CAMERA_MODULE, false);
export const FEATURE_WEATHER_WIDGET = readFlag(env.VITE_ENABLE_WEATHER_WIDGET, false);

export const FEATURE_LOGIN_PHONE_OTP = env.VITE_ENABLE_LOGIN_PHONE_OTP === 'true';
export const FEATURE_LOGIN_PHONE_OTP_WHATSAPP =
  FEATURE_LOGIN_PHONE_OTP && readFlag(env.VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP, true);
export const FEATURE_LOGIN_PHONE_OTP_SMS =
  FEATURE_LOGIN_PHONE_OTP && readFlag(env.VITE_ENABLE_LOGIN_PHONE_OTP_SMS, true);
