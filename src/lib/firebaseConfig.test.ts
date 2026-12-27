import assert from 'node:assert/strict';
import test from 'node:test';
import {isFirebaseConfigComplete, resolveFirebaseConfig} from './firebaseConfig';

test('prefers VITE_FIREBASE_* environment variables when provided', () => {
  const resolved = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: 'test-env-key',
      VITE_FIREBASE_PROJECT_ID: 'env-project',
      VITE_FIREBASE_FIRESTORE_DATABASE_ID: 'env-db',
      VITE_FIREBASE_APP_ID: 'env-app',
    },
    {
      '/firebase-applet-config.json': {
        default: {
          apiKey: 'local-fallback-key',
          projectId: 'local-project',
          firestoreDatabaseId: 'local-db',
        },
      },
    },
  );

  assert.deepEqual(resolved, {
    apiKey: 'test-env-key',
    projectId: 'env-project',
    firestoreDatabaseId: 'env-db',
    appId: 'env-app',
  });
});

test('falls back to optional local config module when env vars are empty', () => {
  const resolved = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_PROJECT_ID: '',
    },
    {
      '/firebase-applet-config.json': {
        default: {
          apiKey: 'local-key-placeholder',
          projectId: 'local-project',
          firestoreDatabaseId: 'custom-db',
          authDomain: 'local.firebaseapp.com',
        },
      },
    },
  );

  assert.deepEqual(resolved, {
    apiKey: 'local-key-placeholder',
    projectId: 'local-project',
    firestoreDatabaseId: 'custom-db',
    authDomain: 'local.firebaseapp.com',
  });
});

test('returns null cleanly when neither env vars nor local config exist', () => {
  assert.equal(resolveFirebaseConfig({}, {}), null);
  assert.equal(
    resolveFirebaseConfig({VITE_FIREBASE_API_KEY: '   ', VITE_FIREBASE_PROJECT_ID: 'p'}, {}),
    null,
  );
  assert.equal(isFirebaseConfigComplete({apiKey: 'x', projectId: 'y', firestoreDatabaseId: ''}), false);
});
