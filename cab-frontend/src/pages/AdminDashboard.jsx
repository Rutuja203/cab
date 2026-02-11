import { useEffect, useState } from 'react';
import api from '../api';

const AdminDashboard = () => {
    const [users, setUsers] = useState([]);
    const [cabs, setCabs] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const usersRes = await api.get('/users/all');
                const cabsRes = await api.get('/cabs/available');
                setUsers(usersRes.data);
                setCabs(cabsRes.data);
            } catch (error) {
                console.error("Failed to fetch admin data");
            }
        };
        fetchData();
    }, []);

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-4">Users ({users.length})</h2>
                    <ul className="divide-y divide-gray-200">
                        {users.slice(0, 5).map(user => (
                            <li key={user.id} className="py-2 flex justify-between">
                                <span>{user.name}</span>
                                <span className="text-gray-500 text-sm">{user.role}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-4">Active Cabs ({cabs.length})</h2>
                    <ul className="divide-y divide-gray-200">
                        {cabs.slice(0, 5).map(cab => (
                            <li key={cab.id} className="py-2 flex justify-between">
                                <span>{cab.vehicleNumber}</span>
                                <span className="text-green-600 text-sm">Available</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
