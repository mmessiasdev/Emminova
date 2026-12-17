import { branding } from "@values/config/branding";

const brandVariables: Record<string, string> = {
  brandingName: branding.name,
  "branding.name": branding.name,
  "branding.contact.email": branding.contact.email,
  "branding.contact.whatsapp": branding.contact.whatsapp,
  "branding.contact.whatsappLink": branding.contact.whatsappLink,
};

export function interpolateLandingText(
  text: string,
  variables: Record<string, string | number> = {},
): string {
  const values = { ...brandVariables, ...variables };
  return text.replace(/\{([^{}]+)\}/g, (token, key: string) => (
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : token
  ));
}
