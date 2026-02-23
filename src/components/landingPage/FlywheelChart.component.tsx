import { useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

interface FlywheelChartProps {
  width: number;
  height: number;
  data: { time: string; value: number; fees: number }[];
  tooltipLabel?: string;
}

const FlywheelChart: React.FC<FlywheelChartProps> = ({
  width,
  height,
  data,
  tooltipLabel = 'FEES COLLECTED',
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const getResponsiveHeight = () => {
    const baseHeight = height || 250;
    if (typeof window === 'undefined') return baseHeight;

    const viewportHeight = window.innerHeight || 0;
    if (!viewportHeight) return baseHeight;

    const designViewportHeight = 1200;
    const minHeight = Math.round(baseHeight * 0.5);
    const maxHeight = baseHeight;
    const scaled = Math.round((viewportHeight / designViewportHeight) * baseHeight);

    return Math.max(minHeight, Math.min(maxHeight, scaled));
  };

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const container = chartContainerRef.current;
    const initialWidth = container.clientWidth || width;
    const initialHeight = getResponsiveHeight();

    chartRef.current = createChart(container, {
      width: initialWidth,
      height: initialHeight,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#FFFFFF',
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: { visible: false },
      timeScale: { visible: false, borderVisible: false },
      crosshair: {
        mode: 1,
        vertLine: { visible: true, color: '#0250D7', width: 1, style: 0 },
        horzLine: { visible: false },
      },
    });

    seriesRef.current = chartRef.current.addAreaSeries({
      lineColor: '#05A5FF',
      topColor: '#0250D7',
      bottomColor: '#000000',
      lineWidth: 1,
      priceLineVisible: false,
    });

    seriesRef.current.setData(data);
    chartRef.current.timeScale().fitContent();

    const tooltip = document.createElement('div');
    tooltip.className =
      'absolute bg-black/70 text-white text-xs px-2 py-1 rounded pointer-events-none';
    tooltip.style.display = 'none';
    tooltip.style.position = 'absolute';
    tooltip.style.zIndex = '9999';
    document.body.appendChild(tooltip);
    tooltipRef.current = tooltip;

    chartRef.current.subscribeCrosshairMove((param: any) => {
      if (!tooltipRef.current || !param.time || !param.point) {
        if (tooltipRef.current) tooltipRef.current.style.display = 'none';
        return;
      }

      const price = param.seriesData.get(seriesRef.current as any);
      if (price) {
        const dateStr = typeof param.time === 'string' ? param.time : '';
        const pointData = data.find((d) => d.time === dateStr);

        tooltipRef.current.style.display = 'block';
        const val = pointData?.value ?? 0; // cumulative
        tooltipRef.current.innerText = `${dateStr}\n${tooltipLabel} $${val.toFixed(2)}`;

        const rect = chartContainerRef.current?.getBoundingClientRect();
        if (rect) {
          tooltipRef.current.style.left = rect.left + param.point.x + 10 + 'px';
          tooltipRef.current.style.top = rect.top + param.point.y - 40 + 'px';
        }
      }
    });

    const handleResize = () => {
      if (!chartRef.current || !chartContainerRef.current) return;

      const newWidth = chartContainerRef.current.clientWidth || width;
      const newHeight = getResponsiveHeight();

      chartRef.current.applyOptions({
        width: newWidth,
        height: newHeight,
      });

      chartRef.current.timeScale().fitContent();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }
      chartRef.current?.remove();
      if (tooltipRef.current) {
        document.body.removeChild(tooltipRef.current);
        tooltipRef.current = null;
      }
    };
  }, [width, height, data, tooltipLabel]);

  return (
    <div
      className="absolute bottom-2 left-2 right-2"
      ref={chartContainerRef}
    />
  );
};

export default FlywheelChart;
