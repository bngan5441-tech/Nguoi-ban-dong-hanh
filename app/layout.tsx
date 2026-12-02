
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Người Bạn Đồng Hành",
  description:
    "Không gian trò chuyện an toàn, nơi bạn có thể chia sẻ cảm xúc và được lắng nghe."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
