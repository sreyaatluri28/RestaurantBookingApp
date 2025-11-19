/**
 * Builds a URL with query parameters, filtering out undefined values
 * @param {string} baseUrl - The base URL
 * @param {Object} params - Object containing query parameters
 * @returns {string} - Complete URL with query parameters
 */
export const buildUrl = (baseUrl, params = {}) => {
  // Filter out undefined and null values
  const validParams = Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});

  // If no valid params, return base URL
  if (Object.keys(validParams).length === 0) {
    return baseUrl;
  }

  // Convert params object to URL search params
  const searchParams = new URLSearchParams();
  Object.entries(validParams).forEach(([key, value]) => {
    searchParams.append(key, value);
  });

  return `${baseUrl}?${searchParams.toString()}`;
}; 