import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FaTicketAlt } from 'react-icons/fa';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="bg-[#020613] shadow-lg h-16 w-full px-30">
            <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between">
                <Link to="/" className="text-white text-2xl font-bold flex items-center gap-2">
                    <FaTicketAlt /> Eventora
                </Link>
                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                    <Link to="/" className="text-gray-200 hover:text-white transition cursor-pointer">Events</Link>
                    {user ? (
                        <>
                            <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="text-gray-200 hover:text-white transition">Dashboard</Link>
                            <button onClick={handleLogout} className="bg-gray-700 hover:bg-black text-white px-4 py-2 rounded-xl transition">Logout</button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="text-gray-200 hover:text-white transition">Login</Link>
                            <Link to="/register" className="bg-white text-gray-900 hover:bg-gray-100 px-4 py-2 rounded-xl font-semibold transition">Sign Up</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;