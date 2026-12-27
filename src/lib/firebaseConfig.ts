export interface FirebaseClientConfig {
  apiKey: string;
  projectId: string;
  firestoreDatabaseId: string;
  appId?: string;
  authDomain?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

function readTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function omitEmptyOptionalFields(
  raw: Record<string, unknown>,
): Omit<FirebaseClientConfig, 'apiKey' | 'projectId' | 'firestoreDatabaseId'> {
  const result: Omit<FirebaseClientConfig, 'apiKey' | 'projectId' | 'firestoreDatabaseId'> = {};
  const appId = readTrimmedString(raw.appId);
  const authDomain = readTrimmedString(raw.authDomain);
  const storageBucket = readTrimmedString(raw.storageBucket);
  const messagingSenderId = readTrimmedString(raw.messagingSenderId);
  const measurementId = readTrimmedString(raw.measurementId);

  if (appId) result.appId = appId;
  if (authDomain) result.authDomain = authDomain;
  if (storageBucket) result.storageBucket = storageBucket;
  if (messagingSenderId) result.messagingSenderId = messagingSenderId;
  if (measurementId) result.measurementId = measurementId;
  return result;
}

export function isFirebaseConfigComplete(
  config: Partial<FirebaseClientConfig> | null | undefined,
): config is FirebaseClientConfig {
  if (!config) return false;
  return (
    readTrimmedString(config.apiKey).length > 0 &&
    readTrimmedString(config.projectId).length > 0 &&
    readTrimmedString(config.firestoreDatabaseId).length > 0
  );
}

export function resolveFirebaseConfig(
  env: Record<string, unknown> | undefined,
  localModules?: Record<string, unknown>,
): FirebaseClientConfig | null {
  const envApiKey = readTrimmedString(env?.VITE_FIREBASE_API_KEY);
  const envProjectId = readTrimmedString(env?.VITE_FIREBASE_PROJECT_ID);

  if (envApiKey && envProjectId) {
    const envConfig: FirebaseClientConfig = {
      apiKey: envApiKey,
      projectId: envProjectId,
      firestoreDatabaseId:
        readTrimmedString(env?.VITE_FIREBASE_FIRESTORE_DATABASE_ID) || '(default)',
      ...omitEmptyOptionalFields({
        appId: env?.VITE_FIREBASE_APP_ID,
        authDomain: env?.VITE_FIREBASE_AUTH_DOMAIN,
        storageBucket: env?.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: env?.VITE_FIREBASE_MESSAGING_SENDER_ID,
        measurementId: env?.VITE_FIREBASE_MEASUREMENT_ID,
      }),
    };
    return isFirebaseConfigComplete(envConfig) ? envConfig : null;
  }

  if (localModules && typeof localModules === 'object') {
    for (const moduleValue of Object.values(localModules)) {
      const candidate =
        moduleValue &&
        typeof moduleValue === 'object' &&
        'default' in moduleValue &&
        moduleValue.default &&
        typeof moduleValue.default === 'object'
          ? (moduleValue.default as Record<string, unknown>)
          : moduleValue && typeof moduleValue === 'object'
            ? (moduleValue as Record<string, unknown>)
            : null;

      if (!candidate) continue;
      const apiKey = readTrimmedString(candidate.apiKey);
      const projectId = readTrimmedString(candidate.projectId);
      if (!apiKey || !projectId) continue;

      const localConfig: FirebaseClientConfig = {
        apiKey,
        projectId,
        firestoreDatabaseId:
          readTrimmedString(candidate.firestoreDatabaseId) || '(default)',
        ...omitEmptyOptionalFields(candidate),
      };
      if (isFirebaseConfigComplete(localConfig)) {
        return localConfig;
      }
    }
  }

  return null;
}
