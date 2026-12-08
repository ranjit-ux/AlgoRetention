
import axios from "axios";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export async function getAnalytics({
    startDate,
    endDate,
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
} = {}) {
    const response = await API.get("/analytics", {
        params: {
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
            timezone,
        },
    });

    return response.data.data;
}
