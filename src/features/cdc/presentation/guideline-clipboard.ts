export async function copyTextToClipboard(text: string) {
  let clipboardError: unknown;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch (error) {
    clipboardError = error;
  }

  if (typeof document !== "undefined" && document.body) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.setAttribute("readonly", "");
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "-9999px";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);

    try {
      textArea.focus();
      textArea.select();
      textArea.setSelectionRange(0, text.length);
      if (document.execCommand("copy")) return;
    } finally {
      textArea.remove();
    }
  }

  throw clipboardError instanceof Error
    ? clipboardError
    : new Error("Clipboard access is not available in this browser");
}
