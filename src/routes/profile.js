const express = require("express");
const bcrypt = require("bcrypt");
const profileRouter = express.Router();
const User = require("../models/user");
const { userAuth } = require("../middleware/auth");
const { validateEditProfileData } = require("../utils/validation")

//profile api
profileRouter.get("/profile/view", userAuth, async (req, res) => {
    try {
        const user = req.user;
        res.send(user);
    } catch (err) {
        res.status(400).send("ERROR: " + err.message);
    }
});

//Update data of the user.
profileRouter.patch("/user/:userId", async (req, res) => {
    const userId = req.params?.userId;
    const data = req.body;
    // console.log(data);
    try {
        const ALLOWED_UPDATE = ["photoUrl", "age", "about", "gender", "skill"];
        const isUpdateAllowed = Object.keys(data).every((k) => ALLOWED_UPDATE.includes(k));

        if (!isUpdateAllowed) {
            throw new Error("Update not allowed");
        }
        if (data?.skill?.length > 10) {
            throw new Error("Skill cannot more than 10.");
        }
        const user = await User.findByIdAndUpdate({ _id: userId }, data, {
            returnDocument: "after",
            runValidators: true,
        });
        // console.log(user);
        res.send("User data updated successfully");
    } catch (err) {
        res.status(400).send("UPDATE FAILED:" + err.message);
    }

});
//update profile
profileRouter.patch("/profile/edit", userAuth, async (req, res) => {
    try {
        if (!validateEditProfileData(req)) {
            throw new Error("Invalid Edit request");
        }
        const LoggedInUser = req.user;
        Object.keys(req.body).forEach((key) => (LoggedInUser[key] = req.body[key]));
        await LoggedInUser.save();
        res.send(`${LoggedInUser.firstName},your Profile updated successfully`);
    } catch (err) {
        res.status(400).send("ERROR :" + err.message);
    }

})
//update profile password
profileRouter.patch("/profile/change-password", userAuth, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }
        const user = req.user;
        console.log(user); //loggedIn user
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password)
        if (!isPasswordValid) {
            return res.status(400).json({
                message: "Incorrect current password"
            });
        }
        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();
        return res.status(400).json({
            message: "Password changed Successfully"
        });

    } catch (err) {
        return res.status(500).json({
            message: "Something went wrong"
        });
    }
})

module.exports = profileRouter;