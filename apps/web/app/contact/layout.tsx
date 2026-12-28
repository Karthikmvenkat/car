import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Get in Touch',
  description:
    'Questions about a car or availability? Contact the PrimeDrive4U team by email and we will get back to you.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
