
import {
  S3Client,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getR2Client() {
  const required = [
    "S3_API",
    "CLOUDFLARE_ACCOUNT_ID",
    "LOVE_LETTERS_ACCESS_KEY",
    "LOVE_LETTERS_SECRET_KEY",
    "LOVE_LETTERS_BUCKET",
  ];

  for (const key of required) {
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id,
    )
  ) {
    return Response.json(
      { error: "Invalid letter ID." },
      { status: 400 },
    );
  }

  const client = getR2Client();
  const bucket = process.env.LOVE_LETTERS_BUCKET!;

  try {
    const result = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: id,
      }),
    );

    if (!result.Body) {
      return Response.json(
        { error: "Letter not found." },
        { status: 404 },
      );
    }

    const data = JSON.parse(await result.Body.transformToString());

    if (
      typeof data.expiresAt !== "number" ||
      Date.now() >= data.expiresAt
    ) {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: id,
        }),
      );

      return Response.json(
        { error: "This letter has expired." },
        { status: 410 },
      );
    }

    return Response.json(
      {
        ciphertext: data.ciphertext,
        iv: data.iv,
        expiresAt: data.expiresAt,
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
        },
      },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "NoSuchKey" || error.name === "NotFound")
    ) {
      return Response.json(
        { error: "Letter not found or expired." },
        { status: 404 },
      );
    }

    console.error("Love letter retrieval error:", error);

    return Response.json(
      { error: "Unable to retrieve this letter." },
      { status: 500 },
    );
  }
}
