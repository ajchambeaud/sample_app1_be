import dotenv from "dotenv";

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: required("JWT_SECRET", "change-me-in-production"),
  databasePath: required("DATABASE_PATH", "./data/library.sqlite"),
  s3: {
    endpoint: required("S3_ENDPOINT", "http://localhost:9000"),
    publicEndpoint: required("S3_PUBLIC_ENDPOINT", "http://localhost:9000"),
    region: required("S3_REGION", "us-east-1"),
    bucket: required("S3_BUCKET", "covers"),
    accessKey: required("S3_ACCESS_KEY", "minioadmin"),
    secretKey: required("S3_SECRET_KEY", "minioadmin"),
    presignPutTtl: Number(process.env.PRESIGN_PUT_TTL ?? 300),
    presignGetTtl: Number(process.env.PRESIGN_GET_TTL ?? 600),
  },
  corsOrigin: required("CORS_ORIGIN", "http://localhost:5173"),
};
