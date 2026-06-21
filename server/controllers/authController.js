const User = require('../models/User');
const OTP = require('../models/OTP');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {sendOTPEmail} = require('../utils/email');


const generateToken = (id, role)=>{
    return jwt.sign({id, role}, process.env.JWT_SECRET, {expiresIn: '7d'});
}

//Register User
exports.registerUser = async(req, res)=>{
    const {name, email, password} = req.body;

    //Check if user already exists
    const existingUser = await User.findOne({email});
    if(existingUser){
        if(existingUser.isVerified){
            return res.status(400).json({message: 'User already exists'});
        }

        try {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            existingUser.name = name;
            existingUser.password = hashedPassword;
            await existingUser.save();

            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            console.log(`Resending OTP for unverified user ${email}: ${otp}`);
            await OTP.deleteMany({email, action: 'account_verification'});
            await OTP.create({email, otp, action: 'account_verification'});
            await sendOTPEmail(email, otp, 'account_verification');

            return res.status(200).json({
                message: 'Account already exists but is not verified. A new OTP has been sent to your email.',
                email: existingUser.email
            });
        } catch (error) {
            return res.status(500).json({message: 'Server error', error: error.message});
        }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    try {
        //Create new user
        const user = await User.create({name, email, password: hashedPassword, role: 'user', isVerified: false});

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        console.log(`OTP for ${email}: ${otp}`);
        await OTP.create({email, otp, action: 'account_verification'});
        await sendOTPEmail(email, otp, 'account_verification');

        res.status(201).json({
            message: 'User registered successfully. Please check your email for the OTP to verify your account.',
            email: user.email
        });

    } catch (error) {
        res.status(500).json({message: 'Server error', error: error.message});
    }
};

//Login User
exports.loginUser = async(req, res)=>{
    const {email, password} = req.body;

    let user = await User.findOne({email});
    if(!user){
        return res.status(400).json({error: 'Invalid Credentials! Please Sign Up First'});
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if(!isMatch){
        return res.status(400).json({error: 'Invalid Credentials'});
    }

    if(!user.isVerified && user.role === 'user'){
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        await OTP.deleteMany({email, action: 'account_verification'}); //Remove any existing OTPs for this email and action
        await OTP.create({email, otp, action: 'account_verification'});
        await sendOTPEmail(email, otp, 'account_verification');

        return res.status(400).json({
            message: 'Account not verified. Please check your email for the OTP to verify your account.',
            email: user.email
        });
    }

    res.json({
        message: 'Login Successful',
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role)
    });
};

//verify OTP
exports.verifyOTP = async (req, res)=>{
    const {email, otp} = req.body;
    const otpRecord = await OTP.findOne({email, otp, action: 'account_verification'})

    if(!otpRecord){
        return res.status(400).json({error: 'Invalid or Expired OTP'}) 
    }

    const user = await User.findOneAndUpdate({email}, {isVerified: true});
    await OTP.deleteMany({email, action: 'account_verification'});
    res.json(
        {
            message: 'Account verified successfully. You can now Login.',
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id, user.role)
        }
    );
}