
// ==========================================
// 1. LOAD ENVIRONMENT VARIABLES
// ==========================================

if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

// ==========================================
// 2. IMPORT MODULES
// ==========================================

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");

const ExpressError = require("./utils/ExpressError.js");

const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");

const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const User = require("./models/user.js");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

// ==========================================
// 3. ENVIRONMENT VARIABLES
// ==========================================

const PORT = process.env.PORT || 8080;
const dbUrl = process.env.ATLASDB_URL;
const secret = process.env.SECRET;

if (!dbUrl) {
    throw new Error("ATLASDB_URL is missing from environment variables.");
}

if (!secret) {
    throw new Error("SECRET is missing from environment variables.");
}

// ==========================================
// 4. EXPRESS CONFIGURATION
// ==========================================

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.engine("ejs", ejsMate);

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

app.use(express.static(path.join(__dirname, "public")));

// Render proxy configuration
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// ==========================================
// 5. MONGODB SESSION STORE
// ==========================================

const store = MongoStore.create({
    mongoUrl: dbUrl,

    // Use a fresh collection to avoid incompatible
    // session records from the previous deployment.
    collectionName: "sessions_v2",

    crypto: {
        secret: secret
    },

    touchAfter: 24 * 3600
});

store.on("error", (err) => {
    console.error("MONGODB SESSION STORE ERROR:", err);
});

// ==========================================
// 6. EXPRESS SESSION CONFIGURATION
// ==========================================

const sessionOptions = {
    store: store,

    secret: secret,

    resave: false,

    saveUninitialized: false,

    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000,

        httpOnly: true,

        secure: process.env.NODE_ENV === "production",

        sameSite: "lax"
    }
};

// Register session ONLY ONCE
app.use(session(sessionOptions));

// Register flash ONLY ONCE
app.use(flash());

// ==========================================
// 7. PASSPORT AUTHENTICATION
// ==========================================

app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// ==========================================
// 8. GLOBAL RESPONSE LOCALS
// ==========================================

app.use((req, res, next) => {

    res.locals.success = req.flash("success") || [];

    res.locals.error = req.flash("error") || [];

    res.locals.currUser = req.user || null;

    next();

});

// ==========================================
// 9. APPLICATION ROUTES
// ==========================================

// Listings
app.use("/listings", listingRouter);

// Reviews
app.use("/listings/:id/reviews", reviewRouter);

// User authentication
app.use("/", userRouter);

// Homepage redirect
app.get("/", (req, res) => {
    res.redirect("/listings");
});

// ==========================================
// 10. 404 ERROR HANDLER
// ==========================================

app.all("/{*any}", (req, res, next) => {

    console.log("404 NOT FOUND:", req.method, req.originalUrl);

    next(new ExpressError(404, "Page Not Found!"));

});

// ==========================================
// 11. GENERAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {

    console.error("APPLICATION ERROR:", err);

    console.error("ERROR STACK:", err.stack);

    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || 500;

    const message = err.message || "Something Went Wrong!";

    res.status(status).render("listings/error.ejs", {
        message: message
    });

});

// ==========================================
// 12. DATABASE CONNECTION & SERVER START
// ==========================================

async function startServer() {

    try {

        // Connect to MongoDB Atlas
        await mongoose.connect(dbUrl);

        console.log("Connected to MongoDB Atlas successfully!");

        // Start server after database connection
        app.listen(PORT, () => {

            console.log(`WanderLust server running on port ${PORT}`);

        });

    } catch (err) {

        console.error("SERVER STARTUP ERROR:", err);

        process.exit(1);

    }

}

startServer();
