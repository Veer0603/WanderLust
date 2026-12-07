
// ==========================================
// 1. LOAD ENVIRONMENT VARIABLES
// ==========================================

if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

// ==========================================
// 2. IMPORT REQUIRED MODULES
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
// 5. INITIALIZE DEFAULT EJS VARIABLES
// ==========================================

// IMPORTANT: This must come BEFORE session middleware.
// This ensures navbar.ejs always has defined variables,
// even if session loading encounters an error.

app.use((req, res, next) => {

    res.locals.currUser = null;

    res.locals.success = [];

    res.locals.error = [];

    next();

});


// ==========================================
// MONGODB SESSION STORE
// ==========================================

const store = MongoStore.create({

    mongoUrl: dbUrl,

    collectionName: "sessions_v2",

    crypto: {
        secret: secret
    },

    touchAfter: 24 * 3600,

    // Handle both string and object session records
    serialize: (session) => {
        return JSON.stringify(session);
    },

    unserialize: (session) => {

        // If already an object, return it directly
        if (typeof session === "object" && session !== null) {
            return session;
        }

        // If string, parse it normally
        if (typeof session === "string") {
            return JSON.parse(session);
        }

        throw new Error("Invalid MongoDB session format");
    }

});

store.on("error", (err) => {
    console.error("MONGODB SESSION STORE ERROR:", err);
});


store.on("error", (err) => {

    console.error("MONGODB SESSION STORE ERROR:", err);

});

// ==========================================
// 7. EXPRESS SESSION CONFIGURATION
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

// Register session only once
app.use(session(sessionOptions));

// Register flash only once
app.use(flash());

// ==========================================
// 8. PASSPORT AUTHENTICATION
// ==========================================

app.use(passport.initialize());

app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());

passport.deserializeUser(User.deserializeUser());

// ==========================================
// 9. GLOBAL RESPONSE LOCALS
// ==========================================

app.use((req, res, next) => {

    res.locals.currUser = req.user || null;

    res.locals.success = req.flash("success") || [];

    res.locals.error = req.flash("error") || [];

    next();

});

// ==========================================
// 10. APPLICATION ROUTES
// ==========================================

// Homepage
app.get("/", (req, res) => {
    res.redirect("/listings");
});

// Listings routes
app.use("/listings", listingRouter);

// Reviews routes
app.use("/listings/:id/reviews", reviewRouter);

// User authentication routes
app.use("/", userRouter);

// ==========================================
// 11. 404 ERROR HANDLING
// ==========================================

app.all("/{*any}", (req, res, next) => {

    console.log("404 NOT FOUND:", req.method, req.originalUrl);

    next(new ExpressError(404, "Page Not Found!"));

});

// ==========================================
// 12. GENERAL ERROR HANDLING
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
// 13. DATABASE CONNECTION & SERVER START
// ==========================================

async function startServer() {

    try {

        // Connect to MongoDB Atlas
        await mongoose.connect(dbUrl);

        console.log("Connected to MongoDB Atlas successfully!");

        // Start server after successful DB connection
        app.listen(PORT, () => {

            console.log(`WanderLust server running on port ${PORT}`);

        });

    } catch (err) {

        console.error("SERVER STARTUP ERROR:", err);

        process.exit(1);

    }

}

// Start application
startServer();
