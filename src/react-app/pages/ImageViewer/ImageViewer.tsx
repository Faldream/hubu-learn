import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import "./ImageViewer.css";

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "svg", "webp", "bmp"];

function isImageFile(name: string): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_EXTENSIONS.includes(ext);
}

// 学习资料统一以 /LearningMaterial/ 前缀作为静态资源提供（见 vite.config.ts）
function materialUrl(filePath: string): string {
  return `/LearningMaterial/${filePath}`;
}

function ImageViewer() {
  const location = useLocation();
  const filePath = (location.state as { imagePath?: string })?.imagePath || "";
  const fileName = filePath.split("/").pop() || filePath;
  const isValid = filePath !== "" && isImageFile(fileName);

  // 记录加载失败的路径；切换图片时自然复位，无需 effect
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const failed = failedPath === filePath;

  if (!isValid) {
    return (
      <div className="iv-container">
        <div className="iv-error">
          <span className="iv-error-icon">⚠️</span>
          <p>无效的图片路径</p>
          <Link to="/" className="iv-back-link">← 返回首页</Link>
        </div>
      </div>
    );
  }

  const imageUrl = materialUrl(filePath);

  return (
    <div className="iv-container">
      <div className="iv-toolbar">
        <Link to="/" className="iv-back-link">← 返回</Link>
        <span className="iv-filename">{fileName}</span>
        <a
          className="iv-download-link"
          href={imageUrl}
          download={fileName}
        >
          ⬇ 下载原图
        </a>
      </div>
      <div className="iv-image-wrap">
        {failed ? (
          <div className="iv-error">
            <span className="iv-error-icon">🖼️</span>
            <p>无法加载图片</p>
          </div>
        ) : (
          <img
            className="iv-image"
            src={imageUrl}
            alt={fileName}
            onError={() => setFailedPath(filePath)}
          />
        )}
      </div>
    </div>
  );
}

export default ImageViewer;
