const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
    comment : String,
    rating :{ 
        type : Number,
        min : 1,
        max : 5
    },
    created_at:{
        type : Date,
        default : Date.now(),
    },
    author:{
        type : Schema.Types.ObjectId,
        ref: "User",    
    }
});

module.exports = mongoose.model("Review",reviewSchema);
/*const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const passportLocalMongoose = require('passport-local-mongoose');

const userSchema = new Schema({
    email : {
        type : String,
        required:true
    }
})

userSchema.plugin(passportLocalMongoose);
module.exports = mongoose.model('User',userSchema);*/