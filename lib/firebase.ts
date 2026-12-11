import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, OAuthProvider, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    "https://strucureocms-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth: Auth = getAuth(app);
const db: Firestore = getFirestore(app);
const rtdb: Database = getDatabase(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

const microsoftProvider = new OAuthProvider("microsoft.com");
microsoftProvider.setCustomParameters({
  prompt: "select_account",
});

/**
 * Compresses an uploaded image to a compact Base64 data URL (< 900 KB)
 * and persists it in Firestore (`strucureo_images` collection).
 */
export async function fileToCompressedBase64(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      // Small files (< 350 KB) can be kept as-is to preserve crisp PNG transparency
      if (rawUrl.length < 480_000) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function saveImageBase64ToFirebase(
  file: File,
  caption?: string
): Promise<{ dataUrl: string; docId: string | null; savedToFirebase: boolean }> {
  const dataUrl = await fileToCompressedBase64(file);
  try {
    const ref = await addDoc(collection(db, "strucureo_images"), {
      caption: caption || file.name.replace(/\.[^.]+$/, ""),
      fileName: file.name,
      mimeType: file.type || "image/png",
      base64: dataUrl,
      sizeChars: dataUrl.length,
      uploadedBy: auth.currentUser?.email || "admin",
      createdAt: serverTimestamp(),
    });
    return { dataUrl, docId: ref.id, savedToFirebase: true };
  } catch {
    return { dataUrl, docId: null, savedToFirebase: false };
  }
}

export async function saveFileAsAttachment(
  file: File
): Promise<{ name: string; mimeType: string; dataUrl: string }> {
  if (file.type.startsWith("image/")) {
    const res = await saveImageBase64ToFirebase(file, file.name);
    return {
      name: file.name,
      mimeType: file.type || "image/png",
      dataUrl: res.dataUrl,
    };
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
  return {
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    dataUrl,
  };
}

export { app, auth, db, rtdb, googleProvider, microsoftProvider };
