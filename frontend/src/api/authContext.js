/**
 * authContext.js - WHO IS LOGGED IN (shared by AuthGate and every screen)
 *
 * useAuth() -> { user: { id, username, name, role }, logout }. Kept in its own file so any file can import it
 * without importing the login screen.
 */
import { createContext, useContext } from 'react';

export const AuthCtx = createContext({ user: null, logout: () => {}, setUser: () => {} });
export const useAuth = () => useContext(AuthCtx);
