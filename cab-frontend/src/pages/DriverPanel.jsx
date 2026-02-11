import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const DriverPanel = () => {
    const { user } = useAuth();
    const [cab, setCab] = useState(null);
    const [available, setAvailable] = useState(false);
    const [location, setLocation] = useState({ lat: 12.9716, lng: 77.5946 });
    const [isRegistering, setIsRegistering] = useState(false);
    const [cabData, setCabData] = useState({
        vehicleNumber: '',
        vehicleModel: '',
        cabType: 'SEDAN'
    });

    // Ride state
    const [pendingRides, setPendingRides] = useState([]);
    const [activeRide, setActiveRide] = useState(null);
    const [rideHistory, setRideHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [cancelledNotification, setCancelledNotification] = useState(false);

    // Fetch cab details
    useEffect(() => {
        const fetchCab = async () => {
            try {
                const { data } = await api.get(`/cabs/driver/${user.id}`);
                setCab(data);
                setAvailable(data.available);
            } catch (error) {
                console.error("No cab found for this driver");
            }
        };
        if (user?.id) fetchCab();
    }, [user?.id]);

    // Poll pending rides when driver is ONLINE
    useEffect(() => {
        if (!cab || !available) {
            setPendingRides([]);
            return;
        }

        const fetchPending = async () => {
            try {
                const { data } = await api.get('/rides/pending');
                setPendingRides(data);
            } catch (error) {
                console.error("Failed to fetch pending rides");
            }
        };

        fetchPending();
        const interval = setInterval(fetchPending, 5000);
        return () => clearInterval(interval);
    }, [cab, available]);

    // Check for active ride on mount
    useEffect(() => {
        if (!user?.id) return;
        const fetchActiveRide = async () => {
            try {
                const { data } = await api.get(`/rides/driver/${user.id}`);
                const active = data.find(r =>
                    r.status !== 'COMPLETED' && r.status !== 'CANCELLED' && r.status !== 'REQUESTED'
                );
                if (active) setActiveRide(active);
            } catch (error) {
                console.error("Failed to fetch driver rides");
            }
        };
        fetchActiveRide();
    }, [user?.id]);

    // Poll active ride status to detect cancellation
    useEffect(() => {
        if (!activeRide) return;
        if (activeRide.status === 'COMPLETED' || activeRide.status === 'CANCELLED') return;

        const interval = setInterval(async () => {
            try {
                const { data } = await api.get(`/rides/${activeRide.id}`);
                if (data.status === 'CANCELLED') {
                    setActiveRide(null);
                    setAvailable(true);
                    setCancelledNotification(true);
                    clearInterval(interval);
                } else {
                    setActiveRide(data);
                }
            } catch (error) {
                console.error("Failed to poll ride status");
            }
        }, 5000);

        return () => clearInterval(interval);
    }, [activeRide?.id, activeRide?.status]);

    const toggleAvailability = async () => {
        if (!cab) return;
        try {
            const { data } = await api.put(`/cabs/${cab.id}/status?available=${!available}`);
            setAvailable(data.available);
        } catch (error) {
            console.error("Failed to update status");
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const { data } = await api.post('/cabs/register', {
                driverId: user.id,
                ...cabData,
                latitude: location.lat,
                longitude: location.lng
            });
            setCab(data);
            setIsRegistering(false);
            setAvailable(data.available);
        } catch (error) {
            console.error("Registration failed", error);
            alert("Failed to register cab. Please try again.");
        }
    };

    const acceptRide = async (rideId) => {
        try {
            const { data } = await api.put(`/rides/${rideId}/accept?driverId=${user.id}&cabId=${cab.id}`);
            setActiveRide(data);
            setPendingRides([]);
            setAvailable(false);
        } catch (error) {
            console.error("Failed to accept ride", error);
            alert("Failed to accept ride. It may have been taken by another driver.");
        }
    };

    const updateRideStatus = async (nextStatus) => {
        if (!activeRide) return;
        try {
            const { data } = await api.put(`/rides/${activeRide.id}/status?status=${nextStatus}`);
            setActiveRide(data);

            if (nextStatus === 'COMPLETED') {
                // Generate bill
                try {
                    await api.post('/billing/calculate', {
                        rideId: activeRide.id,
                        customerId: activeRide.customerId,
                        driverId: user.id,
                        distance: activeRide.distance,
                        duration: 0
                    });
                } catch (e) {
                    console.error("Billing failed", e);
                }
                setActiveRide(null);
                setAvailable(true);
                // Re-enable cab availability
                await api.put(`/cabs/${cab.id}/status?available=true`);
            }
        } catch (error) {
            console.error("Failed to update ride status", error);
        }
    };

    const fetchHistory = async () => {
        try {
            const { data } = await api.get(`/rides/driver/${user.id}`);
            setRideHistory(data.filter(r => r.status === 'COMPLETED'));
            setShowHistory(true);
        } catch (error) {
            console.error("Failed to fetch history");
        }
    };

    const statusFlow = {
        ACCEPTED: { next: 'DRIVER_EN_ROUTE', label: 'Start Driving to Pickup', color: 'bg-indigo-600 hover:bg-indigo-700' },
        DRIVER_EN_ROUTE: { next: 'ARRIVED', label: 'Arrived at Pickup', color: 'bg-purple-600 hover:bg-purple-700' },
        ARRIVED: { next: 'ON_TRIP', label: 'Start Trip', color: 'bg-green-600 hover:bg-green-700' },
        ON_TRIP: { next: 'COMPLETED', label: 'Complete Ride', color: 'bg-gray-700 hover:bg-gray-800' },
    };

    const statusColors = {
        REQUESTED: 'bg-yellow-100 text-yellow-800',
        ACCEPTED: 'bg-blue-100 text-blue-800',
        DRIVER_EN_ROUTE: 'bg-indigo-100 text-indigo-800',
        ARRIVED: 'bg-purple-100 text-purple-800',
        ON_TRIP: 'bg-green-100 text-green-800',
        COMPLETED: 'bg-gray-100 text-gray-800',
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h1 className="text-2xl font-bold mb-6">Driver Panel</h1>

            {/* Cancellation Notification */}
            {cancelledNotification && (
                <div className="mb-6 p-4 bg-red-50 rounded-lg border border-red-200 relative">
                    <button
                        onClick={() => setCancelledNotification(false)}
                        className="absolute top-2 right-3 text-red-400 hover:text-red-600 text-lg"
                    >
                        ×
                    </button>
                    <h3 className="font-semibold text-red-800 mb-1">⚠️ Ride Cancelled by Customer</h3>
                    <p className="text-sm text-gray-600">The customer has cancelled the ride. You are now free to accept other rides.</p>
                </div>
            )}

            {cab ? (
                <div className="space-y-6">
                    {/* Cab Status Card */}
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h2 className="text-xl font-semibold">{cab.vehicleModel} - {cab.vehicleNumber}</h2>
                                <p className="text-gray-600">{cab.cabType}</p>
                            </div>
                            <button
                                onClick={toggleAvailability}
                                disabled={!!activeRide}
                                className={`px-6 py-2 rounded-full font-bold text-white transition ${activeRide
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : available ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                                    }`}
                            >
                                {activeRide ? 'ON RIDE' : available ? 'ONLINE' : 'OFFLINE'}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gray-50 p-4 rounded-md">
                                <h3 className="font-semibold mb-2">Current Location</h3>
                                <p className="text-sm">Lat: {location.lat.toFixed(4)}</p>
                                <p className="text-sm">Lng: {location.lng.toFixed(4)}</p>
                                <button
                                    className="mt-2 text-blue-600 text-sm hover:underline"
                                    onClick={() => {
                                        if (navigator.geolocation) {
                                            navigator.geolocation.getCurrentPosition(async (pos) => {
                                                const lat = pos.coords.latitude;
                                                const lng = pos.coords.longitude;
                                                setLocation({ lat, lng });
                                                await api.put(`/cabs/${cab.id}/location`, { latitude: lat, longitude: lng });
                                                alert("Location updated!");
                                            });
                                        }
                                    }}
                                >
                                    📍 Update to My GPS
                                </button>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-md">
                                <h3 className="font-semibold mb-2">Stats</h3>
                                <p className="text-sm">Status: <span className="font-bold">{activeRide ? 'On Ride' : available ? 'Online' : 'Offline'}</span></p>
                                <button
                                    onClick={fetchHistory}
                                    className="mt-2 text-blue-600 text-sm hover:underline"
                                >
                                    📋 View Ride History
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Active Ride Panel */}
                    {activeRide && (
                        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
                            <h3 className="text-lg font-bold mb-4">🚗 Active Ride #{activeRide.id}</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div>
                                    <p className="text-sm text-gray-500">Pickup</p>
                                    <p className="text-sm font-medium">{activeRide.pickupAddress || `${activeRide.pickupLat}, ${activeRide.pickupLng}`}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Drop</p>
                                    <p className="text-sm font-medium">{activeRide.dropAddress || `${activeRide.dropLat}, ${activeRide.dropLng}`}</p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-4 mb-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[activeRide.status] || 'bg-gray-100'}`}>
                                    {activeRide.status?.replace(/_/g, ' ')}
                                </span>
                                <span className="text-sm text-gray-600">{activeRide.distance} km · ₹{activeRide.fare}</span>
                            </div>

                            {statusFlow[activeRide.status] && (
                                <button
                                    onClick={() => updateRideStatus(statusFlow[activeRide.status].next)}
                                    className={`w-full text-white py-3 rounded-md font-bold transition ${statusFlow[activeRide.status].color}`}
                                >
                                    {statusFlow[activeRide.status].label}
                                </button>
                            )}
                        </div>
                    )}

                    {/* Pending Rides */}
                    {!activeRide && available && (
                        <div className="bg-white p-6 rounded-lg shadow-md">
                            <h3 className="text-lg font-bold mb-4">
                                📋 Available Ride Requests
                                <span className="text-sm font-normal text-gray-500 ml-2">
                                    (auto-refreshes every 5s)
                                </span>
                            </h3>

                            {pendingRides.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-gray-400 text-lg">🔍</p>
                                    <p className="text-gray-500 italic">No ride requests at the moment</p>
                                    <p className="text-gray-400 text-sm">Stay online — requests will appear here</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {pendingRides.map(ride => (
                                        <div key={ride.id} className="p-4 border rounded-lg hover:bg-blue-50 transition">
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium">
                                                        📍 {ride.pickupAddress
                                                            ? ride.pickupAddress.substring(0, 50) + (ride.pickupAddress.length > 50 ? '...' : '')
                                                            : `${ride.pickupLat?.toFixed(4)}, ${ride.pickupLng?.toFixed(4)}`}
                                                    </p>
                                                    <p className="text-sm text-gray-500 mt-1">
                                                        → {ride.dropAddress
                                                            ? ride.dropAddress.substring(0, 50) + (ride.dropAddress.length > 50 ? '...' : '')
                                                            : `${ride.dropLat?.toFixed(4)}, ${ride.dropLng?.toFixed(4)}`}
                                                    </p>
                                                    <div className="flex items-center space-x-3 mt-2">
                                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                                            {ride.distance} km
                                                        </span>
                                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">
                                                            ₹{ride.fare}
                                                        </span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => acceptRide(ride.id)}
                                                    className="ml-4 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 font-bold text-sm"
                                                >
                                                    Accept
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Offline message */}
                    {!activeRide && !available && (
                        <div className="bg-white p-6 rounded-lg shadow-md text-center">
                            <p className="text-gray-500">You are currently <span className="font-bold text-red-500">OFFLINE</span></p>
                            <p className="text-gray-400 text-sm mt-1">Go online to start receiving ride requests</p>
                        </div>
                    )}

                    {/* Ride History */}
                    {showHistory && (
                        <div className="bg-white p-6 rounded-lg shadow-md">
                            <h3 className="text-lg font-bold mb-4">📋 Ride History</h3>
                            {rideHistory.length === 0 ? (
                                <p className="text-gray-500 italic">No completed rides yet</p>
                            ) : (
                                <div className="space-y-2">
                                    {rideHistory.slice(-10).reverse().map(ride => (
                                        <div key={ride.id} className="p-3 bg-gray-50 rounded-md flex justify-between items-center">
                                            <div>
                                                <p className="text-sm font-medium">Ride #{ride.id}</p>
                                                <p className="text-xs text-gray-500">{ride.distance} km</p>
                                            </div>
                                            <span className="font-bold text-green-600">₹{ride.fare}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-white p-6 rounded-lg shadow-md text-center">
                    {!isRegistering ? (
                        <>
                            <p className="text-gray-800 mb-4">You haven't registered a cab yet.</p>
                            <button
                                onClick={() => setIsRegistering(true)}
                                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
                            >
                                Register Cab
                            </button>
                        </>
                    ) : (
                        <form onSubmit={handleRegister} className="max-w-md mx-auto text-left space-y-4">
                            <h2 className="text-xl font-bold mb-4">Register Your Cab</h2>
                            <div>
                                <label className="block text-gray-700">Vehicle Number</label>
                                <input
                                    type="text"
                                    value={cabData.vehicleNumber}
                                    onChange={(e) => setCabData({ ...cabData, vehicleNumber: e.target.value })}
                                    className="w-full mt-1 p-2 border rounded-md"
                                    placeholder="e.g. KA-05-AB-1234"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700">Vehicle Model</label>
                                <input
                                    type="text"
                                    value={cabData.vehicleModel}
                                    onChange={(e) => setCabData({ ...cabData, vehicleModel: e.target.value })}
                                    className="w-full mt-1 p-2 border rounded-md"
                                    placeholder="e.g. Swift Dzire"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700">Cab Type</label>
                                <select
                                    value={cabData.cabType}
                                    onChange={(e) => setCabData({ ...cabData, cabType: e.target.value })}
                                    className="w-full mt-1 p-2 border rounded-md"
                                >
                                    <option value="SEDAN">Sedan</option>
                                    <option value="SUV">SUV</option>
                                    <option value="HATCHBACK">Hatchback</option>
                                </select>
                            </div>
                            <div className="flex space-x-4">
                                <button
                                    type="submit"
                                    className="flex-1 bg-green-600 text-white py-2 rounded-md hover:bg-green-700"
                                >
                                    Submit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsRegistering(false)}
                                    className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-md hover:bg-gray-400"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
};

export default DriverPanel;
