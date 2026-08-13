// 共享 Tailwind 主题配置（各页面通用）
tailwind.config = {
    theme: {
        extend: {
            colors: {
                primary: '#165DFF',
                performance: '#FF4D4F',    // 性能不良 - 红色
                appearance: '#87CEEB',     // 外观不良 - 天蓝色
                supplier: '#32CD32',       // 供应商来料不良 - 浅绿色
                success: '#52C41A',
                warning: '#FAAD14',
                neutral: {
                    100: '#F5F5F5',
                    200: '#E5E5E5',
                    300: '#D4D4D4',
                    400: '#A3A3A3',
                    500: '#737373',
                    600: '#525252',
                    700: '#404040',
                    800: '#262626',
                    900: '#171717',
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
        }
    }
};
