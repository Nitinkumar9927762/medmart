const crypto = require('crypto');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { sendEmail, emailTemplates } = require('../utils/email');
const { AppError } = require('../middleware/errorHandler');

/**
 * @desc    Register new user (B2C / B2B)
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
exports.register = async (req, res) => {
  const { name, email, password, phone, role = 'customer', ...b2bFields } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // For B2B, set pending approval
  const userData = {
    name, email, password, phone,
    role: role === 'b2b' ? 'b2b' : 'customer',
    ...(role === 'b2b' && {
      businessName: b2bFields.businessName,
      gstNumber: b2bFields.gstNumber,
      drugLicenseNumber: b2bFields.drugLicenseNumber,
      businessCategory: b2bFields.businessCategory,
      b2bApproved: false, // Requires admin approval
    }),
    // Set referral
    ...(b2bFields.referralCode && {
      referredBy: await User.findOne({ referralCode: b2bFields.referralCode }).select('_id').then(u => u?._id),
    }),
  };

  const user = await User.create(userData);

  // Send verification email
  const verificationToken = user.generateEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
  try {
    const template = emailTemplates.welcome(user.name, verifyUrl);
    await sendEmail({ to: user.email, ...template });
  } catch (emailErr) {
    console.error('Welcome email failed:', emailErr.message);
    // Don't fail registration if email fails
  }

  const token = generateToken(user._id, res);

  res.status(201).json({
    success: true,
    message: 'Account created successfully. Please verify your email.',
    data: {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        avatar: user.avatar,
        referralCode: user.referralCode,
      },
    },
  });
};

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Please provide email and password.', 400);
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.isBlocked) {
    throw new AppError('Your account has been blocked. Contact support.', 403);
  }

  // Update login stats
  user.lastLogin = new Date();
  user.loginCount = (user.loginCount || 0) + 1;
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id, res);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        avatar: user.avatar,
        phone: user.phone,
        referralCode: user.referralCode,
        b2bApproved: user.b2bApproved,
      },
    },
  });
};

/**
 * @desc    Get current logged-in user
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).populate('addresses');
  res.status(200).json({ success: true, data: user });
};

/**
 * @desc    Logout
 * @route   POST /api/v1/auth/logout
 * @access  Private
 */
exports.logout = async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

/**
 * @desc    Send OTP to email/phone
 * @route   POST /api/v1/auth/send-otp
 * @access  Public
 */
exports.sendOTP = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    throw new AppError('No account found with this email.', 404);
  }

  const otp = user.generateOTP();
  await user.save({ validateBeforeSave: false });

  const template = emailTemplates.otp(user.name, otp);
  await sendEmail({ to: user.email, ...template });

  res.status(200).json({
    success: true,
    message: `OTP sent to ${email.replace(/(.{3}).*(@)/, '$1***$2')}`,
  });
};

/**
 * @desc    Verify OTP
 * @route   POST /api/v1/auth/verify-otp
 * @access  Public
 */
exports.verifyOTP = async (req, res) => {
  const { email, otp } = req.body;

  const hashedOTP = crypto.createHash('sha256').update(otp).digest('hex');
  const user = await User.findOne({
    email,
    otp: hashedOTP,
    otpExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError('Invalid or expired OTP.', 400);
  }

  user.otp = undefined;
  user.otpExpiry = undefined;
  user.isVerified = true;
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id, res);

  res.status(200).json({
    success: true,
    message: 'OTP verified successfully',
    data: { token, user: { _id: user._id, name: user.name, email: user.email, role: user.role } },
  });
};

/**
 * @desc    Forgot password — send reset email
 * @route   POST /api/v1/auth/forgot-password
 * @access  Public
 */
exports.forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    // Don't reveal if email exists
    return res.status(200).json({
      success: true,
      message: 'If an account exists, you will receive a reset email.',
    });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  const template = emailTemplates.passwordReset(user.name, resetUrl);

  try {
    await sendEmail({ to: user.email, ...template });
    res.status(200).json({
      success: true,
      message: 'Password reset email sent.',
    });
  } catch (err) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Email could not be sent. Please try again later.', 500);
  }
};

/**
 * @desc    Reset password with token
 * @route   PUT /api/v1/auth/reset-password
 * @access  Public
 */
exports.resetPassword = async (req, res) => {
  const { token, password } = req.body;

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError('Invalid or expired reset token.', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpiry = undefined;
  await user.save();

  const jwtToken = generateToken(user._id, res);
  res.status(200).json({ success: true, message: 'Password reset successful', data: { token: jwtToken } });
};

/**
 * @desc    Change password (authenticated)
 * @route   PUT /api/v1/auth/change-password
 * @access  Private
 */
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({ success: true, message: 'Password changed successfully' });
};

/**
 * @desc    Verify email with token
 * @route   GET /api/v1/auth/verify-email
 * @access  Public
 */
exports.verifyEmail = async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.query.token).digest('hex');
  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError('Invalid or expired verification token.', 400);
  }

  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: 'Email verified successfully' });
};
