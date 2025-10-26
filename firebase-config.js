import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBPxI_-5oyVIECblHtfEBlc6EfKvS1C5JE",
  authDomain: "safe-locker-f0df1.firebaseapp.com",
  projectId: "safe-locker-f0df1",
  storageBucket: "safe-locker-f0df1.firebasestorage.app",
  messagingSenderId: "338082864321",
  appId: "1:338082864321:web:95d9bf7faff05e48194840",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

window.firebaseAuth = auth;
window.firebaseDb = db;
window.firebaseStorage = storage;
