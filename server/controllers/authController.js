import User from '../models/User.js';
import CompanyProfile from '../models/CompanyProfile.js';
import generateToken from '../utils/generateToken.js';
import { notifyAdmins } from '../utils/notificationHelper.js';

// @desc    Register a new client or scrapping company
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  const { name, email, password, role = 'user', phone = '', address = '', companyDetails } = req.body;

  try {
    if (role === 'admin') {
      res.status(400);
      throw new Error('Cannot self-register as administrator');
    }

    if (!['user', 'company'].includes(role)) {
      res.status(400);
      throw new Error('Invalid role selected. Allowed roles: user, company');
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists with this email');
    }

    // Validate company registration uniqueness before creating User to avoid orphaned records
    if (role === 'company') {
      if (
        !companyDetails?.companyName ||
        !companyDetails?.registrationNumber ||
        !companyDetails?.licenseNumber ||
        !companyDetails?.city
      ) {
        res.status(400);
        throw new Error('Company name, registration number, license number, and city are required for company accounts');
      }

      const existingCompany = await CompanyProfile.findOne({
        registrationNumber: companyDetails.registrationNumber.trim().toUpperCase()
      });
      if (existingCompany) {
        res.status(400);
        throw new Error('A company with this registration number already exists');
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone,
      address
    });

    let companyProfile = null;
    if (role === 'company') {
      try {
        companyProfile = await CompanyProfile.create({
          user: user._id,
          companyName: companyDetails.companyName,
          registrationNumber: companyDetails.registrationNumber,
          licenseNumber: companyDetails.licenseNumber,
          address: companyDetails.address || address || 'Address pending update',
          city: companyDetails.city,
          contactPhone: companyDetails.contactPhone || phone || 'N/A',
          serviceAreas: companyDetails.serviceAreas || [companyDetails.city],
          approvalStatus: 'pending'
        });

        await notifyAdmins({
          title: 'New Company Pending Approval',
          message: `${companyProfile.companyName} (${companyProfile.city}) registered and awaits verification.`,
          type: 'company_approval',
          relatedId: companyProfile._id,
          relatedModel: 'CompanyProfile'
        });
      } catch (companyErr) {
        await User.findByIdAndDelete(user._id);
        throw companyErr;
      }
    }

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        isActive: user.isActive,
        createdAt: user.createdAt,
        companyProfile,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get JWT
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (user.isActive === false) {
      res.status(403);
      throw new Error('Your account has been suspended. Please contact an administrator.');
    }

    let companyProfile = null;
    if (user.role === 'company') {
      companyProfile = await CompanyProfile.findOne({ user: user._id });
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        isActive: user.isActive,
        createdAt: user.createdAt,
        companyProfile,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    let companyProfile = null;
    if (req.user.role === 'company') {
      companyProfile = await CompanyProfile.findOne({ user: req.user._id });
    }

    const userObj = req.user.toObject();
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: {
        ...userObj,
        companyProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own user profile (name, phone, address)
// @route   PUT /api/auth/me
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;

    await user.save();

    let companyProfile = null;
    if (user.role === 'company') {
      companyProfile = await CompanyProfile.findOne({ user: user._id });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        ...user.toObject(),
        companyProfile
      }
    });
  } catch (error) {
    next(error);
  }
};
