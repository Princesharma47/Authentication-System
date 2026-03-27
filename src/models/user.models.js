import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true , "Username is require"],
        unique: [true , "Username must be unique"]
    },
    email: {
        type: String,
        required: [true , "Email is require"],
        unique: [true , "Email must be unique"]
    },
    password: {
        type: String,
        required: [true , "Password is require"]
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    verifyOtp: {
        type: String,
        default: ""
    },
    verifyOtpExpireAt: {
        type: Number,
        default: 0
    }
});

const UserModel = mongoose.model("User", userSchema);

export default  UserModel;