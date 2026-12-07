require("dotenv").config();

const mongoose = require("mongoose");
const Listing = require("./models/listing");

const MONGO_URL = 'mongodb://127.0.0.1:27017/wanderlust';
const MAP_TOKEN = process.env.MAP_TOKEN;

async function main() {

    // Connect to MongoDB
    await mongoose.connect(MONGO_URL);

    console.log("Connected to MongoDB");

    // Find old listings that don't have geometry
    const listings = await Listing.find({
        $or: [
            { geometry: { $exists: false } },
            { "geometry.coordinates": { $exists: false } }
        ]
    });

    console.log(`Found ${listings.length} listings without geometry`);

    for (let listing of listings) {

        try {

            // Create search query
            const query = `${listing.location}, ${listing.country}`;

            console.log(`\nSearching: ${query}`);

            const url =
                `https://api.mapbox.com/search/geocode/v6/forward` +
                `?q=${encodeURIComponent(query)}` +
                `&limit=1` +
                `&access_token=${MAP_TOKEN}`;

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(
                    `Mapbox API error: ${response.status}`
                );
            }

            const data = await response.json();

            // Check whether Mapbox found a location
            if (!data.features || data.features.length === 0) {

                console.log(
                    `❌ Location not found: ${query}`
                );

                continue;
            }

            // Mapbox returns coordinates as:
            // [longitude, latitude]
            const coordinates =
                data.features[0].geometry.coordinates;

            console.log(
                `✅ Coordinates found: ${coordinates}`
            );

            // Add geometry to listing
            listing.geometry = {
                type: "Point",
                coordinates: coordinates
            };

            // Save listing
            await listing.save();

            console.log(
                `✅ Updated listing: ${listing.title}`
            );

        } catch (error) {

            console.log(
                `❌ Error updating ${listing.title}:`,
                error.message
            );
        }
    }

    console.log("\n=================================");
    console.log("Geometry migration completed!");
    console.log("=================================");

    await mongoose.connection.close();
}

main().catch((err) => {

    console.error("Migration failed:");
    console.error(err);

    mongoose.connection.close();
});