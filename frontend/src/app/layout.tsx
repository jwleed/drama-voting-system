import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/contexts/WalletContext";
import { AdminProvider } from "@/contexts/AdminContext";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "DRAMA STAR — OTT 드라마 별점 랭킹",
  description:
    "넷플릭스·웨이브·디즈니+·티빙 오리지널 드라마에 MetaMask 지갑으로 별점을 평가하고 블록체인에 영구 기록하세요.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="dark" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased bg-background text-on-surface min-h-screen`}
      >
        <WalletProvider>
          <AdminProvider>
            <Header />
            <main>{children}</main>
            <Footer />
          </AdminProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
