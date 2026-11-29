import ImageKit from "@imagekit/nodejs";

const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/+$/, "");

if (!privateKey) {
  throw new Error("IMAGEKIT_PRIVATE_KEY must be configured.");
}

if (!urlEndpoint) {
  throw new Error("IMAGEKIT_URL_ENDPOINT must be configured.");
}

const imageKit = new ImageKit({ privateKey });

export const getImageKitUrl = (
  filePath,
  transformation = "w-1280,q-auto,f-webp",
) =>
  `${urlEndpoint}/tr:${transformation}/${filePath.replace(/^\/+/, "")}`;

export default imageKit;
