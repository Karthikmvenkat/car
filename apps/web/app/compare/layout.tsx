import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compare Cars',
  description:
    'Compare up to three cars side by side, with the differences highlighted across price, variant, fuel, transmission and more.',
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
