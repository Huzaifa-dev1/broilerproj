// src/firebase/firebase.js

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCKNUDH0KAyLXqWUUHkL1GJpnjT_uJ5Dtw",
  authDomain: "finalproject-67afe.firebaseapp.com",
  projectId: "finalproject-67afe",
  storageBucket: "finalproject-67afe.firebasestorage.app",
  messagingSenderId: "1068315420860",
  appId: "1:1068315420860:web:7d6b4f0e08eb00a6ecc8b9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// ✅ ADD THESE (IMPORTANT)
export const auth = getAuth(app);
export const db = getFirestore(app);