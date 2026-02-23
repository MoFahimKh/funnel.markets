const FullScreenLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="fixed z-[100] inset-0 bg-black font-manrope">
      <div className="relative w-full h-full overflow-auto">{children}</div>
    </div>
  );
};

export default FullScreenLayout;
