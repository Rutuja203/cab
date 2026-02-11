import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

const Layout = () => {
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Navbar />
            <main className="flex-grow container mx-auto px-4 py-8">
                <Outlet />
            </main>
            <footer className="bg-gray-800 text-white py-6 text-center">
                <p>&copy; 2024 Cab Booking System. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default Layout;
