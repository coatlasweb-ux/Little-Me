// LittleMe Firebase configuration. These values identify your Firebase web app.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCiWpa3O3uD_Qk9bnvp64bKCVmMsNBeauk4",
  authDomain: "little-me-d63f5.firebaseapp.com",
  projectId: "little-me-d63f5",
  storageBucket: "little-me-d63f5.firebasestorage.app",
  messagingSenderId: "40504319772",
  appId: "1:40504319772:web:64b0e30cb74d9672e024d9"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
export const db = getFirestore(app);
export const OWNER_EMAIL = "jadedivinagracia33@gmail.com";
