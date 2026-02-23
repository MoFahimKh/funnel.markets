export const flywheelConfigs = {
  chart: {
    data: [
      { time: '2025-08-01', value: 10, fees: 532.21 },
      { time: '2025-08-02', value: 15, fees: 412.55 },
      { time: '2025-08-03', value: 13, fees: 618.72 },
      { time: '2025-08-04', value: 18, fees: 740.32 },
      { time: '2025-08-05', value: 14, fees: 658.12 },
      { time: '2025-08-06', value: 16, fees: 502.44 },
      { time: '2025-08-07', value: 12, fees: 845.0 },
      { time: '2025-09-05', value: 14, fees: 658.12 },
      { time: '2025-09-06', value: 16, fees: 502.44 },
      { time: '2025-09-07', value: 12, fees: 845.0 },
    ],
  },
  burn: {
    header: {
      title: 'Burn Flywheel',
      gradient:
        'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
    },
    metrics: {
      left: { label: 'BURNED 🔥', value: '1.99' },
      right: { label: 'SUPPLY', value: '10%' },
    },
    share: {
      imageUrl: undefined,
      copyUrl: undefined,
    },
    showProgress: false,
  },

  hip1: {
    header: {
      title: 'Listing Flywheel',
      gradient:
        'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
    },
    metrics: {
      left: { label: 'WAR CHEST', value: '$1.14' },
      right: { label: 'HIP-1 PROGRESS', value: '1.99%' },
    },
    chart: { data: [] },
    share: {
      imageUrl: undefined,
      copyUrl: undefined,
    },
    showProgress: true,
  },
  creator: {
    header: {
      title: 'Creator Flywheel',
      gradient:
        'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
    },
    metrics: {
      left: { label: 'VOLUME', value: '$1.14' },
      right: { label: 'REWARDS', value: '1.99%' },
    },
    chart: { data: [] },
    share: {
      imageUrl: undefined,
      copyUrl: undefined,
    },
    showProgress: false,
  },
};
