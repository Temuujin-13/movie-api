const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { validateReview } = require('../middleware/validate');

router.patch('/:id', validateReview, reviewController.updateReview);
router.delete('/:id', reviewController.deleteReview);

module.exports = router;