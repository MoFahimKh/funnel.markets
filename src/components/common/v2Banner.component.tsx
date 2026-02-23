const V2Banner = () => {
  return (
    <div className="fixed inset-0 mt-12 mb-14 flex-1 overflow-x-hidden overflow-y-auto md:static md:mt-0 md:mb-0">
      <div className="relative flex h-full max-h-screen w-full items-center justify-center overflow-hidden">
        <img
          src="/assets/images/v2Banner.png"
          alt=""
          className="absolute inset-0 z-[-1] h-full w-full object-cover"
        />
        <div className="relative flex w-full max-w-[90%] flex-col items-center gap-6 overflow-hidden rounded-3xl border-[0.1px] border-white/20 bg-[#1A1A1A30] px-6 py-10 text-center backdrop-blur-md sm:px-8 sm:py-12 md:items-start md:gap-0 md:text-left">
          <div className="h-auto w-32 md:w-36">
            <img
              src="/assets/images/funnelLogo.svg"
              alt="funnelLogo"
              className="h-full w-full object-contain"
            />
          </div>

          <h1 className="text-3xl font-semibold tracking-wide text-white uppercase sm:text-4xl md:mt-20 md:text-6xl lg:text-8xl">
            FUNNEL V2
            <br /> COMING SOON!
          </h1>
          <div className="h-px w-full border-b border-white/60 md:my-4 md:h-0.5 md:w-[40%]" />
          <p className="text-base font-semibold tracking-wide text-white uppercase sm:text-xl md:text-3xl lg:text-4xl">
            We’re putting the final touches on
            <br className="hidden sm:block" /> the next generation of Funnel.
          </p>
          <button className="mt-2 -rotate-3 rounded-full border border-[#0250D7] bg-[#0250D780] px-4 py-2 text-base font-bold tracking-wide text-white uppercase transition-all duration-300 outline-none hover:border-[#0250D7] hover:bg-[#0250D7] md:relative md:left-3 md:text-2xl">
            See you at the finish line.
          </button>
          <div className="absolute right-6 bottom-0 hidden w-36 lg:right-48 lg:block lg:w-60">
            <img
              src="/assets/images/hyperV2Banner.png"
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
          <div className="absolute right-0 bottom-0 hidden w-44 md:block lg:w-80">
            <img
              src="/assets/images/funnelV2Banner.png"
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default V2Banner;
