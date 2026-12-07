const Listing= require("../models/listing");

//index route
module.exports.index=async (req,res)=>{
    let allListings =await Listing.find({});
    res.render("listings/index.ejs",{allListings});
}

//new route
module.exports.renderNewForm=(req,res)=>{
    
    res.render("listings/new.ejs");
}

//show route
module.exports.showListing=async (req,res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id).populate({path : "reviews",populate:{path:"author"},}).populate("owner");
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs",{listing});
}

//create route
module.exports.createNewListings=async (req, res) => {
    let url = req.file.path;
    let filename= req.file.filename;
    let listing = req.body.listing;

    if (!listing.image?.url?.trim()) {
        delete listing.image;
    }

    const newListing = new Listing(listing);
    newListing.owner=req.user._id;
    await newListing.save();
    req.flash("success","New Listing Created!");
    res.redirect("/listings");

} 

//edit
module.exports.editListing=async (req,res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/edit.ejs",{listing});
}

//update
module.exports.updateListing=async (req, res) => {
    if (!req.body?.listing) {
       throw new ExpressError(400, "Send valid data for listing");
    }
    let { id } = req.params;
    let list = req.body.listing;

    // Don't overwrite the image with an empty URL
    if (!list.image.url.trim()) {
        delete list.image;
    }
    let listing = await Listing.findByIdAndUpdate(id, list);
    
    if(typeof req.file!="undefined"){
        let url = req.file.path;
        let filename= req.file.filename;
        listing.image = {url,filename};
        await listing.save();
    }
    
    req.flash("success","Listing Updated!");
    res.redirect(`/listings/${id}`);
}

///delete
module.exports.deleteListing=async (req,res)=>{
    let {id} = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    req.flash("success","Listing Deleted !");
    res.redirect("/listings");
    console.log(deletedListing);
}