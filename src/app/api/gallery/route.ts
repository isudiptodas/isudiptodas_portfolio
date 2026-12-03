import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const imageExtensions = /\.(avif|gif|jpe?g|png|svg|webp)$/i;

function getRequiredEnvironmentVariable(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  if (type !== "photography" && type !== "design") {
    return NextResponse.json({ message: "Invalid gallery type" }, { status: 400 });
  }

  try {
    const accountId = getRequiredEnvironmentVariable("CLOUDFLARE_ACCOUNT_ID");
    const accessKeyId = getRequiredEnvironmentVariable("CLOUDFLARE_R2_ACCESS_KEY_ID");
    const secretAccessKey = getRequiredEnvironmentVariable("CLOUDFLARE_R2_SECRET_ACCESS_KEY");
    const bucketName = getRequiredEnvironmentVariable(
      type === "photography"
        ? "CLOUDFLARE_R2_PHOTOGRAPHY_BUCKET"
        : "CLOUDFLARE_R2_DESIGN_BUCKET"
    );
    const publicUrl = getRequiredEnvironmentVariable(
      type === "photography"
        ? "CLOUDFLARE_R2_PHOTOGRAPHY_PUBLIC_URL"
        : "CLOUDFLARE_R2_DESIGN_PUBLIC_URL"
    );
    const publicBaseUrl = new URL(publicUrl);

    if (publicBaseUrl.protocol !== "https:") {
      return NextResponse.json(
        { message: "Gallery public URLs must use HTTPS" },
        { status: 500 }
      );
    }

    const client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey
      }
    });

    const imageObjects: { key: string; lastModified: number }[] = [];
    let continuationToken: string | undefined;

    do {
      const result = await client.send(new ListObjectsV2Command({
        Bucket: bucketName,
        ContinuationToken: continuationToken
      }));

      for (const object of result.Contents ?? []) {
        if (object.Key && imageExtensions.test(object.Key)) {
          imageObjects.push({
            key: object.Key,
            lastModified: object.LastModified?.getTime() ?? 0
          });
        }
      }

      continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
    } while (continuationToken);

    const publicBaseUrlWithSlash = publicBaseUrl.href.replace(/\/?$/, "/");
    const imageUrls = imageObjects
      .sort((first, second) => second.lastModified - first.lastModified)
      .map(({ key }) => {
        const encodedKey = key
          .split("/")
          .map((segment) => encodeURIComponent(segment))
          .join("/");
        return new URL(encodedKey, publicBaseUrlWithSlash).href;
      });

    return NextResponse.json(imageUrls, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    console.error(`Unable to list ${type} objects from Cloudflare R2`, error);

    return NextResponse.json(
      { message: "Unable to load the gallery. Check the server configuration and R2 access." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
