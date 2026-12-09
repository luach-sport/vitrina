// The Firebase project's connection details (Project settings → Your apps → Web app).
// These are not secrets: anyone who opens the app can see them. The data is protected by firestore.rules.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
