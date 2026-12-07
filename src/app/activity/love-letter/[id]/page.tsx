
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FiHeart, FiLock } from "react-icons/fi";
import { LetterThemeDecoration } from "../LetterTheme";

type LetterData = {
  html: string;
  text?: string;
  pageColor?: string;
  textColor?: string;
  theme?: string;
  themeSeed?: number;
  fontSize?: number;
  fontFamily?: string;
  font?: string;
};

type ApiResponse = {
  ciphertext: string;
  iv: string;
  expiresAt: number;
};

const fonts: Record<string, string> = {
  Lora: '"Lora", serif',
  "Cormorant Garamond": '"Cormorant Garamond", serif',
  "Playfair Display": '"Playfair Display", serif',
  Merriweather: '"Merriweather", serif',
  Caveat: '"Caveat", cursive',
  "Great Vibes": '"Great Vibes", cursive',
  Poppins: '"Poppins", sans-serif',
};

const googleFontQueries: Record<string, string> = {
  Lora: "family=Lora:ital,wght@0,400..700;1,400..700",
  "Cormorant Garamond":
    "family=Cormorant+Garamond:ital,wght@0,300..700;1,300..700",
  "Playfair Display":
    "family=Playfair+Display:ital,wght@0,400..900;1,400..900",
  Merriweather:
    "family=Merriweather:ital,opsz,wght@0,18..144,300..900;1,18..144,300..900",
  Caveat: "family=Caveat:wght@400..700",
  "Great Vibes": "family=Great+Vibes",
  Poppins: "family=Poppins:ital,wght@0,100..900;1,100..900",
};

function decodeBase64(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

function sanitizeLetterHTML(html: string) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(html, "text/html");

  const allowedTags = new Set([
    "P",
    "DIV",
    "SPAN",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "UL",
    "OL",
    "LI",
    "BR",
    "BLOCKQUOTE",
  ]);

  const cleanNode = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType !== Node.ELEMENT_NODE) return;

      const element = child as HTMLElement;

      if (
        ["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG"].includes(
          element.tagName,
        )
      ) {
        element.remove();
        return;
      }

      if (element.tagName === "FONT") {
        const color = element.getAttribute("color") || "";
        const span = parsed.createElement("span");

        if (/^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(color)) {
          span.style.color = color;
        }

        span.innerHTML = element.innerHTML;
        element.replaceWith(span);
        cleanNode(span);
        return;
      }

      if (!allowedTags.has(element.tagName)) {
        element.replaceWith(...Array.from(element.childNodes));
        return;
      }

      const color = element.style.color;
      const safeColor =
        /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(
          color,
        )
          ? color
          : "";

      Array.from(element.attributes).forEach((attribute) => {
        element.removeAttribute(attribute.name);
      });

      if (safeColor) element.style.color = safeColor;

      cleanNode(element);
    });
  };

  cleanNode(parsed.body);
  return parsed.body.innerHTML;
}

function loadGoogleFont(fontName: string) {
  return new Promise<void>((resolve, reject) => {
    const query = googleFontQueries[fontName];

    if (!query) {
      reject(new Error("The selected font is not supported."));
      return;
    }

    const href = `https://fonts.googleapis.com/css2?${query}&display=swap`;

    const existingLink = document.querySelector<HTMLLinkElement>(
      `link[data-love-letter-font="${fontName}"]`,
    );

    if (existingLink) {
      if (existingLink.dataset.loaded === "true") {
        resolve();
        return;
      }

      existingLink.addEventListener("load", () => resolve(), {
        once: true,
      });

      existingLink.addEventListener(
        "error",
        () => reject(new Error(`Unable to load ${fontName} from Google Fonts.`)),
        { once: true },
      );

      return;
    }

    const link = document.createElement("link");

    link.rel = "stylesheet";
    link.href = href;
    link.dataset.loveLetterFont = fontName;

    link.onload = () => {
      link.dataset.loaded = "true";
      resolve();
    };

    link.onerror = () => {
      link.remove();
      reject(new Error(`Unable to load ${fontName} from Google Fonts.`));
    };

    document.head.appendChild(link);
  });
}

export default function LoveLetterViewer() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [letter, setLetter] = useState<LetterData | null>(null);
  const [letterHTML, setLetterHTML] = useState("");
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [fontReady, setFontReady] = useState(false);

  const savedFont = letter?.fontFamily || letter?.font || "Lora";

  const fontName =
    Object.keys(fonts).find(
      (name) => name === savedFont || fonts[name] === savedFont,
    ) || "Lora";

  const fontFamily = fonts[fontName];

  const loadLetter = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const keyString = window.location.hash.slice(1);

      if (!keyString) {
        throw new Error("The decryption key is missing from this link.");
      }

      const response = await fetch(`/api/love-letter/${id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to open this letter.");
      }

      const apiData = data as ApiResponse;

      if (Date.now() >= apiData.expiresAt) {
        throw new Error("This letter has expired.");
      }

      const key = await crypto.subtle.importKey(
        "raw",
        decodeBase64(keyString),
        { name: "AES-GCM" },
        false,
        ["decrypt"],
      );

      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decodeBase64(apiData.iv) },
        key,
        decodeBase64(apiData.ciphertext),
      );

      const parsed = JSON.parse(
        new TextDecoder().decode(decrypted),
      ) as LetterData;

      if (!parsed || typeof parsed.html !== "string") {
        throw new Error("This letter contains invalid data.");
      }

      setLetter(parsed);
      setLetterHTML(sanitizeLetterHTML(parsed.html));
      setExpiresAt(apiData.expiresAt);
    } catch (err) {
      console.error("Love letter decryption error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while opening this letter.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadLetter();
  }, [loadLetter]);

  useEffect(() => {
    if (!letter) return;

    let cancelled = false;

    const loadSelectedFont = async () => {
      setFontReady(false);

      try {
        await loadGoogleFont(fontName);

        if (cancelled) return;

        await document.fonts.load(
          `${Number(letter.fontSize) || 18}px ${fontFamily}`,
        );

        await document.fonts.ready;

        if (cancelled) return;

        setFontReady(true);
      } catch (err) {
        console.error("Selected font could not be loaded:", err);

        if (!cancelled) {
          setError(
            `Unable to load the ${fontName} font. Please check your internet connection and try again.`,
          );
        }
      }
    };

    void loadSelectedFont();

    return () => {
      cancelled = true;
    };
  }, [letter, fontName, fontFamily]);

  return (
    <main className="relative flex h-[100svh] min-h-0 flex-col overflow-hidden bg-[#100d13] text-white">
      <div className="pointer-events-none absolute inset-0 print:hidden">
        <div className="absolute left-1/2 top-[-250px] h-[550px] w-[550px] -translate-x-1/2 rounded-full bg-pink-500/[0.09] blur-[130px]" />
        <div className="absolute bottom-[-250px] right-[-100px] h-[450px] w-[450px] rounded-full bg-purple-500/[0.07] blur-[130px]" />
      </div>

      <header className="relative z-10 flex shrink-0 justify-end px-5 py-3 sm:px-10 sm:py-4 print:hidden">
        <div className="flex items-center gap-2 text-xs text-white/40">
          <FiLock /> End-to-end encrypted
        </div>
      </header>

      <section className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-3 pb-3 pt-1 sm:px-5 print:block print:p-0">
        {loading && (
          <div className="flex flex-col items-center gap-4 text-center print:hidden">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 2,
                ease: "linear",
              }}
              className="h-9 w-9 rounded-full border-2 border-pink-300/20 border-t-pink-300"
            />

            <p className="text-sm text-white/50">
              Preparing your letter...
            </p>
          </div>
        )}

        {!loading && error && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md text-center print:hidden"
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-pink-300/20 bg-pink-300/[0.07] text-pink-300">
              <FiHeart size={25} />
            </div>

            <h1 className="text-2xl font-medium">
              Letter unavailable
            </h1>

            <p className="mt-3 text-sm leading-7 text-white/50">
              {error}
            </p>
          </motion.div>
        )}

        {!loading && !error && letter && !opened && (
          <motion.div
            initial={{ opacity: 0, y: 25, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="flex w-full flex-col items-center text-center print:hidden"
          >
            <p className="mb-8 text-xs uppercase tracking-[0.35em] text-pink-200/50">
              Someone has written you a letter
            </p>

            <motion.button
              type="button"
              onClick={() => setOpened(true)}
              whileHover={{ y: -8, scale: 1.025 }}
              whileTap={{ scale: 0.97 }}
              className="group relative h-[190px] w-[290px] sm:h-[230px] sm:w-[360px]"
            >
              <div className="absolute inset-0 rounded-xl border border-pink-200/30 bg-[#e9a9bd] shadow-[0_25px_100px_rgba(238,126,169,0.18)]" />

              <div className="absolute inset-x-0 top-0 h-1/2 rounded-t-xl bg-[#f2bfd0]" />

              <div
                className="absolute inset-x-0 bottom-0 h-0"
                style={{
                  borderLeft: "145px solid transparent",
                  borderRight: "145px solid transparent",
                  borderBottom: "105px solid #d98da8",
                }}
              />

              <div className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-[#b94e79] text-white shadow-lg transition group-hover:scale-110">
                <FiHeart size={23} />
              </div>

              <div className="absolute inset-0 rounded-xl border border-white/20" />
            </motion.button>

            <h1 className="mt-8 text-2xl font-light tracking-wide sm:text-3xl">
              A little something for you
            </h1>

            <p className="mt-3 max-w-sm text-sm leading-7 text-white/45">
              A personal letter is waiting inside. Open it whenever you're ready.
            </p>

            <motion.button
              type="button"
              onClick={() => setOpened(true)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="mt-6 rounded-full bg-[#e9a9bd] px-9 py-3.5 text-sm font-medium text-[#321b27] transition hover:bg-[#f4bfd0]"
            >
              Open your letter
            </motion.button>
          </motion.div>
        )}

        <AnimatePresence>
          {!loading && !error && letter && opened && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex h-full min-h-0 w-full flex-col items-center justify-center print:block"
            >
              <article
                id="love-letter-paper"
                className="relative box-border flex min-h-0 w-auto max-h-full max-w-full flex-col overflow-hidden rounded-2xl shadow-[0_25px_100px_rgba(0,0,0,0.3)] print:shadow-none"
                style={{
                  width: "auto",
                  height: "min(100%, calc(100svh - 110px))",
                  aspectRatio: "210 / 297",
                  backgroundColor: letter.pageColor || "#fff7f8",
                  color: letter.textColor || "#29202a",
                  fontFamily,
                  visibility: fontReady ? "visible" : "hidden",
                }}
              >
                <LetterThemeDecoration
                  theme={letter.theme}
                  seed={letter.themeSeed}
                  color={letter.textColor || "#29202a"}
                  className="z-0"
                />
                <div
                  className="love-letter-content relative z-10 min-h-0 flex-1 whitespace-pre-wrap break-words"
                  style={{
                    padding: "8.5% 9%",
                    fontSize: `${letter.fontSize || 18}px`,
                    lineHeight: 1.65,
                    overflowY: "auto",
                    overflowX: "hidden",
                    overflowWrap: "anywhere",
                    boxSizing: "border-box",
                  }}
                  dangerouslySetInnerHTML={{ __html: letterHTML }}
                />
              </article>

              {expiresAt && (
                <p className="mt-3 shrink-0 text-center text-[10px] text-white/35 print:hidden">
                  This letter is available until{" "}
                  {new Date(expiresAt).toLocaleString()}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <style jsx global>{`
        #love-letter-paper {
          aspect-ratio: 210 / 297;
          flex: 0 1 auto;
        }

        .love-letter-content {
          overflow-wrap: anywhere;
          word-break: normal;
        }

        .love-letter-content p,
        .love-letter-content div {
          max-width: 100%;
        }

        .love-letter-content ul {
          list-style-type: disc;
          padding-left: 1.5em;
        }

        .love-letter-content ol {
          list-style-type: decimal;
          padding-left: 1.5em;
        }

        @media (max-width: 640px) {
          #love-letter-paper {
            height: min(
              calc(100svh - 145px),
              calc((100vw - 24px) * 297 / 210)
            ) !important;
            width: auto !important;
            max-width: calc(100vw - 24px);
            aspect-ratio: 210 / 297 !important;
          }
        }

        @media (min-width: 641px) {
          #love-letter-paper {
            height: min(calc(100svh - 145px), 760px) !important;
            width: min(calc(100vw - 48px), 800px) !important;
            max-width: calc(100vw - 48px);
            aspect-ratio: auto !important;
          }
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }

          html,
          body {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          body * {
            visibility: hidden;
          }

          #love-letter-paper,
          #love-letter-paper * {
            visibility: visible;
          }

          #love-letter-paper {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            aspect-ratio: auto !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          .love-letter-content {
            height: 100% !important;
          }
        }
      `}</style>
    </main>
  );
}
