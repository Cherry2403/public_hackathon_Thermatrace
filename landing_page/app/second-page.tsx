import React from "react";
import "../globals.css";

export default function SecondPage() {
    return (
        <div style={{ position: "relative", width: "100vw", height: "100vh", overflow: "hidden" }}>
            <video
                autoPlay
                loop
                muted
                playsInline
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100vw",
                    height: "100vh",
                    objectFit: "cover",
                    zIndex: 0,
                }}
            >
                <source src="/sat.mp4" type="video/mp4" />
                Your browser does not support the video tag.
            </video>
            <div style={{ position: 'relative', zIndex: 1 }}>
                {/* Your second page content goes here */}
                <h1 style={{ color: 'white', textAlign: 'center', marginTop: '2rem' }}>Second Page</h1>
            </div>
        </div>
    );
}
