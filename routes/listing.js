const express = require('express');
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");

const Listing = require("../models/listing.js");
const {isLoggedIn , isOwner, validateListing} = require("../middleware.js");
const listingController =require("../controllers/listings.js");
const multer  = require('multer');
const {storage} = require("../cloudConfig.js")
const upload = multer({storage })

//router.route()

router.route("/")
    .get(wrapAsync(listingController.index))                                            //new listings
    .post(validateListing,isLoggedIn,upload.single('listing[image][url]'), wrapAsync(listingController.createNewListings));  //create route
    
router.get("/new",isLoggedIn,listingController.renderNewForm);

router.route("/:id")
    .get(wrapAsync(listingController.showListing))   //show routes
    .put( isLoggedIn,isOwner,upload.single('listing[image][url]'),validateListing,wrapAsync(listingController.updateListing)) // Update Route
    .delete(isLoggedIn,isOwner,wrapAsync(listingController.deleteListing));      //delete route



//edit route 
router.get("/:id/edit",isLoggedIn,isOwner,wrapAsync(listingController.editListing));

module.exports = router;