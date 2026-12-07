
// ==========================================
// LOAD ENVIRONMENT VARIABLES
// ==========================================

if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

// ==========================================
// IMPORT REQUIRED MODULES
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
// ENVIRONMENT VARIABLES
// ==========================================

const PORT = process.env.PORT || 8080;
const dbUrl = process.env.ATLASDB_URL;
const secret = process.env.SECRET;

// Check environment variables

if (!dbUrl) {
    throw new Error(
        "ATLASDB_URL is missing. Check Render environment variables."
    );
}

if (!secret) {
    throw new Error(
        "SECRET is missing. Check Render environment variables."
    );
}

// ==========================================
// EXPRESS CONFIGURATION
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
// MONGODB SESSION STORE
// ==========================================

const store = MongoStore.create({

    mongoUrl: dbUrl,

    crypto: {
        secret: secret
    },

    touchAfter: 24 * 3600

});

store.on("error", (err) => {
    console.error("MONGODB SESSION STORE ERROR:", err);
});

// ==========================================
// EXPRESS SESSION CONFIGURATION
// ==========================================

const sessionOptions = {

    store: store,

    secret: secret,

    resave: false,

    saveUninitialized: false,

    cookie: {

        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,

        maxAge: 7 * 24 * 60 * 60 * 1000,

        httpOnly: true,

        secure: process.env.NODE_ENV === "production",

        sameSite: "lax"

    }

};

// Register session middleware ONLY ONCE

app.use(session(sessionOptions));

// Flash middleware ONLY ONCE

app.use(flash());

// ==========================================
// PASSPORT CONFIGURATION
// ==========================================

app.use(passport.initialize());

app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());

passport.deserializeUser(User.deserializeUser());

// ==========================================
// GLOBAL RESPONSE LOCALS
// ==========================================

app.use((req, res, next) => {

    res.locals.success = req.flash("success");

    res.locals.error = req.flash("error");

    // Make currUser available in every EJS template

    res.locals.currUser = req.user || null;

    next();

});

// ==========================================
// APPLICATION ROUTES
// ==========================================

// Listings routes

app.use("/listings", listingRouter);

// Reviews routes

app.use("/listings/:id/reviews", reviewRouter);

// User authentication routes

app.use("/", userRouter);

// ==========================================
// 404 ERROR HANDLING
// ==========================================

app.all("/{*any}", (req, res, next) => {

    next(new ExpressError(404, "Page Not Found!"));

});

// ==========================================
// GENERAL ERROR HANDLING
// ==========================================

app.use((err, req, res, next) => {

    console.error("APPLICATION ERROR:", err);

    console.error("ERROR STACK:", err.stack);

    const {
        status = 500,
        message = "Something Went Wrong!"
    } = err;

    res.status(status).render("./listings/error.ejs", {
        message: message
    });

});

// ==========================================
// DATABASE CONNECTION & SERVER START
// ==========================================

async function startServer() {

    try {

        // Connect to MongoDB Atlas

        await mongoose.connect(dbUrl);

        console.log("Connected to MongoDB Atlas successfully!");

        // Start Express server after successful DB connection

        app.listen(PORT, () => {

            console.log(
                `WanderLust server running on port ${PORT}`
            );

        });

    } catch (err) {

        console.error("SERVER STARTUP ERROR:", err);

        process.exit(1);

    }

}

// Start application

startServer();
