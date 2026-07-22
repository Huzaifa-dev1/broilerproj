import heroVideo from "../../assets/vid.mp4";

export default function BackVideo() {
  return (
    <>
      <video
        className="absolute inset-0 w-full h-full object-cover"
        src={heroVideo}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      />

      {/* lighter overlay (not too dark) */}
      <div className="absolute inset-0 bg-black/35" />

      {/* soft gradient for readability (top darker, bottom lighter) */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-transparent" />

    </>
  );
}
