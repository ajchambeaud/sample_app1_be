import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env";

// Server-side client: used for operations initiated by the backend
// process (DeleteObject, etc.). Points at the in-network endpoint.
export const s3Internal = new S3Client({
  region: env.s3.region,
  endpoint: env.s3.endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.s3.accessKey,
    secretAccessKey: env.s3.secretKey,
  },
});

// Public-endpoint client: used only to generate presigned URLs that
// the browser will hit. The host name must match what the browser can reach.
export const s3Public = new S3Client({
  region: env.s3.region,
  endpoint: env.s3.publicEndpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.s3.accessKey,
    secretAccessKey: env.s3.secretKey,
  },
});
