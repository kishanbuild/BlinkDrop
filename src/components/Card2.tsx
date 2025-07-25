import { HardDriveUpload, GlobeLock, ScanQrCode, LucideIcon } from 'lucide-react'


type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
}

export default function Component() {
  const features: Feature[] = [
  {
    title: "Instant File Drops",
    description: "Share files across devices in seconds — no sign-up, no waiting.",
    icon: HardDriveUpload
  },
  {
    title: "End-to-End Encryption",
    description: "All transfers are encrypted, ensuring your data stays private and secure.",
    icon: GlobeLock
  },
  {
    title: "Scan & Go",
    description: "Generate a QR code or short link for fast, frictionless sharing on any device.",
    icon: ScanQrCode
  }
]


  return (
    <div className="bg-black flex items-center justify-center p-4 my-32">
      <div className="max-w-full w-full grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((feature, index) => (
          <FeatureCard key={index} {...feature} />
        ))}
      </div>
    </div>
  )
}

function FeatureCard({ title, description, icon: Icon }: Feature) {
  return (
    <div
      className="relative overflow-hidden rounded-lg h-40 transition-transform transform hover:scale-105 duration-300 ease-in-out bg-gradient-to-b from-blue-500/20 to-transparent p-6 bg-secondary/20 backdrop-blur-xl"
    >
      <div className="absolute inset-0" style={{
  backgroundImage: `
    radial-gradient(circle, rgba(255,0,128,0.2) 1px, transparent 1px),
    radial-gradient(circle, rgba(0,255,200,0.2) 1px, transparent 1px)
  `,
  backgroundPosition: '0 0, 10px 10px',
  backgroundSize: '20px 20px',
}} />
      <div className="relative h-full flex items-center justify-between z-10">
        <div className="flex items-center space-x-4">
          <Icon className="text-blue-400 w-32 h-32" />
          <div>
            <h3 className="text-lg md:text-xl font-semibold text-white mb-1">{title}</h3>
            <p className="text-blue-300 text-sm md:text-base">{description}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
