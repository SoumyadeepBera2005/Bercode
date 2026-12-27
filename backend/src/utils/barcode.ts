export type SupportedBarcodeFormat =
  | 'EAN_13'
  | 'EAN_8'
  | 'UPC_A'
  | 'UPC_E'
  | 'CODE_128';

export interface BarcodeValidationResult {
  valid: boolean;
  code: string;
  format?: SupportedBarcodeFormat;
  reason?: string;
}

function hasValidGs1CheckDigit(digits: string): boolean {
  const len = digits.length;
  const checkDigit = Number(digits[len - 1]);
  let sum = 0;

  for (let i = len - 2, pos = 1; i >= 0; i--, pos++) {
    const num = Number(digits[i]);
    sum += pos % 2 === 1 ? num * 3 : num;
  }

  const computed = (10 - (sum % 10)) % 10;
  return computed === checkDigit;
}

/**
 * Validates and normalizes barcode strings while preserving leading zeros.
 * Rejects URLs (e.g. from QR codes) and malformed identifiers.
 */
export function validateBarcode(rawCode: string): BarcodeValidationResult {
  const code = rawCode.trim();

  if (!code || code.length > 32) {
    return { valid: false, code, reason: 'Barcode must be 1 to 32 characters.' };
  }

  if (/^https?:\/\//i.test(code)) {
    return { valid: false, code, reason: 'URLs are not valid retail product barcodes.' };
  }

  if (/^\d+$/.test(code)) {
    if (code.length === 13) {
      return hasValidGs1CheckDigit(code)
        ? { valid: true, code, format: 'EAN_13' }
        : { valid: false, code, reason: 'Invalid EAN-13 check digit.' };
    }
    if (code.length === 8) {
      return hasValidGs1CheckDigit(code)
        ? { valid: true, code, format: 'EAN_8' }
        : { valid: false, code, reason: 'Invalid EAN-8 check digit.' };
    }
    if (code.length === 12) {
      return hasValidGs1CheckDigit(code)
        ? { valid: true, code, format: 'UPC_A' }
        : { valid: false, code, reason: 'Invalid UPC-A check digit.' };
    }
    if (code.length === 6 || code.length === 7) {
      return { valid: true, code, format: 'UPC_E' };
    }
  }

  if (/^[A-Za-z0-9\-._/$+% ]{4,32}$/.test(code)) {
    return { valid: true, code, format: 'CODE_128' };
  }

  return { valid: false, code, reason: 'Unsupported barcode format.' };
}
