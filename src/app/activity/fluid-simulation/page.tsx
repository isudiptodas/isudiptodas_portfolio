 "use client";

 import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    FilesetResolver,
    HandLandmarker,
} from "@mediapipe/tasks-vision";

const VERTEX = `#version 300 es
precision highp float;
out vec2 vUv;

void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vUv = p * 0.5;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SPLAT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uState;
uniform vec2 uPoint;
uniform float uRadius;
uniform float uStrength;
uniform float uAspect;

void main() {
    vec4 state = texture(uState, vUv);
    vec2 p = vUv - uPoint;
    p.x *= uAspect;

    float influence = exp(-dot(p, p) / max(uRadius * uRadius, 0.000001));

    // Add both a surface displacement and velocity impulse.
    // This makes small hand movements visible immediately.
    state.r += influence * uStrength * 0.025;
    state.g += influence * uStrength * 1.45;

    fragColor = state;
}`;

const UPDATE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uDt;

void main() {
    vec2 state = texture(uState, vUv).rg;

    float left = texture(uState, vUv - vec2(uTexel.x, 0.0)).r;
    float right = texture(uState, vUv + vec2(uTexel.x, 0.0)).r;
    float top = texture(uState, vUv + vec2(0.0, uTexel.y)).r;
    float bottom = texture(uState, vUv - vec2(0.0, uTexel.y)).r;

    float laplacian = left + right + top + bottom - 4.0 * state.r;
    float velocity = (state.g + laplacian * 28.0 * uDt) * 0.990;
    float height = (state.r + velocity * uDt) * 0.999;

    fragColor = vec4(height, velocity, 0.0, 1.0);
}`;

const DISPLAY = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uState;
uniform sampler2D uVideo;
uniform vec2 uTexel;
uniform vec2 uResolution;
uniform vec2 uVideoResolution;
uniform float uTime;
uniform vec3 uRippleData[20];
uniform int uRippleCount;

void main() {
    // On portrait screens, preserve the full camera frame instead of zoom-cropping it.
    float canvasAspect = uResolution.x / max(uResolution.y, 1.0);
    float videoAspect = uVideoResolution.x / max(uVideoResolution.y, 1.0);
    vec2 videoUv = vUv;
    bool insideVideo = true;

    if (canvasAspect < 1.0 && canvasAspect > videoAspect) {
        float visibleWidth = videoAspect / canvasAspect;
        float margin = (1.0 - visibleWidth) * 0.5;
        insideVideo = vUv.x >= margin && vUv.x <= 1.0 - margin;
        videoUv.x = (vUv.x - margin) / visibleWidth;
    } else if (canvasAspect < 1.0) {
        float visibleHeight = canvasAspect / videoAspect;
        float margin = (1.0 - visibleHeight) * 0.5;
        insideVideo = vUv.y >= margin && vUv.y <= 1.0 - margin;
        videoUv.y = (vUv.y - margin) / visibleHeight;
    } else if (canvasAspect > videoAspect) {
        float visibleHeight = videoAspect / canvasAspect;
        videoUv.y = (vUv.y - (1.0 - visibleHeight) * 0.5) / visibleHeight;
    } else {
        float visibleWidth = canvasAspect / videoAspect;
        videoUv.x = (vUv.x - (1.0 - visibleWidth) * 0.5) / visibleWidth;
    }

    // Mirror the front-facing camera preview.
    videoUv.x = 1.0 - videoUv.x;

    float left = texture(uState, vUv - vec2(uTexel.x, 0.0)).r;
    float right = texture(uState, vUv + vec2(uTexel.x, 0.0)).r;
    float top = texture(uState, vUv + vec2(0.0, uTexel.y)).r;
    float bottom = texture(uState, vUv - vec2(0.0, uTexel.y)).r;
    float height = texture(uState, vUv).r;

    // Analytic expanding wave rings are driven by real detected hand contacts.
    // This is independent of the height-field framebuffer, so a ripple remains
    // visible even if the simulation texture produces a weak gradient.
    vec2 waveDisplacement = vec2(0.0);
    float contactStrength = 0.0;

    for (int i = 0; i < 20; i++) {
        if (i >= uRippleCount) break;

        vec3 ripple = uRippleData[i];
        float age = uTime - ripple.z;
        if (age < 0.0 || age > 2.4) continue;

        vec2 delta = vUv - ripple.xy;
        delta.x *= canvasAspect;
        float distanceFromContact = length(delta);
        float ringRadius = age * 0.23;
        float distanceToRing = distanceFromContact - ringRadius;
        float envelope = exp(-pow(distanceToRing * 20.0, 2.0));
        float oscillation = sin(distanceToRing * 72.0);
        float fade = exp(-age * 1.15);
        float strength = envelope * fade;

        vec2 direction = normalize(delta + vec2(0.00001));
        waveDisplacement += direction * oscillation * strength * 0.024;
        contactStrength = max(contactStrength, strength * 0.72);
    }

    vec2 gradient = vec2(left - right, bottom - top);
    vec2 distortion = gradient * 0.28 + waveDisplacement;

    vec2 warpedUv = videoUv + distortion;
    vec2 redUv = warpedUv + distortion * 0.10;
    vec2 blueUv = warpedUv - distortion * 0.10;

    // The video UV is already mapped into the visible camera frame.
    // Sample the camera directly; do not rely on an undeclared insideVideo flag.
    float r = texture(uVideo, clamp(redUv, 0.001, 0.999)).r;
    float g = texture(uVideo, clamp(warpedUv, 0.001, 0.999)).g;
    float b = texture(uVideo, clamp(blueUv, 0.001, 0.999)).b;
    vec3 original = insideVideo ? vec3(r, g, b) : vec3(0.0);

    // Only hand-generated ripple events create highlights. This removes the
    // static repeating blue grid that was previously visible over the feed.
    float rippleStrength = clamp(
        length(gradient) * 28.0 + abs(height) * 3.0 + contactStrength,
        0.0,
        1.0
    );
    float highlight = clamp(contactStrength * 0.55 + length(waveDisplacement) * 18.0, 0.0, 1.0);
    vec3 color = original + vec3(0.22, 0.38, 0.43) * highlight * 0.10;
    color += vec3(0.08, 0.18, 0.22) * rippleStrength * 0.022;

    fragColor = insideVideo ? vec4(color, 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
}`;

function makeProgram(gl: WebGL2RenderingContext, fragment: string) {
    const compile = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) throw new Error("Shader creation failed");

        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const message = gl.getShaderInfoLog(shader);
            gl.deleteShader(shader);
            throw new Error(message || "Shader compilation failed");
        }

        return shader;
    };

    const vertexShader = compile(gl.VERTEX_SHADER, VERTEX);
    const fragmentShader = compile(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();

    if (!program) throw new Error("Program creation failed");

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const message = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(message || "Program linking failed");
    }

    return program;
}

type Target = {
    texture: WebGLTexture;
    framebuffer: WebGLFramebuffer;
};

function createTarget(
    gl: WebGL2RenderingContext,
    width: number,
    height: number
): Target {
    const texture = gl.createTexture();
    const framebuffer = gl.createFramebuffer();

    if (!texture || !framebuffer) {
        throw new Error("Could not create simulation texture");
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA16F,
        width,
        height,
        0,
        gl.RGBA,
        gl.HALF_FLOAT,
        null
    );

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
    );

    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(framebuffer);
        throw new Error("Incomplete WebGL framebuffer");
    }

    return { texture, framebuffer };
}

function destroyTarget(gl: WebGL2RenderingContext, target?: Target) {
    if (!target) return;
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
}

function WaterSimulation({
    canvasRef,
    videoRef,
    handRef,
    activeRef,
}: {
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
    videoRef: React.RefObject<HTMLVideoElement | null>;
    handRef: React.RefObject<HandLandmarker | null>;
    activeRef: React.RefObject<boolean>;
}) {
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("webgl2", {
            alpha: false,
            antialias: false,
            powerPreference: "high-performance",
        });

        if (!context) {
            console.error("WebGL2 is unavailable");
            return;
        }

        const gl = context;

        if (!gl.getExtension("EXT_color_buffer_float")) {
            console.error("Floating point textures are unavailable");
            return;
        }

        let splatProgram: WebGLProgram;
        let updateProgram: WebGLProgram;
        let displayProgram: WebGLProgram;

        try {
            splatProgram = makeProgram(gl, SPLAT);
            updateProgram = makeProgram(gl, UPDATE);
            displayProgram = makeProgram(gl, DISPLAY);
        } catch (error) {
            console.error("WebGL shader initialization failed:", error);
            return;
        }

        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clearColor(0.012, 0.018, 0.028, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        const videoTexture = gl.createTexture();
        if (!videoTexture) {
            console.error("Could not create camera texture");
            return;
        }

        gl.bindTexture(gl.TEXTURE_2D, videoTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            1,
            1,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array([0, 0, 0, 255])
        );

        let read: Target | undefined;
        let write: Target | undefined;
        let simWidth = 0;
        let simHeight = 0;
        let lastTime = 0;
        let lastVideoTime = -1;
        let previousLandmarks: { x: number; y: number }[] | null = null;
        const rippleEvents: { x: number; y: number; time: number }[] = [];
        let lastMovementRippleTime = 0;
        let hasLoggedHandDetection = false;
        let animationId = 0;

        const resolutionScale = 0.65;

        const uniform = (program: WebGLProgram, name: string) =>
            gl.getUniformLocation(program, name);

        const bindTexture = (texture: WebGLTexture, unit: number) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, texture);
        };

        const draw = (
            program: WebGLProgram,
            target: Target | null,
            callback: () => void
        ) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
            gl.viewport(
                0,
                0,
                target ? simWidth : canvas.width,
                target ? simHeight : canvas.height
            );
            gl.useProgram(program);
            callback();
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const resize = () => {
            const bounds = canvas.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const nextWidth = Math.max(1, Math.floor(bounds.width * dpr));
            const nextHeight = Math.max(1, Math.floor(bounds.height * dpr));

            if (canvas.width === nextWidth && canvas.height === nextHeight && read) {
                return;
            }

            canvas.width = nextWidth;
            canvas.height = nextHeight;

            simWidth = Math.max(128, Math.floor(canvas.width * resolutionScale));
            simHeight = Math.max(128, Math.floor(canvas.height * resolutionScale));

            destroyTarget(gl, read);
            destroyTarget(gl, write);
            read = createTarget(gl, simWidth, simHeight);
            write = createTarget(gl, simWidth, simHeight);

            gl.bindFramebuffer(gl.FRAMEBUFFER, read.framebuffer);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.bindFramebuffer(gl.FRAMEBUFFER, write.framebuffer);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);

            previousLandmarks = null;
        };

        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();

        const splat = (
            x: number,
            y: number,
            radius: number,
            strength: number
        ) => {
            if (!read || !write) return;

            draw(splatProgram, write, () => {
                bindTexture(read!.texture, 0);
                gl.uniform1i(uniform(splatProgram, "uState"), 0);
                gl.uniform2f(uniform(splatProgram, "uPoint"), x, y);
                gl.uniform1f(uniform(splatProgram, "uRadius"), radius);
                gl.uniform1f(uniform(splatProgram, "uStrength"), strength);
                gl.uniform1f(
                    uniform(splatProgram, "uAspect"),
                    canvas.width / Math.max(canvas.height, 1)
                );
            });

            [read, write] = [write, read];
        };

        const simulate = (dt: number) => {
            if (!read || !write) return;

            draw(updateProgram, write, () => {
                bindTexture(read!.texture, 0);
                gl.uniform1i(uniform(updateProgram, "uState"), 0);
                gl.uniform2f(
                    uniform(updateProgram, "uTexel"),
                    1 / simWidth,
                    1 / simHeight
                );
                gl.uniform1f(uniform(updateProgram, "uDt"), dt);
            });

            [read, write] = [write, read];
        };

        const uploadVideoFrame = (video: HTMLVideoElement) => {
            if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

            bindTexture(videoTexture, 1);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                video
            );
        };

        const addRippleEvent = (x: number, y: number, time: number) => {
            rippleEvents.push({ x, y, time: time * 0.001 });
            if (rippleEvents.length > 12) rippleEvents.shift();
        };

        const trackHands = (video: HTMLVideoElement, time: number) => {
            const landmarker = handRef.current;
            if (
                !landmarker ||
                video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
                video.currentTime === lastVideoTime
            ) {
                return;
            }

            lastVideoTime = video.currentTime;

            try {
                const result = landmarker.detectForVideo(video, time);
                const hands = result.landmarks || [];

                if (hands.length && !hasLoggedHandDetection) {
                    console.info("MediaPipe hand detected. Water ripple input is active.");
                    hasLoggedHandDetection = true;
                }

                if (!hands.length) {
                    previousLandmarks = null;
                    return;
                }

                const landmarks = hands[0];
                const handedness = result.handedness?.[0]?.[0]?.categoryName;

                if (!handedness || landmarks.length < 21) {
                    previousLandmarks = null;
                    return;
                }

                // Reject the back and edge of the hand using palm landmark order.
                // The raw camera frame is not mirrored, so MediaPipe's handedness
                // label is opposite to the physical hand shown in the preview.
                const wrist = landmarks[0];
                const indexBase = landmarks[5];
                const pinkyBase = landmarks[17];
                const ax = indexBase.x - wrist.x;
                const ay = indexBase.y - wrist.y;
                const bx = pinkyBase.x - wrist.x;
                const by = pinkyBase.y - wrist.y;
                const palmCross = ax * by - ay * bx;
                const palmScale = Math.hypot(ax, ay) * Math.hypot(bx, by);
                const palmOrientation = palmScale > 0 ? palmCross / palmScale : 0;
                const expectedFacingSign = handedness === "Left" ? 1 : -1;
                const palmFacingCamera = palmOrientation * expectedFacingSign > 0.24;

                if (!palmFacingCamera) {
                    previousLandmarks = null;
                    return;
                }

                const current = landmarks.map((point) => ({
                    x: 1 - point.x,
                    y: 1 - point.y,
                }));

                const palmIds = [0, 5, 9, 13, 17];
                const palmNow = palmIds.reduce(
                    (sum, id) => ({
                        x: sum.x + current[id].x / palmIds.length,
                        y: sum.y + current[id].y / palmIds.length,
                    }),
                    { x: 0, y: 0 }
                );

                if (previousLandmarks) {
                    const palmPrevious = palmIds.reduce(
                        (sum, id) => ({
                            x: sum.x + previousLandmarks![id].x / palmIds.length,
                            y: sum.y + previousLandmarks![id].y / palmIds.length,
                        }),
                        { x: 0, y: 0 }
                    );

                    const palmSpeed = Math.hypot(
                        palmNow.x - palmPrevious.x,
                        palmNow.y - palmPrevious.y
                    );

                    let strongestTip: { x: number; y: number; speed: number } | null = null;

                    for (const id of [4, 8, 12, 16, 20]) {
                        const point = current[id];
                        const previous = previousLandmarks[id];
                        const speed = Math.hypot(
                            point.x - previous.x,
                            point.y - previous.y
                        );

                        if (speed > 0.0022 && (!strongestTip || speed > strongestTip.speed)) {
                            strongestTip = { x: point.x, y: point.y, speed };
                        }
                    }

                    const palmIsMoving = palmSpeed > 0.0015;
                    const tipIsMoving = Boolean(strongestTip);

                    // A stationary hand produces no new impulses. Only the
                    // strongest moving contact creates a ripple, avoiding scatter.
                    if (
                        (palmIsMoving || tipIsMoving) &&
                        time - lastMovementRippleTime > 75
                    ) {
                        const contact = palmIsMoving
                            ? { x: palmNow.x, y: palmNow.y, speed: palmSpeed }
                            : strongestTip!;

                        addRippleEvent(contact.x, contact.y, time);
                        splat(
                            contact.x,
                            contact.y,
                            palmIsMoving ? 0.075 : 0.038,
                            Math.min(0.16 + contact.speed * 4.0, 0.62)
                        );

                        lastMovementRippleTime = time;
                    }
                }

                previousLandmarks = current;
            } catch (error) {
                console.error("Hand tracking error:", error);
            }
        };

        const render = (time: number) => {
            const video = videoRef.current;
            if (!video || !activeRef.current || !read || !write) return;

            const dt = lastTime
                ? Math.min((time - lastTime) / 1000, 0.025)
                : 1 / 60;
            lastTime = time;

            trackHands(video, time);
            uploadVideoFrame(video);
            simulate(dt);

            if (video.videoWidth && video.videoHeight) {
                draw(displayProgram, null, () => {
                    bindTexture(read!.texture, 0);
                    bindTexture(videoTexture, 1);

                    gl.uniform1i(uniform(displayProgram, "uState"), 0);
                    gl.uniform1i(uniform(displayProgram, "uVideo"), 1);
                    gl.uniform2f(
                        uniform(displayProgram, "uTexel"),
                        1 / simWidth,
                        1 / simHeight
                    );
                    gl.uniform2f(
                        uniform(displayProgram, "uResolution"),
                        canvas.width,
                        canvas.height
                    );
                    gl.uniform2f(
                        uniform(displayProgram, "uVideoResolution"),
                        video.videoWidth,
                        video.videoHeight
                    );
                    gl.uniform1f(
                        uniform(displayProgram, "uTime"),
                        time * 0.001
                    );

                    const activeRipples = rippleEvents.filter(
                        (ripple) => time * 0.001 - ripple.time < 2.4
                    );
                    const rippleData = new Float32Array(20 * 3);
                    activeRipples.forEach((ripple, index) => {
                        rippleData[index * 3] = ripple.x;
                        rippleData[index * 3 + 1] = ripple.y;
                        rippleData[index * 3 + 2] = ripple.time;
                    });
                    gl.uniform3fv(
                        uniform(displayProgram, "uRippleData[0]"),
                        rippleData
                    );
                    gl.uniform1i(
                        uniform(displayProgram, "uRippleCount"),
                        activeRipples.length
                    );
                });
            }
        };

        const animate = (time: number) => {
            animationId = requestAnimationFrame(animate);

            if (!activeRef.current) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                gl.viewport(0, 0, canvas.width, canvas.height);
                gl.clearColor(0.012, 0.018, 0.028, 1.0);
                gl.clear(gl.COLOR_BUFFER_BIT);
                lastTime = 0;
                lastVideoTime = -1;
                previousLandmarks = null;
                rippleEvents.length = 0;
                lastMovementRippleTime = 0;
                hasLoggedHandDetection = false;
                return;
            }

            render(time);
        };

        animationId = requestAnimationFrame(animate);

        return () => {
            cancelAnimationFrame(animationId);
            observer.disconnect();
            destroyTarget(gl, read);
            destroyTarget(gl, write);
            gl.deleteTexture(videoTexture);
            gl.deleteProgram(splatProgram);
            gl.deleteProgram(updateProgram);
            gl.deleteProgram(displayProgram);
            if (vao) gl.deleteVertexArray(vao);
        };
    }, [canvasRef, videoRef, handRef, activeRef]);

    return null;
}

export default function FluidSimulationPage() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const handRef = useRef<HandLandmarker | null>(null);
    const activeRef = useRef(false);

    const cameraStreamRef = useRef<MediaStream | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef(0);
    const elapsedRef = useRef(0);

    const [cameraOn, setCameraOn] = useState(false);
    const [loading, setLoading] = useState(false);
    const [recording, setRecording] = useState(false);
    const [paused, setPaused] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [error, setError] = useState("");

    const startCamera = useCallback(async () => {
        let stream: MediaStream | null = null;

        try {
            setError("");
            setLoading(true);

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error("Camera access is unavailable.");
            }

            const mobileDevice =
                /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
                (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
                window.matchMedia("(pointer: coarse)").matches;

            stream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: {
                    facingMode: { ideal: "user" },
                    aspectRatio: { ideal: mobileDevice ? 9 / 16 : 16 / 9 },
                    width: { ideal: mobileDevice ? 720 : 1280 },
                    height: { ideal: mobileDevice ? 1280 : 720 },
                    frameRate: { ideal: 30 },
                },
            });

            cameraStreamRef.current = stream;

            const cameraTrack = stream.getVideoTracks()[0];
            const cameraCapabilities = cameraTrack?.getCapabilities();
            if (cameraTrack && cameraCapabilities && "zoom" in cameraCapabilities) {
                const zoomRange = (cameraCapabilities as MediaTrackCapabilities & {
                    zoom?: { min: number; max: number };
                }).zoom;
                if (zoomRange && zoomRange.min <= 1 && zoomRange.max >= 1) {
                    await cameraTrack.applyConstraints({
                        advanced: [{ zoom: 1 } as MediaTrackConstraintSet],
                    });
                }
            }

            const video = videoRef.current;
            if (!video) throw new Error("Camera video element is unavailable.");

            video.srcObject = stream;
            await video.play();
            const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");

            const options = {
                baseOptions: {
                    modelAssetPath:
                        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                },
                runningMode: "VIDEO" as const,
                numHands: 2,
                minHandDetectionConfidence: 0.55,
                minHandPresenceConfidence: 0.55,
                minTrackingConfidence: 0.55,
            };

            let landmarker: HandLandmarker;

            try {
                landmarker = await HandLandmarker.createFromOptions(vision, {
                    ...options,
                    baseOptions: {
                        ...options.baseOptions,
                        delegate: "GPU",
                    },
                });
            } catch (gpuError) {
                console.warn("GPU hand tracking initialization failed. Trying CPU.", gpuError);
                landmarker = await HandLandmarker.createFromOptions(vision, {
                    ...options,
                    baseOptions: {
                        ...options.baseOptions,
                        delegate: "CPU",
                    },
                });
            }

            handRef.current = landmarker;
            activeRef.current = true;
            setCameraOn(true);
        } catch (err: unknown) {
            console.error("FLUID SIMULATION INITIALIZATION ERROR:", err);

            const message =
                err instanceof Error
                    ? err.message
                    : err instanceof Event
                        ? `Resource loading failed: ${err.type}. Check the Network tab for failed requests.`
                        : String(err);

            setError(message);
            activeRef.current = false;
            handRef.current?.close();
            handRef.current = null;
            stream?.getTracks().forEach((track) => track.stop());
            cameraStreamRef.current = null;

            if (videoRef.current) {
                videoRef.current.pause();
                videoRef.current.srcObject = null;
                videoRef.current.load();
            }
        } finally {
            setLoading(false);
        }
    }, []);

    const stopCamera = useCallback(() => {
        activeRef.current = false;

        // Ending the experience also ends and saves any active recording.
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") {
            recorder.stop();
        }

        handRef.current?.close();
        handRef.current = null;
        cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
        cameraStreamRef.current = null;

        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.srcObject = null;
            videoRef.current.load();
        }

        setCameraOn(false);
        if (!recorder || recorder.state === "inactive") {
            setRecording(false);
            setPaused(false);
            setElapsed(0);
            elapsedRef.current = 0;
        }
    }, []);

    const startRecording = useCallback(() => {
        try {
            setError("");

            const canvas = canvasRef.current;
            if (!canvas || !cameraOn) {
                throw new Error("Start the camera before recording.");
            }

            if (typeof canvas.captureStream !== "function") {
                throw new Error("Canvas recording is not supported in this browser.");
            }

            const stream = canvas.captureStream(30);
            const mimeType = [
                "video/webm;codecs=vp9",
                "video/webm;codecs=vp8",
                "video/webm",
            ].find((type) => MediaRecorder.isTypeSupported(type));

            const recorder = new MediaRecorder(
                stream,
                mimeType ? { mimeType } : undefined
            );

            chunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) chunksRef.current.push(event.data);
            };

            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, {
                    type: recorder.mimeType || "video/webm",
                });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");

                link.href = url;
                link.download = `fluid-simulation-${Date.now()}.webm`;
                link.click();

                window.setTimeout(() => URL.revokeObjectURL(url), 2000);
                stream.getTracks().forEach((track) => track.stop());
                recorderRef.current = null;
                setRecording(false);
                setPaused(false);
                setElapsed(0);
                elapsedRef.current = 0;
            };

            recorderRef.current = recorder;
            recorder.start(1000);
            timerRef.current = Date.now();
            elapsedRef.current = 0;
            setElapsed(0);
            setRecording(true);
            setPaused(false);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : "Camera recording could not be started.");
        }
    }, [cameraOn]);

    const pauseRecording = useCallback(() => {
        const recorder = recorderRef.current;
        if (!recorder) return;

        if (recorder.state === "recording") {
            elapsedRef.current += Math.floor(
                (Date.now() - timerRef.current) / 1000
            );
            recorder.pause();
            setPaused(true);
        } else if (recorder.state === "paused") {
            timerRef.current = Date.now();
            recorder.resume();
            setPaused(false);
        }
    }, []);

    const stopRecording = useCallback(() => {
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") recorder.stop();
    }, []);

    useEffect(() => {
        if (!recording || paused) return;

        const interval = window.setInterval(() => {
            setElapsed(
                elapsedRef.current +
                Math.floor((Date.now() - timerRef.current) / 1000)
            );
        }, 250);

        return () => window.clearInterval(interval);
    }, [recording, paused]);

    useEffect(() => {
        return () => {
            activeRef.current = false;

            if (recorderRef.current?.state !== "inactive") {
                recorderRef.current?.stop();
            }

            handRef.current?.close();
            cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
    };

    return (
        <main className="min-h-screen w-full bg-[#080808] px-4 py-6 text-white select-none sm:px-6 sm:py-8">
            <video
                ref={videoRef}
                id="fluid-camera"
                autoPlay
                muted
                playsInline
                className="pointer-events-none absolute h-px w-px opacity-0"
            />

            <div className="mx-auto flex w-full max-w-6xl flex-col items-center">
                <div className="mb-8 flex w-full items-center justify-between">
                    <Link
                        href="/activity"
                        className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                    >
                        ← ALL ACTIVITIES
                    </Link>
                </div>

                <header className="mb-7 flex w-full items-center justify-center">
                    <h1 className="mt-2 font-Hatton-Medium text-xl tracking-tight md:text-2xl">
                        Fluid Simulation<span className="text-cyan-300">.</span>
                    </h1>
                </header>

                <section className="flex w-full flex-col items-center">
                    <div
                        className="relative aspect-[9/16] w-full max-w-[min(100%,520px)] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_24px_80px_rgba(0,0,0,0.4)] sm:rounded-3xl min-[1200px]:aspect-video min-[1200px]:max-w-5xl"
                    >
                        <canvas
                            ref={canvasRef}
                            className="absolute inset-0 h-full w-full"
                        />

                        <WaterSimulation
                            canvasRef={canvasRef}
                            videoRef={videoRef}
                            handRef={handRef}
                            activeRef={activeRef}
                        />

                        {!cameraOn && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 px-5 text-center">
                                <p className="text-[10px] uppercase tracking-[0.3em] text-cyan-200/65">
                                    Touch the invisible surface
                                </p>
                                <h2 className="mt-4 text-4xl font-light tracking-[-0.06em] sm:text-6xl">
                                    Water without <span className="text-cyan-200">water.</span>
                                </h2>
                                <p className="mt-4 max-w-md text-xs leading-6 text-white/40 sm:text-sm">
                                    Move your hands in front of the camera and watch the water respond.
                                </p>
                                <button
                                    onClick={startCamera}
                                    disabled={loading}
                                    className="mt-7 cursor-pointer rounded-full bg-white px-7 py-3 text-sm font-medium text-black transition hover:bg-cyan-100 disabled:opacity-50"
                                >
                                    {loading ? "Initializing..." : "Start experience"}
                                </button>
                            </div>
                        )}

                        {cameraOn && (
                            <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center sm:bottom-5">
                                <p className="inline-block rounded-full bg-black/35 px-4 py-2 text-[10px] tracking-wide text-white/75 backdrop-blur-md sm:text-xs">
                                    Move your palm and fingers to disturb the water
                                </p>
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="mt-4 w-full max-w-5xl rounded-xl border border-red-400/20 bg-red-950/70 px-4 py-3 text-center text-xs text-red-200">
                            {error}
                        </div>
                    )}

                    <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-3">
                        {cameraOn && (
                            <>
                                <button
                                    onClick={stopCamera}
                                    className="rounded-full cursor-pointer border border-white/15 bg-white/5 px-5 py-3 text-xs text-white/75 transition hover:bg-white/10"
                                >
                                    End experience
                                </button>

                                {!recording && (
                                    <button
                                        onClick={startRecording}
                                        className="flex items-center cursor-pointer gap-2 rounded-full bg-white px-6 py-3 text-xs font-medium text-black transition hover:bg-cyan-100"
                                    >
                                        <span className="h-2 w-2 rounded-full bg-red-500" />
                                        Record camera
                                    </button>
                                )}
                            </>
                        )}

                        {recording && (
                            <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2">
                                <span
                                    className={`h-2 w-2 rounded-full ${paused ? "bg-yellow-400" : "animate-pulse bg-red-500"}`}
                                />
                                <span className="font-mono text-sm tabular-nums">
                                    {formatTime(elapsed)}
                                </span>
                                <span className="text-[10px] uppercase text-white/45">
                                    {paused ? "Paused" : "Recording"}
                                </span>
                                <button
                                    onClick={pauseRecording}
                                    title={paused ? "Resume" : "Pause"}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                                >
                                    {paused ? "▶" : "Ⅱ"}
                                </button>
                                <button
                                    onClick={stopRecording}
                                    title="Stop and save"
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 hover:bg-red-400"
                                >
                                    <span className="h-3 w-3 rounded-sm bg-white" />
                                </button>
                            </div>
                        )}
                    </div>

                    {cameraOn && !recording && (
                        <p className="mt-4 text-center text-[10px] tracking-wide text-white/30">
                            Your camera stays private. Only the camera view and water effect are recorded.
                        </p>
                    )}
                </section>
            </div>
        </main>
    );
}
