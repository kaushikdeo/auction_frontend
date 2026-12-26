import { theme } from 'antd';

export const fantasyAntTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#d9fe69',
    colorPrimaryHover: '#e8ff9c',
    colorPrimaryActive: '#c5fc55',
    colorBgContainer: '#091e2e',
    colorBgElevated: '#0d2436',
    colorText: '#f7fbff',
    colorTextSecondary: '#bbd1df',
    colorTextPlaceholder: '#8fa8b8',
    colorBorder: '#587b8f',
    colorLink: '#6fd8ff',
    borderRadius: 12,
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
    controlHeight: 44,
  },
  components: {
    Button: {
      primaryColor: '#0a1e23',
      fontWeight: 800,
      contentFontSize: 14,
    },
    Form: {
      labelColor: '#d8eaf1',
      labelFontSize: 12,
    },
    Select: {
      colorBgContainer: '#091e2e',
      colorBorder: '#587b8f',
      colorPrimaryHover: '#6f94a8',
      controlHeight: 44,
      borderRadius: 12,
      optionActiveBg: '#26464a',
      optionSelectedBg: '#2a4f47',
      optionSelectedColor: '#e4ffad',
      colorTextQuaternary: '#9ec5d9',
    },
    DatePicker: {
      cellActiveWithRangeBg: '#26464a',
      colorBgContainer: '#091e2e',
      colorBorder: '#587b8f',
      controlHeight: 44,
      borderRadius: 12,
    },
    Modal: {
      contentBg: '#0d2436',
      headerBg: '#0d2436',
      titleColor: '#f7fbff',
      colorIcon: '#bbd1df',
      colorIconHover: '#f7fbff',
    },
  },
};