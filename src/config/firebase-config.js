// The Firebase project's connection details (Project settings → Your apps → Web app).
// These are not secrets: anyone who opens the app can see them. The data is protected by firestore.rules.
// The project "my-internal-chat" is shared with חיברתי (its "מרחוק" tab). Vitrina only uses collections that
// start with "vitrina_", and the rules keep each app's data closed to the other.
export const firebaseConfig = {
  apiKey: 'AIzaSyANhbOaf5zU8dcwugoTy8s6mvEw4IdrN8Y',
  authDomain: 'my-internal-chat.firebaseapp.com',
  projectId: 'my-internal-chat'
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
