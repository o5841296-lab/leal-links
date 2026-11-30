export function deviceId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("leal_device");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("leal_device", id);
  }
  return id;
}

/** Shrinks an image file to a JPEG data URL so it can be stored with the listing. */
export function resizeImage(file: File, max = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Imagem inválida"));
    img.src = url;
  });
}

export function fmtNum(n: number): string {
  return n.toLocaleString("pt-BR");
}
