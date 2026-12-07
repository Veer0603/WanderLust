const Listing = require("../models/listing");
const ExpressError = require("../utils/ExpressError.js");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken= process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });


// INDEX
module.exports.index = async (req, res) => {

    let allListings = await Listing.find({});

    res.render("listings/index.ejs", {
        allListings
    });
};


// NEW
module.exports.renderNewForm = (req, res) => {

    res.render("listings/new.ejs");
};


// SHOW
module.exports.showListing = async (req, res) => {

    let { id } = req.params;

    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: {
                path: "author"
            }
        })
        .populate("owner");

    if (!listing) {

        req.flash(
            "error",
            "Listing you requested for does not exist!"
        );

        return res.redirect("/listings");
    }

    res.render("listings/show.ejs", {
        listing,
        mapToken: process.env.MAP_TOKEN
    });
};

// CREATE
module.exports.createNewListings = async (req, res,next) => {
    let response = await geocodingClient.forwardGeocode({
            query: req.body.listing.location,
            limit: 2
        })
        .send()
    let listing = req.body.listing;

    // Check image
    if (!req.file) {

        req.flash(
            "error",
            "Please upload an image."
        );

        return res.redirect("/listings/new");
    }
    // Cloudinary data
    let url = req.file.path;
    let filename = req.file.filename;
    // Save image information
    listing.image = {
        url: url,
        filename: filename
    };
    const newListing = new Listing(listing);
    newListing.owner = req.user._id;
    newListing.geometry = response.body.features[0].geometry; 
    let savedListing = await newListing.save();
    console.log(savedListing)

    req.flash(
        "success",
        "New Listing Created!"
    );

    res.redirect("/listings");
};


// EDIT
module.exports.editListing = async (req, res) => {

    let { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {

        req.flash(
            "error",
            "Listing you requested for does not exist!"
        );

        return res.redirect("/listings");
    }
    let OriginalImageUrl = listing.image.url;
    OriginalImageUrl.replace("/upload","/upload/h_300,w_250")
    res.render("listings/edit.ejs", {
        listing , OriginalImageUrl
    });
};


// UPDATE
module.exports.updateListing = async (req, res) => {

    if (!req.body?.listing) {

        throw new ExpressError(
            400,
            "Send valid data for listing"
        );
    }

    let { id } = req.params;

    let listing = await Listing.findById(id);

    if (!listing) {

        req.flash(
            "error",
            "Listing you requested for does not exist!"
        );

        return res.redirect("/listings");
    }

    // Update normal fields
    listing.title = req.body.listing.title;
    listing.description = req.body.listing.description;
    listing.price = req.body.listing.price;
    listing.location = req.body.listing.location;
    listing.country = req.body.listing.country;


    // Update image ONLY if new image uploaded
    if (req.file) {

        let url = req.file.path;
        let filename = req.file.filename;

        listing.image = {
            url: url,
            filename: filename
        };
    }

    await listing.save();

    req.flash(
        "success",
        "Listing Updated!"
    );

    res.redirect(`/listings/${id}`);
};


// DELETE
module.exports.deleteListing = async (req, res) => {

    let { id } = req.params;

    let deletedListing =
        await Listing.findByIdAndDelete(id);

    req.flash(
        "success",
        "Listing Deleted!"
    );

    res.redirect("/listings");

    console.log(deletedListing);
};