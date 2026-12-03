const express = require('express');
const router = express.Router();
const directorController = require('../controllers/directorController');
const { validateDirector } = require('../middleware/validate');

router.get('/', directorController.getDirectors);
router.get('/:id', directorController.getDirectorById);
router.post('/', validateDirector, directorController.createDirector);
router.patch('/:id', validateDirector, directorController.updateDirector);
router.delete('/:id', directorController.deleteDirector);
router.get('/:id/movies', directorController.getDirectorMovies);

module.exports = router;