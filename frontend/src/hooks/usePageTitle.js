// hooks/usePageTitle.js - trang có dữ liệu riêng tự đặt tiêu đề tab: "Tên sản phẩm | TechShop" (KAN-37 / TS_082)
import { useEffect } from 'react';
import { useSettings } from '../store/SettingsContext';
import { pageTitle } from '../utils/siteHead';

export default function usePageTitle(name) {
  const { settings } = useSettings();
  const siteName = settings?.siteName;
  useEffect(() => {
    if (name) document.title = pageTitle(name, { siteName });
  }, [name, siteName]);
}
