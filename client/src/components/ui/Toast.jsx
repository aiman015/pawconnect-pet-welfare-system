import { Toaster } from 'react-hot-toast';
import { COLORS } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

export const PawToaster = () => {
  const { isDark } = useTheme();

  return (
    <Toaster
      position="top-right"
      gutter={10}
      toastOptions={{
        duration: 3800,
        style: {
          background: isDark ? '#131F1A' : COLORS.surface,
          color: isDark ? '#F2F6F3' : COLORS.ink900,
          border: `1px solid ${isDark ? '#263A31' : COLORS.line}`,
          borderRadius: '1rem',
          padding: '12px 16px',
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontWeight: 600,
          fontSize: '0.875rem',
          boxShadow:
            '0 14px 36px -8px rgba(14, 47, 39, 0.2), 0 4px 10px -2px rgba(14, 47, 39, 0.08)',
        },
        success: {
          iconTheme: {
            primary: COLORS.success,
            secondary: COLORS.surface,
          },
          style: {
            borderColor: COLORS.success,
          },
        },
        error: {
          iconTheme: {
            primary: COLORS.danger,
            secondary: COLORS.surface,
          },
          style: {
            borderColor: COLORS.danger,
          },
        },
      }}
    />
  );
};

export default PawToaster;
