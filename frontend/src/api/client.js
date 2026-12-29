import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
    headers:{
        "Content-Type": "application/json",
    }
});

// Access token exists only in JavaScript memory.
let accessToken = null;

export const setAccessToken = (token) => {
    accessToken = token;
};

export const clearAccessToken = () => {
    accessToken = null;
};

export const getAccessToken = () => accessToken;


// Attach JWT to every API request.
api.interceptors.request.use(
    (config) => {

        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);


// Automatically refresh expired access tokens.
let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,

    async (error) => {

        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            originalRequest._retry ||
            originalRequest.url?.includes("/quizmaster/login/") ||
            originalRequest.url?.includes("/quizmaster/refresh/") ||
            originalRequest.url?.includes("/quizmaster/logout/")
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {

            // Prevent multiple simultaneous refresh requests.
            if (!refreshPromise) {

                refreshPromise = axios.post(
                    `${import.meta.env.VITE_API_URL}quizmaster/refresh/`,
                    {},
                    {
                        withCredentials: true,
                    }
                )
                .then((response) => {

                    const newToken = response.data.access;

                    setAccessToken(newToken);

                    return newToken;
                })
                .finally(() => {
                    refreshPromise = null;
                });
            }

            const newToken = await refreshPromise;

            originalRequest.headers.Authorization =
                `Bearer ${newToken}`;

            return api(originalRequest);

        } catch (refreshError) {

            clearAccessToken();

            window.dispatchEvent(
                new Event("auth:logout")
            );

            return Promise.reject(refreshError);
        }
    }
);

export const refreshAccessToken = async () => {

    if (!refreshPromise) {

        refreshPromise = axios.post(
            `${import.meta.env.VITE_API_URL}/quizmaster/refresh/`,
            {},
            {
                withCredentials: true,
            }
        )
        .then((response) => {

            const token = response.data.access;

            setAccessToken(token);

            return token;
        })
        .finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
};

export default api;

