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

export async function getNextAction() {
    const response = await API.get("/brain/next-action");
    return response.data;
}

export async function getTargetCompanies() {
    const response = await API.get("/brain/target-companies");
    return response.data;
}

export async function updateTargetCompanies(targetCompanies) {
    const response = await API.put("/brain/target-companies", {
        targetCompanies,
    });

    return response.data;
}

export async function recordBrainInteraction({
    event,
    recommendationId,
    recommendation,
}) {
    const response = await API.post("/brain/interactions", {
        event,
        recommendationId,
        recommendation,
    });

    return response.data;
}