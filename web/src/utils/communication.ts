import type { SupportContact911 } from '../types';

export const SMS_PREFILLED_MESSAGE =
  'Un joven te va a contactar, por favor prepárate para atender su comunicación';

/**
 * Strips non-numeric characters while keeping a leading '+' when present.
 */
export function normalizePhoneForTel(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+]/g, '');
  return cleaned;
}

/**
 * Digits only (required by https://wa.me/<number>)
 */
export function normalizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Builds the WhatsApp conversation URL. Uses custom whatsapp_url if configured,
 * otherwise generates https://wa.me/<digits>.
 */
export function buildWhatsAppLink(contact: Pick<SupportContact911, 'phone' | 'whatsapp_url'>): string {
  if (contact.whatsapp_url && contact.whatsapp_url.trim().length > 0) {
    return contact.whatsapp_url.trim();
  }
  const digits = normalizePhoneForWhatsApp(contact.phone);
  return `https://wa.me/${digits}`;
}

/**
 * Builds the phone dialer URI.
 */
export function buildCallLink(phone: string): string {
  return `tel:${normalizePhoneForTel(phone)}`;
}

/**
 * Builds an SMS URI with the exact preconfigured message required by HUSAI 911.
 * Handles iOS ('&body=') vs Android/standard ('?body=') conventions.
 */
export function buildSmsLink(phone: string, customBody: string = SMS_PREFILLED_MESSAGE): string {
  const normalized = normalizePhoneForTel(phone);
  const encodedBody = encodeURIComponent(customBody);
  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);
  const separator = isIOS ? '&' : '?';
  return `sms:${normalized}${separator}body=${encodedBody}`;
}

export function getContactFullName(contact: Pick<SupportContact911, 'first_name' | 'last_name'>): string {
  return `${contact.first_name} ${contact.last_name}`.trim();
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'H';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
