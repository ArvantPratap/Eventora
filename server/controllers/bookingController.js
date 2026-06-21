const Booking = require('../models/Bookings');
const OTP = require('../models/OTP');
const Event = require('../models/Event');
const {sendOTPEmail, sendBookingEmail} = require('../utils/email');

const generateOtp = () =>{
    return Math.floor(100000 + Math.random() * 900000).toString();
}

exports.sendBookingOTP = async(req, res)=>{
    try {
        const otp = generateOtp();
        await OTP.findOneAndDelete({email: req.user.email, action: 'event_booking'});
        await OTP.create({email: req.user.email, otp, action: 'event_booking'});
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        res.json({message: 'OTP sent to email'});
    } catch (error) {
        console.error('Error sending booking OTP:', error);
        res.status(500).json({message: 'Failed to send OTP', error: error.message});
    }
}

exports.bookEvent = async (req, res)=>{
    const {eventId, otp, paymentStatus} = req.body;

    const otpRecord = await OTP.findOne({email: req.user.email, otp, action: 'event_booking'});
    if(!otpRecord){
        return res.status(400).json({error: 'Invalid or Expired OTP'});
    }

    const event = await Event.findById(eventId);
    if(!event){
        return res.status(404).json({error: 'Event not found'});
    }

    if(event.totalSeats <= 0){
        return res.status(400).json({error: 'No seats available'});
    }

    const existingBooking = await Booking.findOne({userId: req.user._id, eventId: eventId});
    if(existingBooking){
        return res.status(400).json({error: 'You have already booked this event'});
    }

    const normalizedPaymentStatus = event.ticketPrice > 0 && paymentStatus === 'paid' ? 'paid' : 'non_paid';

    const booking = await Booking.create({
        userId: req.user._id,
        eventId,
        status: 'pending',
        paymentStatus: normalizedPaymentStatus,
        amount: event.ticketPrice
    });

    await OTP.deleteMany({email: req.user.email, action: 'event_booking'});
    // Return the booking object so the frontend can act on paymentStatus
    res.json({message: 'Booking successful. Please proceed to payment.', booking});  
}

exports.confirmBooking = async(req, res)=>{
    const paymentStatus = req.body.paymentStatus;
    if(!['paid', 'non_paid'].includes(paymentStatus)){
        return res.status(400).json({error: 'Invalid payment Status'})
    }
    const booking = await Booking.findById(req.params.id).populate('eventId').populate('userId');
    if(!booking){
        return res.status(404).json({error: 'Booking not Found'});
    }

    if(booking.status === 'confirmed'){
        return res.status(400).json({error: 'Booking is already confirmed'})
    }

    const event = await Event.findById(booking.eventId._id);
    if(!event){
        return res.status(404).json({error: 'Event not Found'});
    }
    if(event.availableSeats <= 0){
        return res.status(400).json({error: 'No Seats Available'})
    }

    booking.status = 'confirmed';
    booking.paymentStatus = paymentStatus;
    await booking.save();
    event.availableSeats -= 1;
    await event.save();

    //admin confirm booking, send email to user
    await sendBookingEmail(booking.userId.email, event.title, booking._id);

    res.json({message: 'Booking confirmed'});
}

exports.getAllBookings = async(req, res)=>{
    const sortOrder = req.query.sort === 'asc' ? 1 : -1;
    const bookings = await Booking.find().populate('eventId').populate('userId').sort({ createdAt: sortOrder });
    res.json(bookings);
}

exports.getMyBookings = async(req, res)=>{
    const sortOrder = req.query.sort === 'asc' ? 1 : -1;
    const bookings = await Booking.find({userId: req.user._id}).populate('eventId').sort({ createdAt: sortOrder });
    res.json(bookings);
}

exports.cancelBooking = async (req, res) =>{
    const booking = await Booking.findById(req.params.id).populate('eventId');
    if(!booking){
        return res.status(404).json({error: 'Booking not Found'});
    }

    if(req.user.role !== 'admin' && booking.userId.toString() !== req.user._id.toString()){
        return res.status(403).json({error: 'You are not authorized to cancel this booking'});
    }

    if(booking.status === 'cancelled'){
        return res.status(400).json({error: 'Booking is already cancelled'});
    }

    if(booking.status === 'confirmed'){
        const event = await Event.findById(booking.eventId._id);
        if(event){
            event.availableSeats += 1;
            await event.save();
        }
    }

    booking.status = 'cancelled';
    await booking.save();

    res.json({message: 'Booking cancelled successfully'});
}
