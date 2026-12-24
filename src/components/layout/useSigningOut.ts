import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

/** Signing out from the side menu or the More page, keeping an error for the screen. */
export function useSigningOut() {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<unknown>(null);

  const signOutHere = () => {
    setSigningOut(true);
    setSignOutError(null);
    signOut()
      .catch(setSignOutError)
      .finally(() => setSigningOut(false));
  };

  return { signingOut, signOutError, signOutHere };
}
