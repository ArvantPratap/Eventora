const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;
const emailConfigured = Boolean(emailUser && emailPass);

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: emailUser,
        pass: emailPass,
    },
    tls: {
        rejectUnauthorized: false,
    },
});

exports.sendOTPEmail = async (email, otp, type) => {
    const title = type === 'account_verification' ? 'Verify your Eventora Account' : 'Eventora Booking Verification';
    const msg = type === 'account_verification' ? 'Please use the following OTP to verify your account:' : 'Please use the following OTP to confirm your event booking:';

    const mailOptions = {
        from: emailUser || 'no-reply@eventora.com',
        to: email,
        subject: title,
        html: `
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                <h2 style="color: #333;">${title}</h2>
                <p style="font-size: 16px; color: #555;">${msg}</p>
                <div style="font-size: 24px; font-weight: bold; margin: 20px 0; color: #007BFF;">
                    ${otp}
                </div>
                <p style="font-size: 14px; color: #999;">This OTP will expire in 5 minutes.</p>
            </div>
        `
    };

    if (!emailConfigured) {
        console.warn(`Email credentials are not configured. OTP for ${email}: ${otp}`);
        return;
    }

    try {
        await transporter.sendMail(mailOptions);
        console.log(`OTP email sent to ${email} for ${type}`);
    } catch (error) {
        console.error(`Error sending OTP email to ${email}:`, error);
        if (process.env.NODE_ENV === 'production') {
            throw new Error('Failed to send OTP email');
        }
        console.warn('Continuing without email delivery because the email service failed in non-production mode.');
    }
};

exports.sendBookingEmail = async (email, eventTitle, bookingId) => {
    const title = 'Your Eventora Booking Status';
    const mailOptions = {
        from: emailUser || 'no-reply@eventora.com',
        to: email,
        subject: `${title} - ${eventTitle}`,
        html: `
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                <h2 style="color: #333;">Booking Confirmed</h2>
                <p style="font-size: 16px; color: #555;">Your booking for <strong>${eventTitle}</strong> has been confirmed.</p>
                <p style="font-size: 14px; color: #777;">Booking ID: <strong>${bookingId}</strong></p>
                <p style="font-size: 12px; color: #999;">If you have questions, contact support.</p>
            </div>
        `
    };

    if (!emailConfigured) {
        console.warn(`Email credentials not configured. Booking email for ${email}: ${eventTitle} (id: ${bookingId})`);
        return;
    }

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Booking confirmation email sent to ${email} for ${eventTitle}`);
    } catch (error) {
        console.error(`Error sending booking email to ${email}:`, error);
        // Do not throw — keep confirmation flow resilient even if email fails
    }
};