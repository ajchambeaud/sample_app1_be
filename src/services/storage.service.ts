import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Internal, s3Public } from "../config/s3";
import { env } from "../config/env";

export async function presignPut(key: string, contentType: string): Promise<string> {
  const cmd = new PutObjectCommand({
    Bucket: env.s3.bucket,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(s3Public, cmd, { expiresIn: env.s3.presignPutTtl });
}

export async function presignGet(key: string): Promise<string> {
  const cmd = new GetObjectCommand({
    Bucket: env.s3.bucket,
    Key: key,
  });
  return getSignedUrl(s3Public, cmd, { expiresIn: env.s3.presignGetTtl });
}

export async function deleteObject(key: string): Promise<void> {
  await s3Internal.send(
    new DeleteObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
    })
  );
}
