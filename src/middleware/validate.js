const NEXT_YEAR = new Date().getFullYear() + 1;

function createError(status, message, field) {
  const err = new Error(message);
  err.status = status;
  if (field) err.field = field;
  return err;
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function checkAllowedFields(body, allowedFields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError(400, 'Request body must be a JSON object');
  }
  for (const key of Object.keys(body)) {
    if (!allowedFields.includes(key)) {
      throw createError(400, `Field '${key}' is not allowed`, key);
    }
  }
}

function validateGenre(req, res, next) {
  try {
    const isPatch = req.method === 'PATCH';
    checkAllowedFields(req.body, ['name']);
    const { name } = req.body;

    if (!isPatch || name !== undefined) {
      if (!isNonEmptyString(name)) {
        throw createError(400, 'name must be a non-empty string', 'name');
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

function validateDirector(req, res, next) {
  try {
    const isPatch = req.method === 'PATCH';
    checkAllowedFields(req.body, ['name', 'birthYear']);
    const { name, birthYear } = req.body;

    if (!isPatch || name !== undefined) {
      if (!isNonEmptyString(name)) {
        throw createError(400, 'name must be a non-empty string', 'name');
      }
    }

    if (birthYear !== undefined && birthYear !== null) {
      if (!Number.isInteger(birthYear) || birthYear < 1850 || birthYear > NEXT_YEAR) {
        throw createError(400, `birthYear must be an integer between 1850 and ${NEXT_YEAR}`, 'birthYear');
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

function validateMovie(req, res, next) {
  try {
    const isPatch = req.method === 'PATCH';
    const allowed = ['title', 'year', 'durationMin', 'description', 'isShowing', 'genreId', 'directorId'];
    checkAllowedFields(req.body, allowed);

    const { title, year, durationMin, description, isShowing, genreId, directorId } = req.body;

    if (!isPatch || title !== undefined) {
      if (!isNonEmptyString(title)) {
        throw createError(400, 'title must be a non-empty string', 'title');
      }
    }

    if (!isPatch || year !== undefined) {
      if (!Number.isInteger(year) || year < 1900 || year > NEXT_YEAR) {
        throw createError(400, `year must be an integer between 1900 and ${NEXT_YEAR}`, 'year');
      }
    }

    if (!isPatch || durationMin !== undefined) {
      if (!Number.isInteger(durationMin) || durationMin <= 0) {
        throw createError(400, 'durationMin must be a positive integer', 'durationMin');
      }
    }

    if (description !== undefined && description !== null) {
      if (typeof description !== 'string' || description.trim().length === 0) {
        throw createError(400, 'description cannot be empty or whitespace only', 'description');
      }
    }

    if (!isPatch || isShowing !== undefined) {
      if (typeof isShowing !== 'boolean') {
        throw createError(400, 'isShowing must be a boolean', 'isShowing');
      }
    }

    if (!isPatch || genreId !== undefined) {
      if (!Number.isInteger(genreId) || genreId <= 0) {
        throw createError(400, 'genreId must be a positive integer', 'genreId');
      }
    }

    if (directorId !== undefined && directorId !== null) {
      if (!Number.isInteger(directorId) || directorId <= 0) {
        throw createError(400, 'directorId must be a positive integer or null', 'directorId');
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}

function validateReview(req, res, next) {
  try {
    const isPatch = req.method === 'PATCH';
    const allowed = isPatch ? ['rating', 'comment', 'authorName'] : ['rating', 'comment', 'authorName'];
    checkAllowedFields(req.body, allowed);

    const { rating, comment, authorName } = req.body;

    if (!isPatch || rating !== undefined) {
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw createError(400, 'rating must be an integer between 1 and 5', 'rating');
      }
    }

    if (!isPatch || authorName !== undefined) {
      if (!isNonEmptyString(authorName)) {
        throw createError(400, 'authorName must be a non-empty string', 'authorName');
      }
    }

    if (comment !== undefined && comment !== null) {
      if (typeof comment !== 'string' || comment.trim().length === 0) {
        throw createError(400, 'comment cannot be empty or whitespace only', 'comment');
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  validateGenre,
  validateDirector,
  validateMovie,
  validateReview,
};