function createBadRequest(message, field) {
  const err = new Error(message);
  err.status = 400;
  if (field) err.field = field;
  return err;
}

function parseId(rawId, fieldName = 'id') {
  if (!/^\d+$/.test(String(rawId))) {
    throw createBadRequest(`${fieldName} must be a positive integer`, fieldName);
  }
  const num = Number(rawId);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw createBadRequest(`${fieldName} must be a positive integer`, fieldName);
  }
  return num;
}

function parsePagination(query) {
  let page = 1;
  let limit = 10;

  if (query.page !== undefined) {
    if (!/^\d+$/.test(String(query.page))) {
      throw createBadRequest('page must be an integer >= 1', 'page');
    }
    page = Number(query.page);
    if (page < 1) {
      throw createBadRequest('page must be an integer >= 1', 'page');
    }
  }

  if (query.limit !== undefined) {
    if (!/^\d+$/.test(String(query.limit))) {
      throw createBadRequest('limit must be an integer between 1 and 50', 'limit');
    }
    limit = Number(query.limit);
    if (limit < 1 || limit > 50) {
      throw createBadRequest('limit must be an integer between 1 and 50', 'limit');
    }
  }

  return { page, limit, skip: (page - 1) * limit };
}

function buildMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    pages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

module.exports = {
  createBadRequest,
  parseId,
  parsePagination,
  buildMeta,
};