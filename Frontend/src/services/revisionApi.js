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

export const revisionProblem = async (
    problemId,
    quality,
    idempotencyKey
) => {
    const response = await API.post(
        `/revisions/${problemId}/review`,
        { quality },
        {
            headers: {
                "Idempotency-Key": idempotencyKey,
            },
        }
    );

    return response;
};
