const prisma = require('../db');
const { parseId, parsePagination, buildMeta } = require('./paginationHelper');

async function getDirectors(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const [data, total] = await Promise.all([
      prisma.director.findMany({
        skip,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      prisma.director.count(),
    ]);
    res.status(200).json({ data, meta: buildMeta(page, limit, total) });
  } catch (err) {
    next(err);
  }
}

async function getDirectorById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const director = await prisma.director.findUnique({
      where: { id },
      include: {
        _count: {
          select: { movies: true },
        },
      },
    });

    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }

    res.status(200).json({
      ...director,
      movieCount: director._count.movies,
    });
  } catch (err) {
    next(err);
  }
}

async function createDirector(req, res, next) {
  try {
    const data = {
      name: req.body.name.trim(),
    };
    if (req.body.birthYear !== undefined) {
      data.birthYear = req.body.birthYear;
    }

    const created = await prisma.director.create({ data });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

async function updateDirector(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.director.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Director not found' });
    }

    const data = {};
    if (req.body.name !== undefined) {
      data.name = req.body.name.trim();
    }
    if (req.body.birthYear !== undefined) {
      data.birthYear = req.body.birthYear;
    }

    const updated = await prisma.director.update({
      where: { id },
      data,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteDirector(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const existing = await prisma.director.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Director not found' });
    }

    // onDelete: SetNull тул кинонууд үлдэж, directorId нь null болно
    await prisma.director.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function getDirectorMovies(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const { page, limit, skip } = parsePagination(req.query);

    const director = await prisma.director.findUnique({ where: { id } });
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }

    const where = { directorId: id };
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
  getDirectors,
  getDirectorById,
  createDirector,
  updateDirector,
  deleteDirector,
  getDirectorMovies,
};