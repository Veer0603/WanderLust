if(process.env.NODE_ENV != "production"){
    require('dotenv').config();
}   


const express = require('express');
const app = express();
const mongoose = require('mongoose');
const path = require('path');
const Listing = require("./models/listing.js");
const { title } = require('process');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema , reviewSchema} = require("./schema.js")
const Review = require("./models/review.js");
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const listingRouter = require('./routes/listing.js');
const reviewRouter = require('./routes/review.js');
const userRouter = require('./routes/user.js');
const { maxHeaderSize } = require('http');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const User = require('./models/user.js');



app.set("views",path.join(__dirname,"views"));
app.set("view engine","ejs");
app.use(express.urlencoded({extended : true}));
app.use(methodOverride("_method"));
app.engine('ejs',ejsMate);
app.use(express.static(path.join(__dirname,"/public")));

app.listen(3000,()=>{
    console.log("server is running at : localhost:3000");
})

const store= MongoStore.create({
    mongoUrl : dbUrl,
    crypto :{
        secret : 'process.env.SECRET'
    },
    touchAfter : 24*3600, 
});

store.on("error" , ()=>{
    console.log("ERROR IN SESSION MONGOSTORE");
});

const sessionOptions = {
    store,
    secret: "process.env.SECRET",
    resave: false,
    saveUninitialized : true,
    cookie :{
        expires:Date.now()+7*24*60*60*1000,
        maxAge:7*24*60*60*1000,
        httpOnly:true,
    },
};

// app.get("/",(req,res)=>{
//     res.send("hi i am root");
// })



app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());




//for database connection
const dbUrl=process.env.ATLASDB_URL;
async function main() {
  await mongoose.connect(dbUrl);
  // use `await mongoose.connect('mongodb://user:password@127.0.0.1:27017/test');` if your database has auth enabled
}
main().then(()=>{
    console.log("connected to db");
}).catch((err)=>{
    console.log(err);
})

app.use((req,res,next)=>{
    res.locals.success= req.flash("success");
    res.locals.error= req.flash("error");
    res.locals.currUser= req.user;
    next();
})


// app.get("/demouser",async(req,res)=>{
//     let fakeUser = new User({
//         email:"student@gmail.com",
//         username: "delta-student2"
//     });
//     console.log(require("passport-local-mongoose"));
//     let registeredUser = await User.register(fakeUser,"helloworld");
//     res.send(registeredUser);
// })

app.use("/listings",listingRouter);
app.use("/listings/:id/reviews",reviewRouter);
app.use("/",userRouter);

//all other routes except our defined routes which will trigger the 404 error
//copy all other routes before this as if not done so then any get/post request will be considered /{*any} and error will pop up
app.all("/{*any}", (req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

//Errors using expressError class
app.use((err, req, res, next) => {
    

    let { status = 500, message = "Something Went Wrong!" } = err;

    res.status(status).render("./listings/error.ejs",{message});
});
