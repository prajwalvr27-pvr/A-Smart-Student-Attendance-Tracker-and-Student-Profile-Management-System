// Firebase Web App Configuration (loaded from Vite environment variables in .env)
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Ensure Firebase is only initialized once across HMR reloads
export const app =
  firebaseConfig.apiKey && firebaseConfig.projectId
    ? getApps().length > 0
      ? getApp()
      : initializeApp(firebaseConfig)
    : null;

// Firebase Authentication & Google Sign-In Provider
export const auth = app ? getAuth(app) : null;
export const googleProvider = app ? new GoogleAuthProvider() : null;
if (googleProvider) {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

// Safely initialize Analytics only in supported browser environments
export let analytics = null;
export const analyticsReady =
  app && typeof window !== 'undefined' && firebaseConfig.measurementId
    ? isAnalyticsSupported()
        .then((supported) => {
          if (supported) {
            analytics = getAnalytics(app);
          }
          return analytics;
        })
        .catch(() => null)
    : Promise.resolve(null);

export default app;
