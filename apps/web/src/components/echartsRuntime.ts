import { init, use } from 'echarts/core';
import { RadarChart } from 'echarts/charts';
import { LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([RadarChart, LegendComponent, TooltipComponent, CanvasRenderer]);

export { init };
