import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  isAuthReady: boolean;
  isAdmin: boolean;
  isBootstrappedOwner: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedOwner, setIsBootstrappedOwner] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setIsBootstrappedOwner(false);
        setIsAuthReady(true);
        return;
      }

      const emailLower = (firebaseUser.email || '').toLowerCase();
      const verified = firebaseUser.emailVerified;
      const isOwner = verified && emailLower === BOOTSTRAPPED_ADMIN_EMAIL;
      setIsBootstrappedOwner(isOwner);

      if (isOwner) {
        setIsAdmin(true);
        // Ensure admin and user profile records exist in Firestore
        try {
          const adminRef = doc(db, 'admins', firebaseUser.uid);
          const adminSnap = await getDoc(adminRef);
          if (!adminSnap.exists()) {
            await setDoc(adminRef, {
              uid: firebaseUser.uid,
              email: emailLower,
              createdAt: serverTimestamp(),
            });
          }
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              email: emailLower,
              role: 'ADMIN',
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-fatal if rules or offline temporarily prevent bootstrap write
        }
        setIsAuthReady(true);
        return;
      }

      if (!verified) {
        setIsAdmin(false);
        setIsAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `admins/${firebaseUser.uid}`);
        setIsAdmin(false);
      } finally {
        setIsAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => setAuthError(null);

  const mapFirebaseAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email atau kata sandi tidak sesuai.';
      case 'auth/invalid-email':
        return 'Format alamat email tidak valid.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat.';
      case 'auth/operation-not-allowed':
        return 'Metode login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method). Anda dapat mengaktifkannya atau masuk menggunakan Google.';
      case 'auth/popup-closed-by-user':
        return 'Jendela login Google ditutup sebelum selesai.';
      case 'auth/popup-blocked':
        return 'Popup diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
      default:
        return err instanceof Error ? err.message : 'Gagal melakukan autentikasi.';
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Email dan kata sandi wajib diisi.');
      return false;
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setAuthError('Email akun belum terverifikasi. Verifikasi email terlebih dahulu di Firebase Auth.');
        return false;
      }
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthReady,
        isAdmin,
        isBootstrappedOwner,
        authError,
        clearAuthError,
        signInWithEmail,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
