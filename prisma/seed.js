const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const genreNames = ['Action', 'Drama', 'Sci-Fi', 'Thriller', 'Horror'];
  const genres = [];

  for (const name of genreNames) {
    const g = await prisma.genre.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    genres.push(g);
  }

  const directorData = [
    { name: 'Christopher Nolan', birthYear: 1970 },
    { name: 'Denis Villeneuve', birthYear: 1967 },
    { name: 'Bong Joon-ho', birthYear: 1969 },
    { name: 'Ridley Scott', birthYear: 1937 },
    { name: 'David Fincher', birthYear: 1962 },
    { name: 'Park Chan-wook', birthYear: 1963 },
  ];

  const existingDirectors = await prisma.director.findMany();
  const directors = [];

  for (const d of directorData) {
    const found = existingDirectors.find((item) => item.name === d.name);
    if (found) {
      directors.push(found);
    } else {
      const created = await prisma.director.create({ data: d });
      directors.push(created);
    }
  }

  const existingMovies = await prisma.movie.findMany();
  const movies = [];

  for (let i = 1; i <= 25; i++) {
    const title = `Cinema Chronicles Part ${i}`;
    const existing = existingMovies.find((m) => m.title === title);
    const genre = genres[(i - 1) % genres.length];
    const directorId = i <= 3 ? null : directors[(i - 1) % directors.length].id;

    if (existing) {
      movies.push(existing);
    } else {
      const created = await prisma.movie.create({
        data: {
          title,
          year: 1995 + (i % 30),
          durationMin: 90 + (i * 3) % 75,
          description: `Detailed synopsis for ${title} in ${genre.name} style.`,
          isShowing: i % 4 !== 0,
          genreId: genre.id,
          directorId,
        },
      });
      movies.push(created);
    }
  }

  const reviewers = [
    'Bat-Erdene',
    'Nomin',
    'Temuulen',
    'Saraa',
    'Bold',
    'Khulan',
    'Tuvshin',
    'Anu',
    'Munkh',
    'Zaya',
    'Enkh',
    'Oyuna',
  ];

  let reviewCount = 0;
  for (let mIdx = 0; mIdx < movies.length && reviewCount < 60; mIdx++) {
    const movie = movies[mIdx];
    const perMovie = mIdx < 10 ? 3 : 2;

    for (let rIdx = 0; rIdx < perMovie && reviewCount < 60; rIdx++) {
      const authorName = reviewers[(mIdx + rIdx) % reviewers.length];
      const rating = ((mIdx + rIdx) % 5) + 1;

      await prisma.review.upsert({
        where: {
          movieId_authorName: {
            movieId: movie.id,
            authorName,
          },
        },
        update: {
          rating,
          comment: `Review by ${authorName} for ${movie.title}.`,
        },
        create: {
          movieId: movie.id,
          authorName,
          rating,
          comment: `Review by ${authorName} for ${movie.title}.`,
        },
      });
      reviewCount++;
    }
  }

  console.log('Seed completed: 5 genres, 6 directors, 25 movies, 60 reviews.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });