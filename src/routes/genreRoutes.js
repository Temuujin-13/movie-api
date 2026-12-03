const express = require('express');
const router = express.Router();
const genreController = require('../controllers/genreController');
const { validateGenre } = require('../middleware/validate');

router.get('/', genreController.getGenres);
router.get('/:id', genreController.getGenreById);
router.post('/', validateGenre, genreController.createGenre);
router.patch('/:id', validateGenre, genreController.updateGenre);
router.delete('/:id', genreController.deleteGenre);
router.get('/:id/movies', genreController.getGenreMovies);

module.exports = router;