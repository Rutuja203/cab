import { useState, useEffect, useRef } from 'react';
import MapComponent from '../components/MapComponent';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const { user } = useAuth();
    const [currentLocation, setCurrentLocation] = useState({ lat: 12.9716, lng: 77.5946 });

    // Location search state
    const [pickupQuery, setPickupQuery] = useState('');
    const [dropQuery, setDropQuery] = useState('');
    const [pickupCoords, setPickupCoords] = useState(null);
    const [dropCoords, setDropCoords] = useState(null);
    const [pickupSuggestions, setPickupSuggestions] = useState([]);
    const [dropSuggestions, setDropSuggestions] = useState([]);
    const [showPickupSuggestions, setShowPickupSuggestions] = useState(false);
    const [showDropSuggestions, setShowDropSuggestions] = useState(false);

    // Ride state
    const [cabs, setCabs] = useState([]);
    const [activeRide, setActiveRide] = useState(null);
    const [bill, setBill] = useState(null);
    const [estimatedFare, setEstimatedFare] = useState(null);
    const [myRides, setMyRides] = useState([]);
    const [showHistory, setShowHistory] = useState(false);

    const pickupDebounceRef = useRef(null);
    const dropDebounceRef = useRef(null);

    // Get user location on mount
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                setCurrentLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
            });
        }
    }, []);

    // Fetch nearby cabs
    useEffect(() => {
        const fetchCabs = async () => {
            try {
                const { data } = await api.get(`/cabs/nearby?lat=${currentLocation.lat}&lng=${currentLocation.lng}`);
                setCabs(data);
            } catch (error) {
                console.error("Failed to fetch cabs", error);
            }
        };
        fetchCabs();
        const interval = setInterval(fetchCabs, 10000);
        return () => clearInterval(interval);
    }, [currentLocation]);

    // Poll active ride status
    useEffect(() => {
        if (!activeRide) return;
        if (activeRide.status === 'COMPLETED' || activeRide.status === 'CANCELLED') return;

        const interval = setInterval(async () => {
            try {
                const { data } = await api.get(`/rides/${activeRide.id}`);
                setActiveRide(data);

                if (data.status === 'COMPLETED') {
                    try {
                        const billRes = await api.get(`/billing/${data.id}`);
                        setBill(billRes.data);
                    } catch (e) {
                        console.error("Bill not ready yet");
                    }
                    clearInterval(interval);
                }
            } catch (error) {
                console.error("Failed to poll ride status");
            }
        }, 5000);

        return () => clearInterval(interval);
    }, [activeRide?.id, activeRide?.status]);

    // Nominatim geocode search
    const searchLocation = async (query, setSuggestions) => {
        if (query.length < 3) {
            setSuggestions([]);
            return;
        }
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=in`
            );
            const data = await res.json();
            setSuggestions(data);
        } catch (error) {
            console.error("Geocoding failed", error);
        }
    };

    const handlePickupSearch = (value) => {
        setPickupQuery(value);
        setPickupCoords(null);
        setEstimatedFare(null);
        if (pickupDebounceRef.current) clearTimeout(pickupDebounceRef.current);
        pickupDebounceRef.current = setTimeout(() => {
            searchLocation(value, setPickupSuggestions);
            setShowPickupSuggestions(true);
        }, 500);
    };

    const handleDropSearch = (value) => {
        setDropQuery(value);
        setDropCoords(null);
        setEstimatedFare(null);
        if (dropDebounceRef.current) clearTimeout(dropDebounceRef.current);
        dropDebounceRef.current = setTimeout(() => {
            searchLocation(value, setDropSuggestions);
            setShowDropSuggestions(true);
        }, 500);
    };

    const selectPickup = (place) => {
        const coords = { lat: parseFloat(place.lat), lng: parseFloat(place.lon) };
        setPickupCoords(coords);
        setPickupQuery(place.display_name);
        setShowPickupSuggestions(false);
        if (dropCoords) calculateEstimate(coords, dropCoords);
    };

    const selectDrop = (place) => {
        const coords = { lat: parseFloat(place.lat), lng: parseFloat(place.lon) };
        setDropCoords(coords);
        setDropQuery(place.display_name);
        setShowDropSuggestions(false);
        if (pickupCoords) calculateEstimate(pickupCoords, coords);
    };

    const calculateEstimate = (pickup, drop) => {
        const R = 6371;
        const dLat = (drop.lat - pickup.lat) * Math.PI / 180;
        const dLng = (drop.lng - pickup.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2
            + Math.cos(pickup.lat * Math.PI / 180) * Math.cos(drop.lat * Math.PI / 180)
            * Math.sin(dLng / 2) ** 2;
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        const fare = 50 + distance * 12;
        setEstimatedFare({ distance: distance.toFixed(2), fare: fare.toFixed(2) });
    };

    const handleBookRide = async (e) => {
        e.preventDefault();
        if (!pickupCoords || !dropCoords) {
            alert('Please select both pickup and drop locations from the suggestions');
            return;
        }
        try {
            const { data } = await api.post('/rides/book', {
                customerId: user.id,
                pickupLat: pickupCoords.lat,
                pickupLng: pickupCoords.lng,
                dropLat: dropCoords.lat,
                dropLng: dropCoords.lng,
                pickupAddress: pickupQuery,
                dropAddress: dropQuery,
            });
            setActiveRide(data);
            setBill(null);
        } catch (error) {
            alert('Booking failed. Please try again.');
        }
    };

    const cancelRide = async () => {
        if (!activeRide) return;
        if (!confirm('Are you sure you want to cancel this ride?')) return;
        try {
            await api.put(`/rides/${activeRide.id}/status?status=CANCELLED`);
            setActiveRide({ ...activeRide, status: 'CANCELLED' });
        } catch (error) {
            alert('Failed to cancel ride. Please try again.');
        }
    };

    const fetchMyRides = async () => {
        try {
            const { data } = await api.get(`/rides/user/${user.id}`);
            setMyRides(data);
            setShowHistory(true);
        } catch (error) {
            console.error("Failed to fetch ride history");
        }
    };

    // Map markers
    const markers = cabs.map(cab => ({
        lat: cab.latitude,
        lng: cab.longitude,
        popup: `${cab.cabType} - ${cab.vehicleNumber}`
    }));
    markers.push({ lat: currentLocation.lat, lng: currentLocation.lng, popup: 'You are here' });
    if (pickupCoords) markers.push({ lat: pickupCoords.lat, lng: pickupCoords.lng, popup: '📍 Pickup' });
    if (dropCoords) markers.push({ lat: dropCoords.lat, lng: dropCoords.lng, popup: '📍 Drop' });

    const statusColors = {
        REQUESTED: 'bg-yellow-100 text-yellow-800',
        ACCEPTED: 'bg-blue-100 text-blue-800',
        DRIVER_EN_ROUTE: 'bg-indigo-100 text-indigo-800',
        ARRIVED: 'bg-purple-100 text-purple-800',
        ON_TRIP: 'bg-green-100 text-green-800',
        COMPLETED: 'bg-gray-100 text-gray-800',
        CANCELLED: 'bg-red-100 text-red-800',
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-100px)]">
            <div className="bg-white p-6 rounded-lg shadow-md md:col-span-1 overflow-y-auto max-h-[calc(100vh-120px)]">
                <h2 className="text-xl font-bold mb-4">Book a Ride</h2>

                {/* Active Ride Status */}
                {activeRide && activeRide.status !== 'COMPLETED' && activeRide.status !== 'CANCELLED' && (
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">🚗 Active Ride</h3>
                        <p className="text-sm mb-1">Ride #{activeRide.id}</p>
                        <p className="text-sm mb-1">📍 {activeRide.pickupAddress?.substring(0, 40)}...</p>
                        <p className="text-sm mb-1">📍 {activeRide.dropAddress?.substring(0, 40)}...</p>
                        <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${statusColors[activeRide.status] || 'bg-gray-100'}`}>
                            {activeRide.status?.replace(/_/g, ' ')}
                        </span>
                        <p className="text-sm mt-2 text-gray-600">
                            {activeRide.distance} km · ₹{activeRide.fare}
                        </p>
                        {(activeRide.status === 'REQUESTED' || activeRide.status === 'ACCEPTED') && (
                            <button
                                onClick={cancelRide}
                                className="mt-3 w-full bg-red-500 text-white py-2 rounded-md hover:bg-red-600 transition font-semibold text-sm"
                            >
                                ✕ Cancel Ride
                            </button>
                        )}
                    </div>
                )}

                {/* Cancelled Ride */}
                {activeRide && activeRide.status === 'CANCELLED' && (
                    <div className="mb-6 p-4 bg-red-50 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-2">❌ Ride Cancelled</h3>
                        <p className="text-sm text-gray-600">Your ride request has been cancelled successfully.</p>
                        <button
                            onClick={() => { setActiveRide(null); setPickupQuery(''); setDropQuery(''); setPickupCoords(null); setDropCoords(null); setEstimatedFare(null); }}
                            className="mt-3 w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition font-semibold text-sm"
                        >
                            Book Another Ride
                        </button>
                    </div>
                )}

                {/* Completed Ride + Bill */}
                {activeRide && activeRide.status === 'COMPLETED' && (
                    <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">✅ Ride Completed!</h3>
                        <p className="text-sm">{activeRide.distance} km · ₹{activeRide.fare}</p>
                        {bill && (
                            <div className="mt-3 pt-3 border-t border-green-200">
                                <p className="font-semibold text-sm">Fare Breakdown:</p>
                                <p className="text-xs">Base Fare: ₹{bill.baseFare}</p>
                                <p className="text-xs">Distance ({activeRide.distance} km): ₹{bill.distanceCharge}</p>
                                <p className="text-xs font-bold">Total: ₹{bill.totalAmount}</p>
                            </div>
                        )}
                        <button
                            onClick={() => { setActiveRide(null); setBill(null); }}
                            className="mt-3 text-sm text-blue-600 hover:underline"
                        >
                            Book Another Ride
                        </button>
                    </div>
                )}

                {/* Booking Form */}
                {(!activeRide || activeRide.status === 'COMPLETED' || activeRide.status === 'CANCELLED') && !activeRide?.status?.includes('COMPLETED') && (
                    <form onSubmit={handleBookRide} className="space-y-4">
                        {/* Pickup Location */}
                        <div className="relative">
                            <label className="block text-gray-700 font-medium">Pickup Location</label>
                            <input
                                type="text"
                                value={pickupQuery}
                                onChange={(e) => handlePickupSearch(e.target.value)}
                                onFocus={() => pickupSuggestions.length > 0 && setShowPickupSuggestions(true)}
                                className={`w-full mt-1 p-2 border rounded-md ${pickupCoords ? 'border-green-500 bg-green-50' : ''}`}
                                placeholder="Search pickup address..."
                                required
                            />
                            {pickupCoords && <span className="absolute right-3 top-9 text-green-500">✓</span>}
                            {showPickupSuggestions && pickupSuggestions.length > 0 && (
                                <ul className="absolute z-50 w-full bg-white border rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                                    {pickupSuggestions.map((place, i) => (
                                        <li
                                            key={i}
                                            onClick={() => selectPickup(place)}
                                            className="p-2 hover:bg-blue-50 cursor-pointer text-sm border-b"
                                        >
                                            {place.display_name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Drop Location */}
                        <div className="relative">
                            <label className="block text-gray-700 font-medium">Drop Location</label>
                            <input
                                type="text"
                                value={dropQuery}
                                onChange={(e) => handleDropSearch(e.target.value)}
                                onFocus={() => dropSuggestions.length > 0 && setShowDropSuggestions(true)}
                                className={`w-full mt-1 p-2 border rounded-md ${dropCoords ? 'border-green-500 bg-green-50' : ''}`}
                                placeholder="Search drop address..."
                                required
                            />
                            {dropCoords && <span className="absolute right-3 top-9 text-green-500">✓</span>}
                            {showDropSuggestions && dropSuggestions.length > 0 && (
                                <ul className="absolute z-50 w-full bg-white border rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                                    {dropSuggestions.map((place, i) => (
                                        <li
                                            key={i}
                                            onClick={() => selectDrop(place)}
                                            className="p-2 hover:bg-blue-50 cursor-pointer text-sm border-b"
                                        >
                                            {place.display_name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Fare Estimate */}
                        {estimatedFare && (
                            <div className="p-3 bg-yellow-50 rounded-md border border-yellow-200">
                                <p className="text-sm font-semibold text-yellow-800">Estimated Fare</p>
                                <p className="text-lg font-bold text-gray-800">₹{estimatedFare.fare}</p>
                                <p className="text-xs text-gray-500">Distance: {estimatedFare.distance} km · Base: ₹50 + ₹12/km</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={!pickupCoords || !dropCoords}
                            className={`w-full py-2 rounded-md transition font-semibold ${pickupCoords && dropCoords
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                        >
                            {pickupCoords && dropCoords ? `Book Ride · ₹${estimatedFare?.fare || '...'}` : 'Select Both Locations'}
                        </button>
                    </form>
                )}

                {/* Ride History */}
                <div className="mt-6 pt-4 border-t">
                    <button
                        onClick={fetchMyRides}
                        className="text-blue-600 text-sm hover:underline"
                    >
                        {showHistory ? 'Refresh' : 'View'} My Ride History
                    </button>
                    {showHistory && myRides.length > 0 && (
                        <ul className="mt-3 space-y-2">
                            {myRides.slice(-5).reverse().map(ride => (
                                <li key={ride.id} className="p-3 bg-gray-50 rounded-md text-sm">
                                    <div className="flex justify-between">
                                        <span>Ride #{ride.id}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${statusColors[ride.status] || 'bg-gray-100'}`}>
                                            {ride.status}
                                        </span>
                                    </div>
                                    <p className="text-gray-500 text-xs mt-1">
                                        {ride.distance ? `${ride.distance} km` : ''} {ride.fare ? `· ₹${ride.fare}` : ''}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                    {showHistory && myRides.length === 0 && (
                        <p className="mt-2 text-sm text-gray-500 italic">No rides yet</p>
                    )}
                </div>
            </div>

            <div className="md:col-span-2 bg-gray-200 rounded-lg overflow-hidden h-[500px]">
                <MapComponent
                    lat={pickupCoords?.lat || currentLocation.lat}
                    lng={pickupCoords?.lng || currentLocation.lng}
                    markers={markers}
                />
            </div>
        </div>
    );
};

export default Dashboard;
