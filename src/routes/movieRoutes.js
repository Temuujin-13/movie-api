const express = require('express');
const router = express.Router();
const movieController = require('../controllers/movieController');
const reviewController = require('../controllers/reviewController');
const { validateMovie, validateReview } = require('../middleware/validate');

router.get('/', movieController.getMovies);
router.get('/:id', movieController.getMovieById);
router.post('/', validateMovie, movieController.createMovie);
router.patch('/:id', validateMovie, movieController.updateMovie);
router.delete('/:id', movieController.deleteMovie);

router.get('/:id/reviews', reviewController.getMovieReviews);
router.post('/:id/reviews', validateReview, reviewController.createMovieReview);

module.exports = router;