import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "isudiptodas | Photography",
    description: "View a wide range of photography collection of Sudipto Das",
    creator: 'Sudipto Das',
    keywords: ['photography', 'street photography', 'cinematic']
};

export default function PhotographyLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return children;
}
