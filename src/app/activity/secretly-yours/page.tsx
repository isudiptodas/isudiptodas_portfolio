
"use client";

import { useState } from "react";
import Link from "next/link";

type EncryptionMethod = "emoji" | "ascii" | "numbers" | "caesar" | "cute";

const methods: {
  id: EncryptionMethod;
  name: string;
  description: string;
  symbol: string;
}[] = [
  {
    id: "emoji",
    name: "Emoji Code",
    description: "Turn encrypted data into emojis",
    symbol: "💗",
  },
  {
    id: "ascii",
    name: "ASCII Art",
    description: "Hide your message in pixel patterns",
    symbol: "▦",
  },
  {
    id: "numbers",
    name: "Numbers",
    description: "Convert everything into numbers",
    symbol: "123",
  },
  {
    id: "caesar",
    name: "Caesar Cipher",
    description: "A classic shifted alphabet code",
    symbol: "↻",
  },
  {
    id: "cute",
    name: "Cute Phrases",
    description: "A secret language of little words",
    symbol: "♡",
  },
];

const emojis = [
  "😀", "🥰", "😍", "😘",
  "😚", "💗", "💕", "💖",
  "💘", "💝", "🌸", "🌷",
  "🦋", "🌙", "⭐", "✨",
];

const firstWords = [
  "little", "sweet", "lovely", "happy",
  "tiny", "soft", "dreamy", "gentle",
  "sunny", "magic", "pretty", "golden",
  "warm", "dear", "shiny", "cozy",
];

const secondWords = [
  "love", "heart", "kiss", "hug",
  "moon", "star", "flower", "smile",
  "dream", "soul", "rose", "wish",
  "angel", "cloud", "charm", "bliss",
];

const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeData(bytes: Uint8Array, method: EncryptionMethod) {
  switch (method) {
    case "emoji":
      return Array.from(bytes)
        .map((byte) => emojis[byte >> 4] + emojis[byte & 15])
        .join("");

    case "ascii":
      return Array.from(bytes)
        .map((byte) => byte.toString(2).padStart(8, "0")
          .replace(/1/g, "█")
          .replace(/0/g, "░"))
        .join(" ");

    case "numbers":
      return Array.from(bytes).join(".");

    case "caesar":
      return bytesToBase64(bytes)
        .split("")
        .map((char) => {
          const index = BASE64.indexOf(char);
          return index === -1
            ? char
            : BASE64[(index + 3) % BASE64.length];
        })
        .join("");

    case "cute":
      return Array.from(bytes)
        .map((byte) => {
          const first = firstWords[byte >> 4];
          const second = secondWords[byte & 15];
          return `${first}~${second}`;
        })
        .join(" ");
  }
}

function decodeData(value: string, method: EncryptionMethod) {
  switch (method) {
    case "emoji": {
      const chars = Array.from(value);
      if (chars.length % 2 !== 0) throw new Error("Invalid emoji code.");

      const bytes: number[] = [];

      for (let i = 0; i < chars.length; i += 2) {
        const first = emojis.indexOf(chars[i]);
        const second = emojis.indexOf(chars[i + 1]);

        if (first === -1 || second === -1) {
          throw new Error("Invalid emoji code.");
        }

        bytes.push((first << 4) | second);
      }

      return new Uint8Array(bytes);
    }

    case "ascii": {
      const groups = value.split(" ").filter(Boolean);

      return new Uint8Array(
        groups.map((group) => {
          if (!/^[█░]{8}$/.test(group)) {
            throw new Error("Invalid ASCII code.");
          }

          return parseInt(
            group.replace(/█/g, "1").replace(/░/g, "0"),
            2
          );
        })
      );
    }

    case "numbers": {
      if (!value) return new Uint8Array();

      const numbers = value.split(".").map(Number);

      if (
        numbers.some(
          (number) =>
            !Number.isInteger(number) ||
            number < 0 ||
            number > 255
        )
      ) {
        throw new Error("Invalid number code.");
      }

      return new Uint8Array(numbers);
    }

    case "caesar": {
      const decoded = value
        .split("")
        .map((char) => {
          const index = BASE64.indexOf(char);
          return index === -1
            ? char
            : BASE64[(index - 3 + 64) % 64];
        })
        .join("");

      return base64ToBytes(decoded);
    }

    case "cute": {
      if (!value) return new Uint8Array();

      const phrases = value.split(" ");

      return new Uint8Array(
        phrases.map((phrase) => {
          const [first, second] = phrase.split("~");

          const firstIndex = firstWords.indexOf(first);
          const secondIndex = secondWords.indexOf(second);

          if (
            firstIndex === -1 ||
            secondIndex === -1 ||
            phrase.split("~").length !== 2
          ) {
            throw new Error("Invalid cute phrase code.");
          }

          return (firstIndex << 4) | secondIndex;
        })
      );
    }
  }
}


async function deriveKey(password: string, salt: Uint8Array) {
  const encoder = new TextEncoder();

  const passwordKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const safeSalt = new Uint8Array(salt);

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: safeSalt.buffer as ArrayBuffer,
      iterations: 310000,
      hash: "SHA-256",
    },
    passwordKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    ["encrypt", "decrypt"]
  );
}


async function encryptMessage(
  message: string,
  password: string,
  method: EncryptionMethod
) {
  const encoder = new TextEncoder();

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKey(password, salt);

  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    encoder.encode(message)
  );

  const encoded = encodeData(
    new Uint8Array(encrypted),
    method
  );

  return [
    "ACT1",
    method,
    bytesToBase64(salt),
    bytesToBase64(iv),
    encoded,
  ].join("|");
}

async function decryptMessage(
  encryptedMessage: string,
  password: string
) {
  const parts = encryptedMessage.split("|");

  if (parts.length !== 5 || parts[0] !== "ACT1") {
    throw new Error("Invalid encrypted message.");
  }

  const [, method, saltValue, ivValue, encoded] = parts;

  if (
    !["emoji", "ascii", "numbers", "caesar", "cute"].includes(method)
  ) {
    throw new Error("Unknown encryption method.");
  }

  const salt = base64ToBytes(saltValue);
  const iv = base64ToBytes(ivValue);

  const encryptedBytes = decodeData(
    encoded,
    method as EncryptionMethod
  );

  const key = await deriveKey(password, salt);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    encryptedBytes
  );

  return new TextDecoder().decode(decrypted);
}

export default function MessageEncryptionPage() {
  const [message, setMessage] = useState("");
  const [encryptedMessage, setEncryptedMessage] = useState("");
  const [password, setPassword] = useState("");
  const [selectedMethod, setSelectedMethod] =
    useState<EncryptionMethod>("emoji");

  const [decryptInput, setDecryptInput] = useState("");
  const [decryptPassword, setDecryptPassword] = useState("");
  const [decryptedMessage, setDecryptedMessage] = useState("");

  const [encryptLoading, setEncryptLoading] = useState(false);
  const [decryptLoading, setDecryptLoading] = useState(false);

  const [encryptError, setEncryptError] = useState("");
  const [decryptError, setDecryptError] = useState("");
  const [copied, setCopied] = useState("");

  const handleEncrypt = async () => {
    setEncryptError("");
    setEncryptedMessage("");
    setCopied("");

    if (!message.trim()) {
      setEncryptError("Please enter a message first.");
      return;
    }

    if (!password) {
      setEncryptError("Please enter a security password.");
      return;
    }

    if (!crypto.subtle) {
      setEncryptError("Secure encryption requires HTTPS or localhost.");
      return;
    }

    try {
      setEncryptLoading(true);

      const result = await encryptMessage(
        message,
        password,
        selectedMethod
      );

      setEncryptedMessage(result);
    } catch {
      setEncryptError("Something went wrong. Please try again.");
    } finally {
      setEncryptLoading(false);
    }
  };

  const handleDecrypt = async () => {
    setDecryptError("");
    setDecryptedMessage("");

    if (!decryptInput.trim()) {
      setDecryptError("Please enter an encrypted message.");
      return;
    }

    if (!decryptPassword) {
      setDecryptError("Please enter the security password.");
      return;
    }

    try {
      setDecryptLoading(true);

      const result = await decryptMessage(
        decryptInput.trim(),
        decryptPassword
      );

      setDecryptedMessage(result);
    } catch {
      setDecryptError(
        "Unable to decrypt. Check your message and password."
      );
    } finally {
      setDecryptLoading(false);
    }
  };

  const handleCopy = async (value: string, type: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setEncryptError("Unable to copy. Please copy the text manually.");
    }
  };

  return (
    <main className="min-h-screen bg-[#080808] text-white selection:bg-orange-500/30 selection:text-orange-200">
      <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:px-12 lg:py-20 ">

        {/* Header */}

        <header className="mb-14">
           <Link
                    href="/activity"
                    className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                >
                    ← ALL ACTIVITIES
                </Link>

          <div className="mt-7">

            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Message{" "}
              <span className="text-orange-500">Encryption.</span>
            </h1>

          </div>
        </header>

        {/* Encryption and Decryption */}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-7">

          {/* Encrypt Section */}

          <section className="min-w-0 rounded-2xl border border-white/[0.09] bg-[#101010] p-5 sm:p-7">

            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl text-orange-500">↗</span>
                  <h2 className="text-xl font-semibold">Encrypt</h2>
                </div>
                <p className="text-xs text-white/40">
                  Turn your words into a secret message.
                </p>
              </div>

              <span className="rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-[10px] uppercase tracking-wider text-orange-400">
                Lock
              </span>
            </div>

            {/* Message Input */}

            <label className="mb-3 block text-sm text-white/70">
              Your message
            </label>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write something special here..."
              className="min-h-[160px] w-full resize-y rounded-xl border border-white/10 bg-[#080808] p-4 text-sm leading-7 text-white outline-none transition placeholder:text-white/20 focus:border-orange-500/50"
            />

            <div className="mt-2 flex justify-between text-[11px] text-white/30">
              <span>Your message stays in this browser.</span>
              <span>{message.length} characters</span>
            </div>

            {/* Encryption Methods */}

            <div className="mt-7">
              <label className="mb-3 block text-sm text-white/70">
                Choose your encryption style
              </label>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {methods.map((method) => {
                  const active = selectedMethod === method.id;

                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`min-w-0 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-orange-500/70 bg-orange-500/10"
                          : "border-white/[0.08] bg-[#080808] hover:border-white/20"
                      }`}
                    >
                      <div className="mb-2 text-xl text-orange-400">
                        {method.symbol}
                      </div>

                      <div
                        className={`text-xs font-medium ${
                          active ? "text-orange-400" : "text-white/80"
                        }`}
                      >
                        {method.name}
                      </div>

                      <div className="mt-1 text-[10px] leading-4 text-white/35">
                        {method.description}
                      </div>

                      {active && (
                        <div className="mt-2 text-[9px] uppercase tracking-wider text-orange-400">
                          Selected ✓
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Password */}

            <div className="mt-7">
              <label className="mb-3 block text-sm text-white/70">
                Security password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secret password..."
                autoComplete="new-password"
                className="w-full rounded-xl border border-white/10 bg-[#080808] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-orange-500/50"
              />

              <p className="mt-2 text-[11px] leading-5 text-white/30">
                The receiver will need this password to unlock your message.
              </p>
            </div>

            {encryptError && (
              <p className="mt-4 text-xs text-red-400">
                {encryptError}
              </p>
            )}

            {/* Encrypt Button */}

            <button
              type="button"
              onClick={handleEncrypt}
              disabled={encryptLoading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-4 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {encryptLoading ? (
                "Encrypting..."
              ) : (
                <>
                  Encrypt Message <span>→</span>
                </>
              )}
            </button>

            {/* Encrypted Output */}

            {encryptedMessage && (
              <div className="mt-6 rounded-xl border border-orange-500/20 bg-orange-500/[0.04] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-orange-400">
                    Your encrypted message
                  </span>

                  <span className="text-[10px] text-white/30">
                    {methods.find((m) => m.id === selectedMethod)?.name}
                  </span>
                </div>

                <div className="max-h-[250px] overflow-y-auto break-all rounded-lg bg-black/50 p-3 text-xs leading-7 text-white/70">
                  {encryptedMessage}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(encryptedMessage, "encrypted")
                  }
                  className="mt-4 w-full rounded-lg border border-orange-500/30 py-3 text-xs font-medium text-orange-400 transition hover:bg-orange-500/10"
                >
                  {copied === "encrypted"
                    ? "Copied successfully ✓"
                    : "Copy Encrypted Message"}
                </button>
              </div>
            )}
          </section>

          {/* Decrypt Section */}

          <section className="min-w-0 rounded-2xl border border-white/[0.09] bg-[#101010] p-5 sm:p-7">

            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl text-orange-500">↙</span>
                  <h2 className="text-xl font-semibold">Decrypt</h2>
                </div>

                <p className="text-xs text-white/40">
                  Bring a secret message back to life.
                </p>
              </div>

              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] uppercase tracking-wider text-white/50">
                Unlock
              </span>
            </div>

            {/* Encrypted Message Input */}

            <label className="mb-3 block text-sm text-white/70">
              Encrypted message
            </label>

            <textarea
              value={decryptInput}
              onChange={(e) => setDecryptInput(e.target.value)}
              placeholder="Paste the encrypted message here..."
              className="min-h-[160px] w-full resize-y rounded-xl border border-white/10 bg-[#080808] p-4 text-sm leading-7 text-white outline-none transition placeholder:text-white/20 focus:border-orange-500/50"
            />

            <div className="mt-2 text-[11px] text-white/30">
              No need to select the encryption method.
            </div>

            {/* Automatic Detection */}

            <div className="mt-7 rounded-xl border border-white/[0.07] bg-[#080808] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-lg text-orange-400">
                  ✧
                </div>

                <div>
                  <p className="text-xs font-medium text-white/80">
                    Automatic Detection
                  </p>
                  <p className="mt-1 text-[10px] text-white/35">
                    Encryption format will be detected automatically.
                  </p>
                </div>

                <span className="ml-auto text-xs text-orange-400">
                  Auto
                </span>
              </div>
            </div>

            {/* Decryption Password */}

            <div className="mt-7">
              <label className="mb-3 block text-sm text-white/70">
                Security password
              </label>

              <input
                type="password"
                value={decryptPassword}
                onChange={(e) => setDecryptPassword(e.target.value)}
                placeholder="Enter the secret password..."
                autoComplete="off"
                className="w-full rounded-xl border border-white/10 bg-[#080808] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-orange-500/50"
              />

              <p className="mt-2 text-[11px] leading-5 text-white/30">
                Enter the same password used to encrypt the message.
              </p>
            </div>

            {decryptError && (
              <p className="mt-4 text-xs text-red-400">
                {decryptError}
              </p>
            )}

            {/* Decrypt Button */}

            <button
              type="button"
              onClick={handleDecrypt}
              disabled={decryptLoading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 px-5 py-4 text-sm font-semibold text-orange-400 transition hover:bg-orange-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {decryptLoading ? (
                "Decrypting..."
              ) : (
                <>
                  Decrypt Message <span>→</span>
                </>
              )}
            </button>

            {/* Decrypted Output */}

            {decryptedMessage !== "" && (
              <div className="mt-6 rounded-xl border border-orange-500/20 bg-orange-500/[0.04] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-orange-400">
                    Original message
                  </span>

                  <span className="text-[10px] text-white/30">
                    Unlocked ✓
                  </span>
                </div>

                <div className="max-h-[250px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-black/50 p-3 text-sm leading-7 text-white/80">
                  {decryptedMessage}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(decryptedMessage, "decrypted")
                  }
                  className="mt-4 w-full rounded-lg border border-orange-500/30 py-3 text-xs font-medium text-orange-400 transition hover:bg-orange-500/10"
                >
                  {copied === "decrypted"
                    ? "Copied successfully ✓"
                    : "Copy Original Message"}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
