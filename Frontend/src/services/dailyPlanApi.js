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

export const getDailyPlan = async (date) => {
    const response = await API.get("/daily-plan", {
        params: date ? { date } : {},
    });

    return response.data;
};

export const completeDailyPlanTask = async (
    taskId,
    quality,
    date
) => {
    const response = await API.patch(
        `/daily-plan/tasks/${taskId}/complete`,
        quality === undefined ? {} : { quality },
        {
            params: date ? { date } : {},
        }
    );

    return response.data;
};

export const getDailyPlanActivity = async (
    startDate,
    endDate
) => {
    const response = await API.get("/daily-plan/activity", {
        params: { startDate, endDate },
    });

    return response.data;
};