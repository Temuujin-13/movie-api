const prisma = require('../db');
const { createBadRequest, parseId, parsePagination, buildMeta } = require('./paginationHelper');

async function getMovieReviews(req, res, next) {
  try {
    const movieId = parseId(req.params.id, 'id');
    const { page, limit, skip } = parsePagination(req.query);

    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    let sortField = 'createdAt';
    if (req.query.sort !== undefined) {
      if (req.query.sort !== 'rating' && req.query.sort !== 'createdAt') {
        throw createBadRequest('sort must be rating or createdAt', 'sort');
      }
      sortField = req.query.sort;
    }

    let orderDir = 'desc';
    if (req.query.order !== undefined) {
      if (req.query.order !== 'asc' && req.query.order !== 'desc') {
        throw createBadRequest('order must be asc or desc', 'order');
      }
      orderDir = req.query.order;
    }

    const where = { movieId };
    const [data, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: orderDir },
      }),
      prisma.review.count({ where }),
    ]);

    res.status(200).json({ data, meta: buildMeta(page, limit, total) });
  } catch (err) {
    next(err);
  }
}

async function createMovieReview(req, res, next) {
  try {
    const movieId = parseId(req.params.id, 'id');
    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    const authorName = req.body.authorName.trim();
    const existingReview = await prisma.review.findUnique({
      where: {
        movieId_authorName: {
          movieId,
          authorName,
        },
      },
    });

    if (existingReview) {
      return res.status(409).json({
        message: 'This author has already reviewed this movie',
        field: 'authorName',
      });
    }

    const data = {
      movieId,
      rating: req.body.rating,
      authorName,
    };

    if (req.body.comment !== undefined && req.body.comment !== null) {
      data.comment = req.body.comment.trim();
    }

    const created = await prisma.review.create({ data });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

async function updateReview(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const data = {};
    const nextAuthor = req.body.authorName !== undefined ? req.body.authorName.trim() : existing.authorName;

    if (req.body.authorName !== undefined) {
      const duplicate = await prisma.review.findFirst({
        where: {
          movieId: existing.movieId,
          authorName: nextAuthor,
          NOT: { id },
        },
      });
      if (duplicate) {
        return res.status(409).json({
          message: 'This author has already reviewed this movie',
          field: 'authorName',
        });
      }
      data.authorName = nextAuthor;
    }

    if (req.body.rating !== undefined) {
      data.rating = req.body.rating;
    }

    if (req.body.comment !== undefined) {
      data.comment = req.body.comment === null ? null : req.body.comment.trim();
    }

    const updated = await prisma.review.update({
      where: { id },
      data,
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteReview(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Review not found' });
    }

    await prisma.review.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMovieReviews,
  createMovieReview,
  updateReview,
  deleteReview,
};