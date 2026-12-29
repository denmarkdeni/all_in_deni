import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback
} from "react";

import api, {
    setAccessToken,
    clearAccessToken,
    refreshAccessToken
} from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Login
    const login = async (username, password) => {

        const response = await api.post(
            "/quizmaster/login/",
            {
                username,
                password
            }
        );

        const { access, user } = response.data;

        setAccessToken(access);
        setUser(user);

        return user;
    };


    // Logout
    const logout = useCallback(async () => {

        try {
            await api.post("/quizmaster/logout/");
        }
        finally {
            clearAccessToken();
            setUser(null);
        }

    }, []);


    // Restore session after browser refresh.
    const restoreSession = useCallback(async () => {

        try {

            await refreshAccessToken();

            const userResponse = await api.get(
                "/quizmaster/me/"
            );

            setUser(userResponse.data.user);

        } catch (error) {

            clearAccessToken();
            setUser(null);

        } finally {

            setLoading(false);

        }

    }, []);


    useEffect(() => {

        restoreSession();

    }, [restoreSession]);


    useEffect(() => {

        const handleLogout = () => {
            clearAccessToken();
            setUser(null);
        };

        window.addEventListener(
            "auth:logout",
            handleLogout
        );

        return () => {
            window.removeEventListener(
                "auth:logout",
                handleLogout
            );
        };

    }, []);


    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout,
                isAuthenticated: !!user
            }}
        >
            {children}
        </AuthContext.Provider>
    );

};


export const useAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};