import { createContext, useEffect, useReducer } from "react";
import { getItem, clearItem } from "../utils/localStore";
import { useQuery } from '@apollo/client';
import { GET_LOGGED_IN_USER } from "../graphql/queries/userQueries";

const AUTH_SESSION_KEY = "auth_session";

const readStoredSession = () => {
    if (!getItem("auth_token")) {
        return null;
    }
    try {
        const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

const persistSession = (sessionUser) => {
    if (sessionUser?.user) {
        sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionUser));
    } else {
        sessionStorage.removeItem(AUTH_SESSION_KEY);
    }
};

export const AuthContext = createContext();

export const authReducer = (prevState, action) => {
    let nextState = prevState;
    switch (action.type) {
        case "LOGIN":
            nextState = { user: action.payload };
            break;
        case "LOGOUT":
            nextState = { user: null };
            break;
        case "UPDATEROLE":
            nextState = {
                user: {
                    ...(prevState.user || {}),
                    currentRole: action.payload,
                },
            };
            break;
        case "HYDRATEUSER":
            nextState = {
                user: {
                    ...(prevState.user || {}),
                    user: action.payload,
                },
            };
            break;
        default:
            return prevState;
    }
    persistSession(nextState.user);
    return nextState;
};

export const AuthContextProvider = ({children}) => {
    const authToken = getItem("auth_token");
    const hasToken = Boolean(authToken);
    const [state, dispatch] = useReducer(authReducer, {
        user: readStoredSession(),
        token: authToken,
    });
    const { data, loading, error } = useQuery(GET_LOGGED_IN_USER, {
        skip: !hasToken,
        fetchPolicy: 'cache-first',
    });

    useEffect(() => {
        if (!hasToken) {
            sessionStorage.removeItem(AUTH_SESSION_KEY);
            return;
        }
        if (error) {
            clearItem("auth_token");
            sessionStorage.removeItem(AUTH_SESSION_KEY);
            dispatch({ type: "LOGOUT" });
            return;
        }
        if (!loading && data?.getMe?.userId) {
            dispatch({ type: "HYDRATEUSER", payload: data.getMe });
        }
    }, [data, loading, error, hasToken]);

    const authLoading = hasToken && loading && !state.user?.user;

    return (
        <AuthContext.Provider value={{ ...state, dispatch, authLoading, authError: error }}>
            {children}
        </AuthContext.Provider>
    )
}