export default function Solution() {
    return (
        <section
            className="relative min-h-screen px-5 sm:px-8 overflow-hidden flex flex-col justify-center"
            style={{
                background: "radial-gradient(ellipse at 70% 30%, #1a3a52 0%, #0D2040 70%)",
            }}
        >
            {/* Satellite background SVG */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <svg
                    viewBox="0 0 800 600"
                    className="w-full h-full"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Satellite illustration */}
                    <circle cx="600" cy="150" r="40" fill="none" stroke="#00d4ff" strokeWidth="2" />
                    <line x1="600" y1="80" x2="600" y2="40" stroke="#00d4ff" strokeWidth="2" />
                    <line x1="600" y1="260" x2="600" y2="300" stroke="#00d4ff" strokeWidth="2" />
                    <line x1="530" y1="150" x2="490" y2="150" stroke="#00d4ff" strokeWidth="2" />
                    <line x1="670" y1="150" x2="710" y2="150" stroke="#00d4ff" strokeWidth="2" />

                    {/* Solar panels */}
                    <rect x="480" y="130" width="40" height="40" fill="none" stroke="#00d4ff" strokeWidth="1.5" opacity="0.6" />
                    <rect x="680" y="130" width="40" height="40" fill="none" stroke="#00d4ff" strokeWidth="1.5" opacity="0.6" />

                    {/* Grid pattern */}
                    <defs>
                        <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#00d4ff" strokeWidth="0.5" opacity="0.3" />
                        </pattern>
                    </defs>
                    <rect width="800" height="600" fill="url(#grid)" />
                </svg>
            </div>

            {/* Grid overlay */}
            <div
                className="pointer-events-none absolute inset-0 opacity-[0.05]"
                style={{
                    backgroundImage:
                        "linear-gradient(#00d4ff 1px, transparent 1px), linear-gradient(90deg, #00d4ff 1px, transparent 1px)",
                    backgroundSize: "60px 60px",
                }}
            />

            {/* Content */}
            <div className="max-w-4xl mx-auto relative z-10 py-16">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4 italic font-fomo mt-5 text-[var(--color-text-secondary)]">Our Solution</h2>
                <p className="text-base sm:text-lg text-gray-200 mb-6">
                    We provide a satellite-powered water intelligence system that detects and predicts thermal anomalies in water bodies using Landsat thermal data and AI-based analysis.
                </p>
                <p className="text-base sm:text-lg text-gray-300 mb-10">
                    Our platform transforms raw satellite imagery into actionable insights for monitoring water temperature, identifying pollution hotspots, and ensuring environmental compliance.
                </p>

                <h3 className="text-xl sm:text-2xl font-semibold mb-6 italic font-fomo text-[var(--color-text-secondary)]">What You Get</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                    <div className="p-6 bg-gradient-to-br from-blue-900/40 to-blue-950/40 rounded-lg border border-blue-500/30 backdrop-blur-sm hover:border-blue-500/60 transition-colors">
                        <h4 className="font-semibold text-lg mb-2 text-blue-200">Real-Time Visibility</h4>
                        <p className="text-gray-300">Water temperature anomalies at your fingertips</p>
                    </div>
                    <div className="p-6 bg-gradient-to-br from-blue-900/40 to-blue-950/40 rounded-lg border border-blue-500/30 backdrop-blur-sm hover:border-blue-500/60 transition-colors">
                        <h4 className="font-semibold text-lg mb-2 text-blue-200">Early Detection</h4>
                        <p className="text-gray-300">Identify thermal pollution hotspots before they escalate</p>
                    </div>
                    <div className="p-6 bg-gradient-to-br from-blue-900/40 to-blue-950/40 rounded-lg border border-blue-500/30 backdrop-blur-sm hover:border-blue-500/60 transition-colors">
                        <h4 className="font-semibold text-lg mb-2 text-blue-200">Compliance Support</h4>
                        <p className="text-gray-300">Geospatial insights for operations and regulations</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
