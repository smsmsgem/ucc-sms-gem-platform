import { ExamTheme } from "./theme";
export default function ExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ExamTheme />
      {children}
    </>
  );
}
