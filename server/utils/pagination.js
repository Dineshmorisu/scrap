/**
 * Extracts standardized pagination parameters from query strings.
 * Ensures every list endpoint conforms to { items, total, page, pages }.
 */
export const getPagination = (query = {}, defaultLimit = 10) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export const formatPaginatedResponse = (items, total, page, limit) => {
  const pages = Math.max(1, Math.ceil(total / limit));
  return {
    items,
    total,
    page,
    pages
  };
};
