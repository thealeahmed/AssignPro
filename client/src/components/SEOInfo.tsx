import { useState } from "react";
import type { Product } from "../../types/domain";

interface SEOData {
  pageTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  robotsTag: string;
  seoSlug: string;
  schemaMarkup: any;
  openGraphTags: {
    title: string;
    description: string;
    image: string;
    type: string;
    url: string;
  };
  twitterCardTags: {
    title: string;
    description: string;
    image: string;
    card: string;
  };
}

interface SEOInfoProps {
  product: Product;
  seo?: SEOData;
  onUpdate: (field: string, value: any) => Promise<void>;
  onGenerate: () => Promise<void>;
  isLoading?: boolean;
}

export const SEOInfo = ({ product, seo, onUpdate, onGenerate, isLoading }: SEOInfoProps) => {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const defaultSEO: SEOData = {
    pageTitle: seo?.pageTitle || "",
    metaDescription: seo?.metaDescription || "",
    metaKeywords: seo?.metaKeywords || "",
    canonicalUrl: seo?.canonicalUrl || "",
    robotsTag: seo?.robotsTag || "index, follow",
    seoSlug: seo?.seoSlug || "",
    schemaMarkup: seo?.schemaMarkup || {},
    openGraphTags: {
      title: seo?.openGraphTags?.title || "",
      description: seo?.openGraphTags?.description || "",
      image: seo?.openGraphTags?.image || product.imageUrl || "",
      type: seo?.openGraphTags?.type || "product",
      url: seo?.openGraphTags?.url || ""
    },
    twitterCardTags: {
      title: seo?.twitterCardTags?.title || "",
      description: seo?.twitterCardTags?.description || "",
      image: seo?.twitterCardTags?.image || product.imageUrl || "",
      card: seo?.twitterCardTags?.card || "summary_large_image"
    }
  };

  const handleEditField = (field: string, value: string) => {
    setEditingField(field);
    setEditValue(value);
  };

  const handleSaveField = async (field: string) => {
    await onUpdate(field, editValue);
    setEditingField(null);
  };

  const renderField = (label: string, field: string, value: string, maxLength?: number) => {
    const isEditing = editingField === field;
    const isShort = !value || value.length < 60;
    
    return (
      <div key={field} className="seo-field-item">
        <label>{label}</label>
        {isEditing ? (
          <div className="seo-field-edit">
            <textarea
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              maxLength={maxLength || 500}
              style={{ minHeight: "60px" }}
            />
            <div className="seo-field-actions">
              <button
                className="btn btn-sm btn-primary"
                onClick={() => handleSaveField(field)}
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Save"}
              </button>
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => setEditingField(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="seo-field-display">
            <div className="seo-field-value">
              {value ? (
                <>
                  <span>{value}</span>
                  {maxLength && <small className="seo-char-count">{value.length}/{maxLength}</small>}
                </>
              ) : (
                <span className="seo-field-empty">Not set</span>
              )}
            </div>
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => handleEditField(field, value)}
              disabled={isLoading}
            >
              Edit
            </button>
          </div>
        )}
      </div>
    );
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="seo-info-container">
      <style>{`
        .seo-info-container {
          border: 2px solid #e0e0e0;
          border-radius: 8px;
          padding: 20px;
          margin-top: 20px;
          background: #f9f9f9;
        }

        .seo-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .seo-header h3 {
          margin: 0;
          color: #333;
          font-size: 18px;
        }

        .seo-generate-btn {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
        }

        .seo-generate-btn:hover:not(:disabled) {
          opacity: 0.9;
        }

        .seo-generate-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .seo-sections {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .seo-section {
          border: 1px solid #ddd;
          border-radius: 6px;
          overflow: hidden;
          background: white;
        }

        .seo-section-header {
          background: #f5f5f5;
          padding: 15px;
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border: none;
          width: 100%;
          text-align: left;
          font-weight: 600;
          color: #333;
          transition: background 0.3s;
        }

        .seo-section-header:hover {
          background: #efefef;
        }

        .seo-section-header.expanded {
          background: #e8eaf6;
          color: #667eea;
        }

        .seo-section-header .icon {
          font-size: 12px;
          transition: transform 0.3s;
        }

        .seo-section-header.expanded .icon {
          transform: rotate(180deg);
        }

        .seo-section-content {
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 15px;
          max-height: 0;
          overflow: hidden;
          transition: max-height 0.3s;
        }

        .seo-section-content.expanded {
          max-height: 2000px;
        }

        .seo-field-item {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .seo-field-item label {
          font-weight: 600;
          color: #555;
          font-size: 14px;
        }

        .seo-field-display {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .seo-field-value {
          flex: 1;
          padding: 10px;
          background: #f5f5f5;
          border-radius: 4px;
          font-size: 13px;
          line-height: 1.5;
          word-break: break-word;
          position: relative;
        }

        .seo-field-empty {
          color: #999;
          font-style: italic;
        }

        .seo-char-count {
          display: block;
          margin-top: 5px;
          color: #999;
          font-size: 11px;
        }

        .seo-field-edit {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .seo-field-edit textarea {
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-family: inherit;
          font-size: 13px;
          resize: vertical;
        }

        .seo-field-actions {
          display: flex;
          gap: 8px;
        }

        .btn {
          padding: 8px 12px;
          border-radius: 4px;
          border: none;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
        }

        .btn-primary {
          background: #667eea;
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: #5568d3;
        }

        .btn-ghost {
          background: transparent;
          color: #666;
          border: 1px solid #ddd;
        }

        .btn-ghost:hover {
          background: #f5f5f5;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .seo-preview {
          background: #f9f9f9;
          border: 1px dashed #ccc;
          padding: 12px;
          border-radius: 4px;
          margin-top: 10px;
          font-size: 12px;
        }

        .seo-preview-title {
          color: #1a73e8;
          text-decoration: underline;
          margin-bottom: 4px;
        }

        .seo-preview-url {
          color: #006621;
          margin-bottom: 4px;
        }

        .seo-preview-desc {
          color: #545454;
          line-height: 1.4;
        }

        .seo-status {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 3px;
          font-size: 11px;
          font-weight: 600;
          margin-left: 10px;
        }

        .seo-status.incomplete {
          background: #ffebee;
          color: #c62828;
        }

        .seo-status.complete {
          background: #e8f5e9;
          color: #2e7d32;
        }

        @media (max-width: 768px) {
          .seo-header {
            flex-direction: column;
            gap: 10px;
            align-items: flex-start;
          }

          .seo-field-display {
            flex-direction: column;
          }

          .seo-section-header {
            padding: 12px;
          }

          .seo-section-content {
            padding: 12px;
          }
        }
      `}</style>

      <div className="seo-header">
        <div>
          <h3>🔍 SEO Settings</h3>
          <small style={{color: '#666'}}>Manage page title, meta tags, social media, and schema markup</small>
        </div>
        <button className="seo-generate-btn" onClick={onGenerate} disabled={isLoading}>
          {isLoading ? "Generating..." : "⚡ Auto-Generate SEO"}
        </button>
      </div>

      <div className="seo-sections">
        {/* Basic SEO */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "basic" ? "expanded" : ""}`}
            onClick={() => toggleSection("basic")}
          >
            <span>📝 Basic SEO</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "basic" ? "expanded" : ""}`}>
            {renderField("Page Title", "pageTitle", defaultSEO.pageTitle, 60)}
            {renderField("Meta Description", "metaDescription", defaultSEO.metaDescription, 160)}
            {renderField("Meta Keywords", "metaKeywords", defaultSEO.metaKeywords, 160)}
            {renderField("SEO Slug", "seoSlug", defaultSEO.seoSlug)}
          </div>
        </div>

        {/* Advanced SEO */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "advanced" ? "expanded" : ""}`}
            onClick={() => toggleSection("advanced")}
          >
            <span>⚙️ Advanced SEO</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "advanced" ? "expanded" : ""}`}>
            {renderField("Canonical URL", "canonicalUrl", defaultSEO.canonicalUrl)}
            {renderField("Robots Tag", "robotsTag", defaultSEO.robotsTag)}
          </div>
        </div>

        {/* Open Graph Tags */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "og" ? "expanded" : ""}`}
            onClick={() => toggleSection("og")}
          >
            <span>👁️ Open Graph Tags</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "og" ? "expanded" : ""}`}>
            {renderField("OG Title", "openGraphTags.title", defaultSEO.openGraphTags.title, 60)}
            {renderField("OG Description", "openGraphTags.description", defaultSEO.openGraphTags.description, 160)}
            {renderField("OG Image URL", "openGraphTags.image", defaultSEO.openGraphTags.image)}
            {renderField("OG Type", "openGraphTags.type", defaultSEO.openGraphTags.type)}
            {renderField("OG URL", "openGraphTags.url", defaultSEO.openGraphTags.url)}
            {defaultSEO.openGraphTags.image && (
              <div style={{ marginTop: "10px" }}>
                <small style={{ color: "#666" }}>Preview:</small>
                <img src={defaultSEO.openGraphTags.image} alt="OG Preview" style={{ maxWidth: "200px", marginTop: "5px", borderRadius: "4px" }} />
              </div>
            )}
          </div>
        </div>

        {/* Twitter Card Tags */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "twitter" ? "expanded" : ""}`}
            onClick={() => toggleSection("twitter")}
          >
            <span>𝕏 Twitter Card Tags</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "twitter" ? "expanded" : ""}`}>
            {renderField("Twitter Title", "twitterCardTags.title", defaultSEO.twitterCardTags.title, 60)}
            {renderField("Twitter Description", "twitterCardTags.description", defaultSEO.twitterCardTags.description, 160)}
            {renderField("Twitter Image", "twitterCardTags.image", defaultSEO.twitterCardTags.image)}
            {renderField("Card Type", "twitterCardTags.card", defaultSEO.twitterCardTags.card)}
          </div>
        </div>

        {/* Schema Markup */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "schema" ? "expanded" : ""}`}
            onClick={() => toggleSection("schema")}
          >
            <span>📊 Schema Markup</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "schema" ? "expanded" : ""}`}>
            <div className="seo-field-item">
              <label>JSON-LD Schema</label>
              <div className="seo-field-display">
                <div className="seo-field-value">
                  {defaultSEO.schemaMarkup && Object.keys(defaultSEO.schemaMarkup).length > 0 ? (
                    <pre style={{ fontSize: "11px", margin: 0, overflow: "auto", maxHeight: "200px" }}>
                      {JSON.stringify(defaultSEO.schemaMarkup, null, 2)}
                    </pre>
                  ) : (
                    <span className="seo-field-empty">Not generated</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="seo-section">
          <button
            className={`seo-section-header ${expandedSection === "preview" ? "expanded" : ""}`}
            onClick={() => toggleSection("preview")}
          >
            <span>👀 Search Results Preview</span>
            <span className="icon">▼</span>
          </button>
          <div className={`seo-section-content ${expandedSection === "preview" ? "expanded" : ""}`} style={{ gap: "20px" }}>
            <div>
              <label>Google Search Preview</label>
              <div className="seo-preview">
                <div className="seo-preview-title">{defaultSEO.pageTitle || product.name}</div>
                <div className="seo-preview-url">example.com › product</div>
                <div className="seo-preview-desc">{defaultSEO.metaDescription || product.description.substring(0, 120)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
