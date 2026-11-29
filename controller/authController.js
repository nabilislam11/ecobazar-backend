const jwt = require("jsonwebtoken");
const User = require("../model/userSchema");
const { mailVerification, resetPassword } = require("../utils/email");
const emptyFieldValidation = require("../utils/validation");
const tokenGenarator = require("../utils/token");
const bcrypt = require("bcrypt");

const registrationController = async (req, res) => {
  const { firstName, lastName, email, password, confirmPassword } = req.body;

  try {
    const existinguser = await User.findOne({ email: email });
    if (existinguser) {
      return res.status(401).json({
        success: false,
        message: "This user is already exists",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Password was not match",
      });
    }
    const hash = await bcrypt.hashSync(password, 10);
    console.log(hash, "hash");

    let user = new User({
      email: email,
      password: hash,
      firstName: firstName,
      lastName: lastName,
    });
    await user.save();

    const token = tokenGenarator(
      { id: user._id, email: user.email },
      process.env.ACCESS_TOKEN_SECRET,
      "1d",
    );
    try {
      await mailVerification(token, email);
    } catch (mailError) {
      console.log("Email sending failed:", mailError);
    }
    return res.status(201).json({
      success: true,
      message: "Registration successfull",
    });
  } catch (error) {
    console.log("Registration API Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error ",
    });
  }
};
const loginController = async (req, res) => {
  const { email, password } = req.body;

  emptyFieldValidation(res, email, password);

  try {
    const user = await User.findOne({ email: email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This user not registered",
      });
    }
    if (user.isHold) {
      return res.status(403).json({
        success: false,
        message: "Your account is currently suspended. Please contact support.",
      });
    }

    const pass = await bcrypt.compare(password, user.password);

    if (!pass) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credential",
      });
    }

    // Generate Access Token
    const accessToken = tokenGenarator(
      {
        id: user._id,
        tokenType: "access",
      },
      process.env.ACCESS_TOKEN_SECRET,
      "1d",
    );

    return res.status(200).json({
      success: true,
      message: "Successfully login",
      data: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isVerified: user.isVerified,
        isHold: user.isHold,
        role: user.role,
        accessToken: accessToken,
      },
    });
  } catch (error) {
    console.log("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
const forgotPasswordController = async (req, res) => {
  const { email } = req.body;
  emptyFieldValidation(res, email);

  try {
    const user = await User.findOne({ email: email });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This user not registered ",
      });
    }
    const token = tokenGenarator(
      { id: user._id, email: user.email },
      process.env.ACCESS_TOKEN_SECRET,
      "1d",
    );
    console.log("ORIGINAL TOKEN:", token);
    await resetPassword(token, email);
    return res.status(201).json({
      success: true,
      message: "Please check your email",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "server error",
    });
  }
};
const resetPasswordController = async (req, res) => {
  const { token } = req.params;
  const { newPassword, confirmPassword } = req.body;

  try {
    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Both password fields are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password did not match",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const hash = await bcrypt.hash(newPassword, 10);

    const user = await User.findByIdAndUpdate(
      decoded.id,
      {
        password: hash,
      },
      {
        new: true,
      },
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
const resentVerificationController = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email: email });
    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }
    if (user.isVerified) {
      return res.status(400).json({
        message: "User is already verified",
      });
    }
    const token = tokenGenarator(
      {
        id: user._id,
        email: user.email,
      },
      process.env.ACCESS_TOKEN_SECRET,
      "1d",
    );

    await mailVerification(token, email);
    return res.status(200).json({
      success: true,
      message: "Please verify your email",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error ",
    });
  }
};
const verifyEmailController = async (req, res) => {
  const { token } = req.params;
  const decoded = jwt.verify(
    token,
    process.env.ACCESS_TOKEN_SECRET,
    async function (err, decoded) {
      if (err) {
        return res.status(400).json({
          message: "unauthorized",
        });
      }
      try {
        const user = decoded.id;
        const findUser = await User.findById(user);
        if (!findUser) {
          return res.status(404).json({
            success: false,
            message: "User not found ",
          });
        }
        if (findUser.isVerified) {
          return res.status(400).json({
            message: "User is already verified ",
          });
        } else {
          findUser.isVerified = true;
          await findUser.save();
          res.status(200).json({
            success: true,
            message: "Verify successfully done",
          });
        }
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: "server error",
        });
      }
    },
  );
};
module.exports = {
  registrationController,
  loginController,
  forgotPasswordController,
  resetPasswordController,
  resentVerificationController,
  verifyEmailController,
};
