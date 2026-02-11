import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8090/api', // Gateway URL
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add tokens to requests if available
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;
