const Event = require('../models/Event');

exports.getAllEvents = async (req, res) => {
    try {

        const filters = {}
        if (req.query.search) {
            filters.$or = [
                { title: { $regex: req.query.search, $options: 'i' } },
                { description: { $regex: req.query.search, $options: 'i' } }
            ];
        }
        if (req.query.category) {
            filters.category = req.query.category;
        }
        if (req.query.location) {
            filters.location = req.query.location;
        }
        if (req.query.ticketPrice) {
            filters.ticketPrice = req.query.ticketPrice;
        }

        // Return newest events first by default
        const events = await Event.find(filters).sort({ createdAt: -1 });
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createEvent = async (req, res) => {
    // Admin creates an event. Expect totalSeats and image (or imageUrl) in the body.
    const { title, description, date, location, category, ticketPrice, totalSeats, availableSeats, image, imageUrl } = req.body;
    try {
        const seats = Number(totalSeats) || 0;
        const avail = typeof availableSeats !== 'undefined' ? Number(availableSeats) : seats;
        const img = imageUrl || image || '';

        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            ticketPrice: Number(ticketPrice) || 0,
            totalSeats: seats,
            availableSeats: avail,
            imageUrl: img,
            createdBy: req.user._id
        });

        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateEvent = async (req, res) => {
    const { title, description, date, location, category, ticketPrice, totalSeats, availableSeats, image, imageUrl } = req.body;
    try {
        const updates = {
            title,
            description,
            date,
            location,
            category,
            ticketPrice: typeof ticketPrice !== 'undefined' ? Number(ticketPrice) : undefined,
        };

        if (typeof totalSeats !== 'undefined') updates.totalSeats = Number(totalSeats);
        if (typeof availableSeats !== 'undefined') updates.availableSeats = Number(availableSeats);
        const img = imageUrl || image;
        if (typeof img !== 'undefined') updates.imageUrl = img;

        // Remove undefined keys
        Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);

        const event = await Event.findByIdAndUpdate(req.params.id, updates, { new: true });
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
