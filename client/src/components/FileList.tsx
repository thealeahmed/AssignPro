import { useToast } from "./Toast";
import { api } from "../api";

interface UploadedFile {
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  fileSize?: number;
}

interface FileListProps {
  files: UploadedFile[];
  orderId: string;
  type: "requirement" | "delivery";
  onDelete?: (index: number) => void;
  canDelete?: boolean;
}

export const FileList = ({ files, orderId, type, onDelete, canDelete = false }: FileListProps) => {
  const toast = useToast();

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const handleDelete = async (index: number) => {
    try {
      const endpoint = type === "requirement" 
        ? `/files/${orderId}/requirement-file/${index}`
        : `/files/${orderId}/delivery-file/${index}`;

      await api.delete(endpoint);
      toast.success("File deleted", "File removed successfully");
      onDelete?.(index);
    } catch (error: any) {
      toast.error("Delete failed", error?.response?.data?.message || "Please try again");
    }
  };

  if (files.length === 0) {
    return null;
  }

  return (
    <div style={{ marginTop: "12px" }}>
      <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--brand-gray-700)", marginBottom: "8px" }}>
        {type === "requirement" ? "📄 Uploaded Requirements" : "✅ Delivered Files"}
      </p>
      <div style={{ display: "grid", gap: "8px" }}>
        {files.map((file, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              padding: "12px 16px",
              background: "var(--brand-gray-50)",
              border: "1px solid var(--brand-gray-200)",
              borderRadius: "8px",
              fontSize: "13px",
              gap: "12px"
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: "16px", flexShrink: 0, marginTop: "2px" }}>📎</span>
              <div style={{ minWidth: 0, flex: 1, maxWidth: "100%" }}>
                <a
                  href={file.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "var(--brand-secondary)",
                    textDecoration: "none",
                    fontWeight: 500,
                    display: "block",
                    wordBreak: "break-word",
                    overflowWrap: "break-word",
                    maxWidth: "100%"
                  }}
                  title={file.fileName}
                >
                  {file.fileName}
                </a>
                <span style={{ color: "var(--brand-gray-600)", fontSize: "11px", display: "block", marginTop: "4px" }}>
                  {formatFileSize(file.fileSize)} • {formatDate(file.uploadedAt)}
                </span>
              </div>
            </div>
            {canDelete && (
              <button
                onClick={() => handleDelete(index)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--brand-danger)",
                  cursor: "pointer",
                  fontSize: "18px",
                  padding: "4px 8px",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
                title="Delete file"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
