import { GitHubLogoIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import AnimatedShinyText from "@/components/ui/animated-shiny-text";

export function AnimatedShinyTextDemo() {
  return (
    <div
      className={cn(
        "backdrop-blur-xl group flex items-center space-x-2 rounded-full border border-white/10 bg-neutral-950/80 text-sm whitespace-nowrap px-4 py-2 text-white transition-all ease-in-out hover:cursor-pointer hover:bg-neutral-800"
      )}
    >
      <GitHubLogoIcon className="w-4 h-4 text-gray-300" />
      <AnimatedShinyText className="inline-flex items-center transition ease-out text-white/75 hover:duration-300 hover:text-white">
        <span>created by @thekishandev</span>
      </AnimatedShinyText>
    </div>
  );
}
