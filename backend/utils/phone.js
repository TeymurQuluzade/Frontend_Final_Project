const {
  parsePhoneNumberFromString,
  isSupportedCountry
} = require('libphonenumber-js/max');

const PHONE_ERROR =
  'Please enter a valid phone number for the selected country.';

/**
 * Validate a phone number against the selected country and return its
 * canonical E.164 representation.
 *
 * @param {unknown} rawPhone The phone number entered by the user.
 * @param {unknown} [countryCode] Optional ISO 3166-1 alpha-2 country code
 *   (for example `AZ` or `US`). When omitted the number itself must already
 *   include an international calling code.
 * @returns {{ valid: true, formatted: string, country: string | undefined }
 *   | { valid: false, error: string }}
 */
const validateAndNormalizePhone = (rawPhone, countryCode) => {
  if (rawPhone === undefined || rawPhone === null) {
    return { valid: false, error: PHONE_ERROR };
  }

  const input = String(rawPhone).trim();

  if (!input) {
    return { valid: false, error: PHONE_ERROR };
  }

  let defaultCountry;

  if (countryCode !== undefined && countryCode !== null) {
    const normalizedCountry = String(countryCode).trim().toUpperCase();

    if (normalizedCountry) {
      if (!isSupportedCountry(normalizedCountry)) {
        return { valid: false, error: PHONE_ERROR };
      }

      defaultCountry = normalizedCountry;
    }
  }

  let phone;

  try {
    phone = parsePhoneNumberFromString(input, defaultCountry);
  } catch {
    return { valid: false, error: PHONE_ERROR };
  }

  if (!phone || !phone.isValid()) {
    return { valid: false, error: PHONE_ERROR };
  }

  return {
    valid: true,
    formatted: phone.format('E.164'),
    country: phone.country
  };
};

module.exports = { validateAndNormalizePhone, PHONE_ERROR };
