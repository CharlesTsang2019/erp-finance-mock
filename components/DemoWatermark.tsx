import { Watermark } from 'antd';
import React from 'react';

interface DemoWatermarkProps {
  children?: React.ReactNode;
}

/** 「演示数据」水印包装：包住页面内容即可 */
const DemoWatermark: React.FC<DemoWatermarkProps> = ({ children }) => (
  <Watermark content="演示数据" font={{ fontSize: 14 }} gap={[120, 120]} zIndex={9}>
    {children}
  </Watermark>
);

export default DemoWatermark;
