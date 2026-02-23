export const GradientText = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <p
    style={{
      background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      alignItems: 'center',
      textTransform: 'none',
    }}
    className={className}>
    {children}
  </p>
);
