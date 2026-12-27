const bcrypt = require("bcrypt");
const User = require("../models/User");
const Profile = require("../models/Profile");
const generateUserId = require("../utils/generateUserId");
const { normalizeTargetExam } = require("../utils/examAlias");
const generateToken = require("../utils/generateToken");
const {
  verifyMsg91AccessToken,
} = require("../services/msg91.service");

const validatePasswordStrength = (password) => {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return null;
};

// ==========================================
// VERIFY STUDENT OTP
// ==========================================
exports.verifyStudentOtp = async (req, res) => {
  try {
    const { phone, accessToken } = req.body;

    if (!phone || !accessToken) {
      return res.status(400).json({
        success: false,
        message: "Phone number and access token are required.",
      });
    }

    if (
      typeof phone !== "string" ||
      typeof accessToken !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification data.",
      });
    }

    const normalizedPhone = phone.trim();

    const user = await User.findOne({
      phone: normalizedPhone,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    const verification = await verifyMsg91AccessToken(accessToken);

    if (!verification.success) {
      return res.status(401).json({
        success: false,
        message: "OTP verification failed.",
      });
    }

    user.isVerified = true;
    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Mobile number verified successfully.",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Verify Student OTP Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// CHECK PHONE FOR FORGOT PASSWORD
// ==========================================
exports.checkResetPhone = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit mobile number.",
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits.",
      });
    }

    const user = await User.findOne({ phone: normalizedPhone }).select(
      "_id isBlocked"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this mobile number.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact your administrator.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Account verified. You can proceed with OTP.",
    });
  } catch (error) {
    console.error("Check Reset Phone Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// RESET PASSWORD WITH MSG91 OTP TOKEN
// ==========================================
exports.resetPasswordWithOtp = async (req, res) => {
  try {
    const { phone, accessToken, newPassword } = req.body;

    if (!phone || !accessToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Phone number, OTP verification token, and new password are required.",
      });
    }

    if (
      typeof phone !== "string" ||
      typeof accessToken !== "string" ||
      typeof newPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset password data.",
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits.",
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this mobile number.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact your administrator.",
      });
    }

    const verification = await verifyMsg91AccessToken(accessToken);

    if (!verification.success) {
      return res.status(401).json({
        success: false,
        message: "OTP verification failed or expired. Please request a new OTP.",
      });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
    user.password = await bcrypt.hash(newPassword, saltRounds);
    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Reset Password OTP Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};


// ==========================================
// PASSWORDLESS MOBILE + OTP LOGIN / REGISTER
// ==========================================
exports.otpLoginOrRegister = async (req, res) => {
  try {
    const { phone, accessToken } = req.body;

    if (!phone || !accessToken) {
      return res.status(400).json({
        success: false,
        message: "Phone number and OTP verification token are required.",
      });
    }

    const digits = String(phone).replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number.",
      });
    }

    const verification = await verifyMsg91AccessToken(String(accessToken));
    if (!verification.success) {
      return res.status(401).json({
        success: false,
        message: "OTP verification failed. Please try again.",
      });
    }

    let user = await User.findOne({
      phone: { $in: [digits, `91${digits}`, `+91${digits}`] },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await User.create({
        userId: generateUserId(),
        fullName: "Student",
        phone: digits,
        role: "student",
        authProvider: "local",
        isVerified: true,
        profileCompleted: false,
        lastLogin: new Date(),
      });
    } else {
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: "Your account has been blocked. Contact support.",
        });
      }
      user.isVerified = true;
      user.lastLogin = new Date();
      await user.save();
    }

    const profile = await Profile.findOne({ userId: user._id }).lean();
    const preferredExam = profile?.preferredExam || "";
    const hasRealName =
      Boolean(user.fullName) &&
      user.fullName.trim().toLowerCase() !== "student";
    const needsOnboarding =
      user.role === "student" &&
      (isNewUser || !hasRealName || !preferredExam);

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: needsOnboarding
        ? "Mobile verified! Complete your quick setup to start practicing."
        : "Login successful!",
      data: {
        token,
        needsOnboarding,
        user: {
          id: user._id,
          _id: user._id,
          userId: user.userId,
          fullName: user.fullName,
          phone: user.phone,
          email: user.email || "",
          role: user.role,
          isVerified: user.isVerified,
          profileCompleted: user.profileCompleted,
          targetExam: preferredExam,
          preferredExam,
        },
      },
    });
  } catch (error) {
    console.error("otpLoginOrRegister error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong during OTP sign-in. Please try again.",
    });
  }
};

// ==========================================
// COMPLETE QUICK 2-FIELD ONBOARDING (NAME + TARGET EXAM)
// ==========================================
exports.completeOnboarding = async (req, res) => {
  try {
    const { fullName, preferredExam } = req.body;

    const cleanName = String(fullName || "").trim();
    const cleanExam = normalizeTargetExam(String(preferredExam || "").trim());

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter your full name (at least 2 characters).",
      });
    }

    if (!cleanExam) {
      return res.status(400).json({
        success: false,
        message: "Please select your target exam.",
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    user.fullName = cleanName;
    user.profileCompleted = true;
    await user.save();

    await Profile.findOneAndUpdate(
      { userId: user._id },
      { $set: { preferredExam: cleanExam } },
      { upsert: true, new: true }
    );

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Profile ready! Let's start practicing.",
      data: {
        token,
        user: {
          id: user._id,
          _id: user._id,
          userId: user.userId,
          fullName: user.fullName,
          phone: user.phone,
          email: user.email || "",
          role: user.role,
          isVerified: user.isVerified,
          profileCompleted: true,
          targetExam: cleanExam,
          preferredExam: cleanExam,
        },
      },
    });
  } catch (error) {
    console.error("completeOnboarding error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save your profile right now. Please try again.",
    });
  }
};
