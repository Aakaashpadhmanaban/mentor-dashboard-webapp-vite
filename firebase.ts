import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB6QfMdNbutd6Wbc6w8mccRYBfdP-WfxCg",
  authDomain: "shreeji-dashboard-1b808.firebaseapp.com",
  projectId: "shreeji-dashboard-1b808",
  storageBucket: "shreeji-dashboard-1b808.firebasestorage.app",
  messagingSenderId: "432125045484",
  appId: "1:432125045484:web:ef4da0ffa9fdeff80413c9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

// Connect to Firestore emulator in development if needed
// Uncomment the following lines if you want to use the Firestore emulator
// if (process.env.NODE_ENV === 'development') {
//   connectFirestoreEmulator(db, 'localhost', 8080);
// }

export { db };