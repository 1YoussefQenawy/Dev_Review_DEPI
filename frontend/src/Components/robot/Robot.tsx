import { DotLottieReact } from "@lottiefiles/dotlottie-react";

function Robot() {
  return (
    <div className="robot">
      <DotLottieReact
        src="/hero.lottie"
        autoplay
        loop
      />
    </div>
  );
}

export default Robot;