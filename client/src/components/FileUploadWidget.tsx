import { useState } from "react";
import { api } from "../api";
import { useToast } from "./Toast";

interface FileUploadWidgetProps {
  orderId: string;
  type: "requirement" | "delivery"; // requirement for client, delivery for admin/seller
  onUploadSuccess?: (file: any) => void;
  disabled?: boolean;
}

export const FileUploadWidget = ({ orderId, type, onUploadSuccess, disabled = false }: FileUploadWidgetProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const toast = useToast();

  const endpoint = type === "requirement" ? `/files/${orderId}/upload-requirement` : `/files/${orderId}/upload-delivery`;
  const label = type === "requirement" ? "Upload Project Brief" : "Upload Completed Work";
  const description = type === "requirement" ? "Upload your project requirements, specifications, or reference files" : "Upload your completed work files";

  const handleFile = async (file: File) => {
    if (!file) return;

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      toast.warning("File too large", "Maximum file size is 50MB");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const { data } = await api.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      toast.success("File uploaded", `${file.name} uploaded successfully`);
      onUploadSuccess?.(data.file);
    } catch (error: any) {
      toast.error("Upload failed", error?.response?.data?.message || "Please try again");
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div style={{ marginTop: "16px" }}>
      <h4 style={{ fontSize: "14px", fontWeight: 600, color: "var(--brand-primary)", marginBottom: "12px" }}>
        {label}
      </h4>
      <p style={{ fontSize: "12px", color: "var(--brand-gray-600)", marginBottom: "12px" }}>
        {description}
      </p>

      <label
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        style={{
          display: "block",
          padding: "24px",
          border: `2px dashed ${dragActive ? "var(--brand-primary)" : "var(--brand-gray-300)"}`,
          borderRadius: "12px",
          backgroundColor: dragActive ? "rgba(30, 27, 75, 0.05)" : "var(--brand-gray-50)",
          cursor: disabled || uploading ? "not-allowed" : "pointer",
          transition: "all 0.25s ease",
          opacity: disabled || uploading ? 0.6 : 1,
          textAlign: "center"
        }}
      >
        <input
          type="file"
          onChange={handleChange}
          style={{ display: "none" }}
          disabled={disabled || uploading}
        />
        <div style={{ fontSize: "32px", marginBottom: "8px" }}>
          {uploading ? "⏳" : "📎"}
        </div>
        <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--brand-primary)", margin: "0 0 4px 0" }}>
          {uploading ? "Uploading..." : "Click to upload or drag and drop"}
        </p>
        <p style={{ fontSize: "12px", color: "var(--brand-gray-600)", margin: 0 }}>
          PNG, JPG, PDF, ZIP up to 50MB
        </p>
      </label>
    </div>
  );
};
