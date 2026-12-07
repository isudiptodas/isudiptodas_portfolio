
import {
  S3Client,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

export const runtime = "nodejs";

const requiredEnv = [
  "S3_API",
  "CLOUDFLARE_ACCOUNT_ID",
  "LOVE_LETTERS_ACCESS_KEY",
  "LOVE_LETTERS_SECRET_KEY",
  "LOVE_LETTERS_BUCKET",
] as const;

function getR2Client() {
  for (const key of requiredEnv) {
    if (!process.env[key]) {
      throw new Error(`Missing environment variable: ${key}`);
    }
  }

  return new S3Client({
    region: "auto",
    endpoint: process.env.S3_API,
    credentials: {
      accessKeyId: process.env.LOVE_LETTERS_ACCESS_KEY!,
      secretAccessKey: process.env.LOVE_LETTERS_SECRET_KEY!,
    },
  });
}

export async function POST(request: Request) {
  try {
    const { ciphertext, iv } = await request.json();

    if (
      typeof ciphertext !== "string" ||
      typeof iv !== "string" ||
      !ciphertext ||
      !iv
    ) {
      return Response.json(
        { error: "Invalid letter data." },
        { status: 400 },
      );
    }

    if (ciphertext.length > 100_000 || iv.length > 100) {
      return Response.json(
        { error: "Letter data is too large." },
        { status: 413 },
      );
    }

    const id = crypto.randomUUID();
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

    const letterData = {
      ciphertext,
      iv,
      expiresAt,
    };

    const client = getR2Client();

    await client.send(
      new PutObjectCommand({
        Bucket: process.env.LOVE_LETTERS_BUCKET!,
        Key: id,
        Body: JSON.stringify(letterData),
        ContentType: "application/json",
      }),
    );

    return Response.json({
      id,
      expiresAt,
    });
  } catch (error) {
    console.error("Love letter upload error:", error);

    return Response.json(
      { error: "Unable to save your letter. Please try again." },
      { status: 500 },
    );
  }
}
