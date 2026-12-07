const express = require('express');
const router = express.Router({mergeParams : true});
const {listingSchema} = require("../schema.js");
const ExpressError = require("../utils/ExpressError.js");
const wrapAsync = require("../utils/wrapAsync.js");
const Review = require("../models/review.js");
const Listing = require("../models/listing.js");
const {validateReview,isLoggedIn,isReviewOwner} = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");
const review=require("../models/review.js");

//Reviews Route (Post route)
router.post("/",isLoggedIn,validateReview,wrapAsync(reviewController.createReview));

//Reviews Delete Route
router.delete("/:reviewId",isLoggedIn,isReviewOwner,wrapAsync(reviewController.deleteReview));

module.exports = router;       