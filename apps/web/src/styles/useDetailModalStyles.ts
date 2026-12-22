import { createStyles } from 'antd-style';

/**
 * 全局通用的详情弹窗兼 PDF 导出样式库
 * 完美融合 Antd 6 全局 Token，当系统主题色、夜间模式切换时，样式会自动同步
 */
export const useDetailModalStyles = createStyles(({ token, css }) => {
  return {
    // 1. Modal Body 的标准防御性布局
    modalBody: css`
      padding: ${token.paddingLG}px; /* 24px */
      max-height: 75vh;
      overflow-y: auto;

      /* 优雅的滚动条定制，使其在各类浏览器中显得轻量 */
      &::-webkit-scrollbar {
        width: 6px;
      }
      &::-webkit-scrollbar-thumb {
        background: ${token.colorFillSecondary};
        border-radius: ${token.borderRadiusSM}px;
      }
    `,

    // 2. 居中大标题外层容器
    titleWrapper: css`
      margin-bottom: ${token.marginLG}px; /* 24px */
      text-align: center;
    `,

    // 3. 页面大标题文字，确保在 PDF 导出时拥有绝对一致的粗细和颜色
    titleText: css`
      margin: 0 !important;
      font-weight: 600 !important;
      color: ${token.colorTextHeading} !important;
    `,

    // 4. 核心优化：接管内部所有 ProDescriptions 和 Divider 的排版布局
    descriptionsWrapper: css`
      /* === ProDescriptions 原有文字微调 === */
      .ant-descriptions-item-label {
        color: ${token.colorTextSecondary};
      }
      .ant-descriptions-item-content {
        color: ${token.colorText};
      }

      /* === 🌟 自动化 Divider 样式接管 🌟 === */

      /* A. 统一模块之间横向分割线的标准呼吸间距（上 24px，下 16px） */
      .ant-divider-horizontal {
        margin-top: 24px !important;
        margin-bottom: 16px !important;
      }

      /* B. 核心魔术：自动识别第一个分割线，将其顶部多余的间距归零，紧贴大标题 */
      .ant-divider-horizontal:first-of-type {
        margin-top: 0 !important;
      }

      /* C. 统一所有分割线上内嵌文字的视觉质感（15px 粗体，对齐 Antd 6 语义化） */
      .ant-divider-inner-text {
        font-size: 15px !important;
        font-weight: 600 !important;
        color: ${token.colorTextHeading} !important; /* 动态继承当前主题的标题文字颜色 */
      }
    `,

    // 5. 特殊的高亮现有库存强调色（安全继承品牌主色，不再硬编码 #1677ff）
    highlightText: css`
      color: ${token.colorPrimary};
      font-weight: bold;
    `,
  };
});
