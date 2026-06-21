import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/axios';
import { Link, useNavigate } from 'react-router-dom';
import { FaTicketAlt, FaTimesCircle } from 'react-icons/fa';

const UserDashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sortOrder, setSortOrder] = useState('desc');

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchBookings();
    }, [user, navigate, sortOrder]);

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings/my', { params: { sort: sortOrder } });
            setBookings(data);
        } catch (error) {
            console.error('Error fetching bookings', error);
        } finally {
            setLoading(false);
        }
    };

    const cancelBooking = async (id) => {
        if (window.confirm('Are you sure you want to cancel this booking request?')) {
            try {
                await api.delete(`/bookings/${id}`);
                fetchBookings();
            } catch (error) {
                alert(error.response?.data?.message || 'Error cancelling booking');
            }
        }
    };

    if (loading) return <div className="text-center py-20 text-xl font-semibold">Loading dashboard...</div>;

    return (
        <div className="max-w-6xl mx-auto mt-8 mb-12">
            <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mb-8 border border-gray-100 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-6 ">
                <div className="w-20 h-20 bg-gray-200 text-gray-900 rounded-full flex items-center justify-center text-3xl font-bold uppercase tracking-widest shrink-0">
                    {user?.name.charAt(0)}
                </div>
                <div className="flex flex-col items-center sm:items-start">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">Welcome, {user?.name}!</h1>
                    <p className="text-gray-500 flex items-center justify-center sm:justify-start gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span> User Dashboard
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2 sm:gap-3">
                    <FaTicketAlt className="text-gray-700" /> My Bookings requests
                </h2>
                <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-500">Sort:</label>
                    <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="border rounded px-2 py-1 text-sm">
                        <option value="desc">Newest First</option>
                        <option value="asc">Oldest First</option>
                    </select>
                </div>
            </div>

            {bookings.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center border border-gray-100">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaTicketAlt className="text-gray-300 text-3xl" />
                    </div>
                    <p className="text-xl text-gray-500 mb-6 mt-4 font-medium">You haven't booked any events yet.</p>
                    <Link to="/" className="inline-block bg-gray-900 hover:bg-black text-white font-bold py-3 px-8 rounded-lg transition shadow-md">
                        Browse Events
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {bookings.map((booking) => (
                        <div key={booking._id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition border border-gray-100 flex flex-col">
                            <div className="p-3 border-b border-gray-50 flex grow">
                                {booking.eventId ? (
                                    <>
                                        <div className="flex flex-col lg:flex-row justify-between gap-5">

                                            {/* Left Side */}
                                            <div className="lg:w-[73%]">
                                                {/* Title */}
                                                <h3 className="text-xl font-bold text-slate-900 leading-tight mb-2">
                                                    {booking.eventId.title}
                                                </h3>

                                                {/* Description (optional) */}
                                                <p className="text-xs text-gray-500 mb-4 overflow-hidden max-h-18">
                                                    {booking.eventId.description}
                                                </p>

                                                {/* Badges */}
                                                <div className="flex flex-wrap gap-3">
                                                    <span
                                                        className={`px-4 py-2 text-xs font-bold rounded-xl uppercase tracking-wider ${booking.status === "confirmed"
                                                                ? "bg-green-100 text-green-700"
                                                                : booking.status === "cancelled"
                                                                    ? "bg-red-100 text-red-700"
                                                                    : "bg-yellow-100 text-yellow-700"
                                                            }`}
                                                    >
                                                        {booking.status}
                                                    </span>

                                                    {booking.status !== "cancelled" && (
                                                        <span
                                                            className={`px-4 py-2 text-xs font-bold rounded-xl uppercase tracking-wider ${booking.paymentStatus === "paid"
                                                                    ? "bg-blue-100 text-blue-700"
                                                                    : "bg-gray-100 text-gray-700"
                                                                }`}
                                                        >
                                                            {booking.paymentStatus.replace("_", " ")}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Right Side */}
                                            <div className="lg:w-[27%] border-l border-gray-300 pl-2 space-y-3">

                                                <div>
                                                    <p className="text-xs tracking-widest text-gray-400 font-semibold">
                                                        Date
                                                    </p>
                                                    <p className="text-s font-semibold text-slate-900">
                                                        {new Date(booking.eventId.date).toLocaleDateString()}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs tracking-widest text-gray-400 font-semibold">
                                                        Amount
                                                    </p>
                                                    <p className="text-s font-semibold text-slate-900">
                                                        {booking.amount === 0 ? "Free" : `₹${booking.amount}`}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs tracking-widest text-gray-400 font-semibold">
                                                        Requested
                                                    </p>
                                                    <p className="text-s font-semibold text-slate-900">
                                                        {new Date(
                                                            booking.createdAt || booking.bookedAt
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </div>

                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-red-500 italic">Event details unavailable (might have been deleted)</p>
                                )}
                            </div>
                            <div className="p-3 bg-gray-50 flex justify-between items-center shrink-0">
                                {booking.eventId && booking.status !== 'cancelled' ? (
                                    <>
                                        <Link to={`/events/${booking.eventId._id}`} className="flex items-center gap-2 rounded-xl inset-ring-1 inset-violet-300/50 bg-violet-50 px-3 py-1 font-semibold text-violet-500 transition duration-200 hover:bg-violet-200 hover:text-violet-600">View Event</Link>
                                        <button
                                            onClick={() => cancelBooking(booking._id)}
                                            className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-1 font-semibold text-red-400 transition duration-200 hover:bg-red-100 hover:text-red-600 inset-ring-1 inset-red-600/90"
                                        >
                                            <FaTimesCircle /> Cancel Request
                                        </button>
                                    </>
                                ) : (
                                    <div className="w-full text-center text-sm text-gray-500 italic">Booking Cancelled</div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default UserDashboard;