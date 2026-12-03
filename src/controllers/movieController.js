const prisma = require('../db');
const { createBadRequest, parseId, parsePagination, buildMeta } = require('./paginationHelper');

const ALLOWED_SORT = ['title', 'year', 'durationMin', 'createdAt'];

async function getMovies(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.q !== undefined) {
      const q = String(req.query.q).trim();
      if (q.length > 0) {
        where.OR = [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ];
      }
    }

    if (req.query.genreId !== undefined) {
      const genreId = parseId(req.query.genreId, 'genreId');
      where.genreId = genreId;
    }

    if (req.query.directorId !== undefined) {
      const directorId = parseId(req.query.directorId, 'directorId');
      where.directorId = directorId;
    }

    if (req.query.hasDirector !== undefined) {
      if (req.query.hasDirector === 'true') {
        where.directorId = { not: null };
      } else if (req.query.hasDirector === 'false') {
        where.directorId = null;
      } else {
        throw createBadRequest('hasDirector must be true or false', 'hasDirector');
      }
    }

    let minYearVal;
    let maxYearVal;

    if (req.query.minYear !== undefined) {
      if (!/^-?\d+$/.test(String(req.query.minYear))) {
        throw createBadRequest('minYear must be an integer', 'minYear');
      }
      minYearVal = Number(req.query.minYear);
    }

    if (req.query.maxYear !== undefined) {
      if (!/^-?\d+$/.test(String(req.query.maxYear))) {
        throw createBadRequest('maxYear must be an integer', 'maxYear');
      }
      maxYearVal = Number(req.query.maxYear);
    }

    if (minYearVal !== undefined && maxYearVal !== undefined && minYearVal > maxYearVal) {
      throw createBadRequest('minYear cannot be greater than maxYear', 'minYear');
    }

    if (minYearVal !== undefined || maxYearVal !== undefined) {
      where.year = {};
      if (minYearVal !== undefined) where.year.gte = minYearVal;
      if (maxYearVal !== undefined) where.year.lte = maxYearVal;
    }

    if (req.query.isShowing !== undefined) {
      if (req.query.isShowing === 'true') {
        where.isShowing = true;
      } else if (req.query.isShowing === 'false') {
        where.isShowing = false;
      } else {
        throw createBadRequest('isShowing must be true or false', 'isShowing');
      }
    }

    if (req.query.minRating !== undefined) {
      const minRating = Number(req.query.minRating);
      if (Number.isNaN(minRating) || minRating < 1 || minRating > 5) {
        throw createBadRequest('minRating must be a number between 1 and 5', 'minRating');
      }
      where.reviews = {
        some: {
          rating: { gte: Math.ceil(minRating) },
        },
      };
    }

    let sortField = 'createdAt';
    if (req.query.sort !== undefined) {
      if (!ALLOWED_SORT.includes(req.query.sort)) {
        throw createBadRequest(
          `sort must be one of: ${ALLOWED_SORT.join(', ')}`,
          'sort'
        );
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

    const [data, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: orderDir },
        include: {
          genre: true,
          director: true,
        },
      }),
      prisma.movie.count({ where }),
    ]);

    res.status(200).json({
      data,
      meta: buildMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
}

async function getMovieById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: {
        genre: true,
        director: true,
        _count: {
          select: { reviews: true },
        },
      },
    });

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    const avgResult = await prisma.review.aggregate({
      where: { movieId: id },
      _avg: { rating: true },
    });

    res.status(200).json({
      ...movie,
      reviewCount: movie._count.reviews,
      averageRating: avgResult._avg.rating ? Number(avgResult._avg.rating.toFixed(2)) : null,
    });
  } catch (err) {
    next(err);
  }
}

async function createMovie(req, res, next) {
  try {
    const { title, year, durationMin, description, isShowing, genreId, directorId } = req.body;

    const genre = await prisma.genre.findUnique({ where: { id: genreId } });
    if (!genre) {
      return res.status(400).json({ message: 'genreId does not exist', field: 'genreId' });
    }

    if (directorId !== undefined && directorId !== null) {
      const director = await prisma.director.findUnique({ where: { id: directorId } });
      if (!director) {
        return res.status(400).json({ message: 'directorId does not exist', field: 'directorId' });
      }
    }

    const data = {
      title: title.trim(),
      year,
      durationMin,
      isShowing,
      genreId,
      directorId: directorId === undefined ? null : directorId,
    };

    if (description !== undefined && description !== null) {
      data.description = description.trim();
    }

    const created = await prisma.movie.create({
      data,
      include: { genre: true, director: true },
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

async function updateMovie(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.movie.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    const data = {};

    if (req.body.title !== undefined) {
      data.title = req.body.title.trim();
    }
    if (req.body.year !== undefined) {
      data.year = req.body.year;
    }
    if (req.body.durationMin !== undefined) {
      data.durationMin = req.body.durationMin;
    }
    if (req.body.description !== undefined) {
      data.description = req.body.description === null ? null : req.body.description.trim();
    }
    if (req.body.isShowing !== undefined) {
      data.isShowing = req.body.isShowing;
    }
    if (req.body.genreId !== undefined) {
      const genre = await prisma.genre.findUnique({ where: { id: req.body.genreId } });
      if (!genre) {
        return res.status(400).json({ message: 'genreId does not exist', field: 'genreId' });
      }
      data.genreId = req.body.genreId;
    }
    if (req.body.directorId !== undefined) {
      if (req.body.directorId !== null) {
        const director = await prisma.director.findUnique({ where: { id: req.body.directorId } });
        if (!director) {
          return res.status(400).json({ message: 'directorId does not exist', field: 'directorId' });
        }
      }
      data.directorId = req.body.directorId;
    }

    const updated = await prisma.movie.update({
      where: { id },
      data,
      include: { genre: true, director: true },
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteMovie(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.movie.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    // onDelete: Cascade тул холбогдсон review-үүд хамт устна
    await prisma.movie.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
};