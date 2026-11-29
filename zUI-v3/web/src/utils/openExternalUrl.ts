const openExternalUrl = (url: string) => {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    return;
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") return;

  const invokeNative = (
    window as typeof window & {
      invokeNative?: (native: string, value: string) => void;
    }
  ).invokeNative;

  if (invokeNative) {
    invokeNative("openUrl", parsedUrl.href);
    return;
  }

  window.open(parsedUrl.href, "_blank", "noopener,noreferrer");
};

export default openExternalUrl;
