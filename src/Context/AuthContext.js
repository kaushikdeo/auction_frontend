import { createContext, useEffect, useReducer } from "react";
import { getItem } from "../utils/localStore";
import {
  readAuthSession,
  persistAuthSession,
  clearAuthCredentials,
  isAuthGraphQLError,
} from "../utils/authStorage";
import { useQuery } from '@apollo/client';
import { GET_LOGGED_IN_USER } from "../graphql/queries/userQueries";

export const AuthContext = createContext();

export const authReducer = (prevState, action) => {
    let nextState = prevState;
    switch (action.type) {
        case "LOGIN":
            nextState = { user: action.payload };
            break;
        case "LOGOUT":
            clearAuthCredentials();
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
    persistAuthSession(nextState.user);
    return nextState;
};

export const AuthContextProvider = ({children}) => {
    const authToken = getItem("auth_token");
    const hasToken = Boolean(authToken);
    const [state, dispatch] = useReducer(authReducer, {
        user: readAuthSession(),
        token: authToken,
    });
    const { data, loading, error } = useQuery(GET_LOGGED_IN_USER, {
        skip: !hasToken,
        fetchPolicy: 'network-only',
    });

    useEffect(() => {
        if (!hasToken) {
            clearAuthCredentials();
            return;
        }
        if (error) {
            if (isAuthGraphQLError(error)) {
                clearAuthCredentials();
                dispatch({ type: "LOGOUT" });
            }
            return;
        }
        if (loading || error) return;
        if (data?.getMe?.userId) {
            dispatch({ type: "HYDRATEUSER", payload: data.getMe });
            return;
        }
        if (data && !data.getMe?.userId) {
            clearAuthCredentials();
            dispatch({ type: "LOGOUT" });
        }
    }, [data, loading, error, hasToken]);

    const authLoading = hasToken && loading && !state.user?.user;

    return (
        <AuthContext.Provider value={{ ...state, dispatch, authLoading, authError: error }}>
            {children}
        </AuthContext.Provider>
    )
}