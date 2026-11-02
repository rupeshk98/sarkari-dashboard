// Utility helper for media upload via same-origin proxy with real-time progress tracking
export const uploadToImageKit = async (
  file: File,
  folder = "/sarkariresult",
  onProgress?: (progress: number) => void
): Promise<{ url: string; fileId: string; name: string; size: number }> => {
  const fileName = file.name.replace(/\s+/g, "-");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileName", fileName);
  formData.append("folder", folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/media/upload");

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      try {
        const response = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            url: response.url,
            fileId: response.fileId,
            name: response.name || fileName,
            size: response.size || file.size,
          });
        } else {
          reject(new Error(response.error || response.message || "Upload failed"));
        }
      } catch (err: any) {
        reject(new Error("Failed to parse upload response"));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during image upload"));
    xhr.ontimeout = () => reject(new Error("Upload timed out"));

    xhr.send(formData);
  });
};
