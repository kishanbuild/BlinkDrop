import { HardDriveUpload, ShieldCheck, ScanQrCode, LucideIcon } from "lucide-react";

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export default function Cards() {
  const features: Feature[] = [
    {
      title: "Instant ZIP & File Drops",
      description:
        "Drop single files or bundle multi-file folders directly in your browser up to 50 MB—zero sign-up required.",
      icon: HardDriveUpload,
    },
    {
      title: "Client-Side AES-256-GCM",
      description:
        "Payloads and filenames can be encrypted in-browser via Web Crypto with #fragment keys or PBKDF2 passphrases.",
      icon: ShieldCheck,
    },
    {
      title: "Local QR & Short Links",
      description:
        "Generate offline SVG/PNG QR codes and validated short links without leaking URLs to third-party QR generators.",
      icon: ScanQrCode,
    },
  ];

  return (
    <div className="bg-transparent flex items-center justify-center py-6">
      <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-5">
        {features.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </div>
    </div>
  );
}

function FeatureCard({ title, description, icon: Icon }: Feature) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 transition-transform duration-300 ease-out hover:-translate-y-1 bg-gradient-to-b from-blue-500/15 to-neutral-950/90 p-5 backdrop-blur-xl">
      <div
        className="absolute inset-0 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(circle, rgba(96,165,250,0.18) 1px, transparent 1px),
            radial-gradient(circle, rgba(16,185,129,0.12) 1px, transparent 1px)
          `,
          backgroundPosition: "0 0, 10px 10px",
          backgroundSize: "20px 20px",
        }}
      />
      <div className="relative z-10 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/10 text-blue-400">
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white mb-1">
            {title}
          </h3>
          <p className="text-blue-200/80 text-xs sm:text-sm leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
