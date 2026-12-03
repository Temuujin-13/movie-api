const prisma = require('../db');
const { createBadRequest, parseId, parsePagination, buildMeta } = require('./paginationHelper');

async function getGenres(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const [data, total] = await Promise.all([
      prisma.genre.findMany({
        skip,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      prisma.genre.count(),
    ]);
    res.status(200).json({ data, meta: buildMeta(page, limit, total) });
  } catch (err) {
    next(err);
  }
}

async function getGenreById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const genre = await prisma.genre.findUnique({
      where: { id },
      include: {
        _count: {
          select: { movies: true },
        },
      },
    });

    if (!genre) {
      return res.status(404).json({ message: 'Genre not found' });
    }

    res.status(200).json({
      ...genre,
      movieCount: genre._count.movies,
    });
  } catch (err) {
    next(err);
  }
}

async function createGenre(req, res, next) {
  try {
    const name = req.body.name.trim();
    const existing = await prisma.genre.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
    if (existing) {
      return res.status(409).json({ message: 'Genre already exists', field: 'name' });
    }

    const created = await prisma.genre.create({
      data: { name },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

async function updateGenre(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.genre.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Genre not found' });
    }

    const updateData = {};
    if (req.body.name !== undefined) {
      const trimmed = req.body.name.trim();
      const duplicate = await prisma.genre.findFirst({
        where: {
          name: { equals: trimmed, mode: 'insensitive' },
          NOT: { id },
        },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Genre name already in use', field: 'name' });
      }
      updateData.name = trimmed;
    }

    const updated = await prisma.genre.update({
      where: { id },
      data: updateData,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteGenre(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.genre.findUnique({
      where: { id },
      include: { _count: { select: { movies: true } } },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Genre not found' });
    }

    if (existing._count.movies > 0) {
      return res.status(409).json({ message: 'Cannot delete genre that has movies' });
    }

    await prisma.genre.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function getGenreMovies(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const { page, limit, skip } = parsePagination(req.query);

    const genre = await prisma.genre.findUnique({ where: { id } });
    if (!genre) {
      return res.status(404).json({ message: 'Genre not found' });
    }

    const where = { genreId: id };
    const [data, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { genre: true, director: true },
      }),
      prisma.movie.count({ where }),
    ]);

    res.status(200).json({ data, meta: buildMeta(page, limit, total) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getGenres,
  getGenreById,
  createGenre,
  updateGenre,
  deleteGenre,
  getGenreMovies,
};
