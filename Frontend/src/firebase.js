// src/firebase.js

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBhofYaLIrQaxRG9sLiK2sV5eXib9I9IEo",
  authDomain: "ridebridge-v2.firebaseapp.com",
  projectId: "ridebridge-v2",
  storageBucket: "ridebridge-v2.firebasestorage.app",
  messagingSenderId: "622156381011",
  appId: "1:622156381011:web:3ff13868a55fd3867cffa6",
  measurementId: "G-9Q2SY1NG5J",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services you need
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
export { app };
